"""Train, stress-test and export the Vaakya proof-of-concept classifiers.

    python -m vaakya_ml.train                       # synthetic cohort only
    python -m vaakya_ml.train --real export.jsonl   # also validate on real labeled sessions
    python -m vaakya_ml.train --real export.jsonl --train-on-real

Writes:
  ml/reports/report.json, ml/reports/MODEL_CARD.md   evaluation results
  web/lib/classifier/models/*.json                   exported models for the web app
  web/lib/classifier/parity-fixture.json             cross-language parity cases
"""

from __future__ import annotations

import argparse
import json
import math
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from scipy.optimize import minimize_scalar
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (average_precision_score, brier_score_loss, cohen_kappa_score, confusion_matrix,
                             f1_score, roc_auc_score)
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from . import cohort as cohort_module
from .cohort import ASD_GROUPS, COMMUNITY_MIX, Cohort, ShiftConfig, generate
from .export import export_binary, export_multiclass, predict_binary, predict_multiclass
from .features import CONVERSATION_FEATURES, ISAA_FEATURES, SCREENING_DOMAINS, conversation_features, isaa_features
from .records import load_export

ROOT = Path(__file__).resolve().parents[2]
REPORTS = ROOT / "ml" / "reports"
WEB_MODELS = ROOT / "web" / "lib" / "classifier" / "models"
FIXTURE = ROOT / "web" / "lib" / "classifier" / "parity-fixture.json"

SEVERITY_CLASSES = ["none", "mild", "moderate", "severe"]
GENERATOR_VERSION = "vaakya.synthetic_isaa.v1"
TARGET_SENSITIVITY = 0.90


# ---------------------------------------------------------------------------
# Data
# ---------------------------------------------------------------------------

def matrix(c: Cohort, kind: str) -> np.ndarray:
    if kind == "isaa":
        return np.array([isaa_features(a, None if math.isnan(age) else age) for a, age in zip(c.answers, c.reported_age)])
    return np.array([conversation_features(e) for e in c.extractions])


def feature_index(kind: str, name: str) -> int:
    return (ISAA_FEATURES if kind == "isaa" else CONVERSATION_FEATURES).index(name)


def rule_score(X: np.ndarray, kind: str) -> np.ndarray:
    """The app's existing deterministic score: what the model must beat to be worth having."""
    if kind == "isaa":
        return np.nan_to_num(X[:, feature_index(kind, "percent")], nan=0.0)
    return X[:, feature_index(kind, "app_total_score")]


def rule_flag(X: np.ndarray, kind: str) -> np.ndarray:
    """The app's own "needs a closer look" decision, used as a fixed operating point."""
    if kind == "isaa":
        percent = rule_score(X, kind)
        urgent = (X[:, feature_index(kind, "speech_loss_flag")] + X[:, feature_index(kind, "self_injury_flag")]) > 0
        return (percent >= 71) | urgent
    flags = sum(X[:, feature_index(kind, f"flag_{f}")] for f in ("language_regression", "skill_regression", "self_harm_or_safety_risk"))
    return (flags > 0) | ((X[:, feature_index(kind, "affected_domains")] >= 2) & (X[:, feature_index(kind, "indicator_total")] >= 3))


def binary_target(labels) -> tuple[np.ndarray, np.ndarray]:
    labels = np.asarray(labels, dtype=object)
    mask = np.isin(labels, ["yes", "no"])
    return mask, (labels[mask] == "yes").astype(int)


def severity_target(labels) -> tuple[np.ndarray, np.ndarray]:
    labels = np.asarray(labels, dtype=object)
    mask = np.isin(labels, SEVERITY_CLASSES)
    return mask, np.array([SEVERITY_CLASSES.index(v) for v in labels[mask]])


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

def boosted(seed: int) -> HistGradientBoostingClassifier:
    return HistGradientBoostingClassifier(
        learning_rate=0.06, max_iter=400, max_leaf_nodes=15, min_samples_leaf=40,
        l2_regularization=1.0, early_stopping=True, validation_fraction=0.12,
        n_iter_no_change=25, random_state=seed,
    )


def linear() -> object:
    return make_pipeline(SimpleImputer(strategy="median", add_indicator=True), StandardScaler(),
                         LogisticRegression(max_iter=2000, C=0.5))


def fit_platt(raw: np.ndarray, y: np.ndarray) -> tuple[float, float]:
    lr = LogisticRegression(C=1e6, max_iter=1000).fit(raw[:, None], y)
    return float(lr.coef_[0, 0]), float(lr.intercept_[0])


def platt(raw: np.ndarray, ab: tuple[float, float]) -> np.ndarray:
    return 1.0 / (1.0 + np.exp(-(ab[0] * raw + ab[1])))


def fit_temperature(raw: np.ndarray, y: np.ndarray) -> float:
    def nll(t: float) -> float:
        z = raw / t
        z = z - z.max(axis=1, keepdims=True)
        logp = z - np.log(np.exp(z).sum(axis=1, keepdims=True))
        return -float(logp[np.arange(len(y)), y].mean())
    return float(minimize_scalar(nll, bounds=(0.25, 5.0), method="bounded").x)


def softmax_t(raw: np.ndarray, t: float) -> np.ndarray:
    z = raw / t
    z = z - z.max(axis=1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(axis=1, keepdims=True)


# ---------------------------------------------------------------------------
# Metrics
# ---------------------------------------------------------------------------

def ece(y: np.ndarray, p: np.ndarray, bins: int = 10) -> float:
    edges = np.linspace(0, 1, bins + 1)
    idx = np.clip(np.digitize(p, edges) - 1, 0, bins - 1)
    return float(sum(abs(p[idx == b].mean() - y[idx == b].mean()) * (idx == b).mean() for b in range(bins) if (idx == b).any()))


def at_threshold(y: np.ndarray, flagged: np.ndarray) -> dict:
    tp, fp = int((flagged & (y == 1)).sum()), int((flagged & (y == 0)).sum())
    fn, tn = int((~flagged & (y == 1)).sum()), int((~flagged & (y == 0)).sum())
    div = lambda a, b: round(a / b, 4) if b else None  # noqa: E731
    return {"sensitivity": div(tp, tp + fn), "specificity": div(tn, tn + fp), "ppv": div(tp, tp + fp), "npv": div(tn, tn + fn)}


def stratified_auc(y: np.ndarray, score: np.ndarray, strata: np.ndarray) -> float | None:
    """AUROC among cases that share the same app score, pooled by number of comparable pairs.

    The app's own score is constant inside each stratum, so a model that only reproduces it scores
    exactly 0.5 here. Anything above 0.5 is signal the existing formula does not capture.
    """
    total = weighted = 0.0
    for value in np.unique(strata):
        m = strata == value
        pos, neg = int(y[m].sum()), int(m.sum() - y[m].sum())
        if pos and neg:
            pairs = pos * neg
            weighted += roc_auc_score(y[m], score[m]) * pairs
            total += pairs
    return round(weighted / total, 4) if total else None


def binary_report(y, p, threshold, rule, rule_flagged, strata) -> dict:
    return {
        "n": int(len(y)), "prevalence": round(float(y.mean()), 4),
        "model": {
            "auroc": round(roc_auc_score(y, p), 4), "auprc": round(average_precision_score(y, p), 4),
            "brier": round(brier_score_loss(y, p), 4), "ece": round(ece(y, p), 4),
            "beyond_app_score_auroc": stratified_auc(y, p, strata),
            "at_screen_threshold": at_threshold(y, p >= threshold),
        },
        "app_rule": {
            "auroc": round(roc_auc_score(y, rule), 4), "auprc": round(average_precision_score(y, rule), 4),
            "beyond_app_score_auroc": 0.5,
            "at_app_flag": at_threshold(y, rule_flagged),
        },
    }


# ---------------------------------------------------------------------------
# Pipeline
# ---------------------------------------------------------------------------

class Head:
    def __init__(self, model, calibration):
        self.model, self.calibration = model, calibration

    def proba(self, X):
        raw = self.model._raw_predict(X)
        if raw.shape[1] == 1:
            return platt(raw[:, 0], self.calibration)
        return softmax_t(raw, self.calibration)


def train_kind(kind: str, train: Cohort, cal: Cohort, seed: int, real=None, real_weight: float = 5.0) -> dict:
    Xtr, Xcal = matrix(train, kind), matrix(cal, kind)
    heads: dict[str, Head] = {}
    comparison: dict[str, float] = {}

    def stack(mask, y, real_labels, target_fn):
        X, w = Xtr[mask], np.ones(int(mask.sum()))
        if real is not None and len(real.X):
            rmask, ry = target_fn(real_labels)
            if rmask.any():
                X = np.vstack([X, np.array(real.X)[rmask]])
                y = np.concatenate([y, ry])
                w = np.concatenate([w, np.full(int(rmask.sum()), real_weight)])
        return X, y, w

    for name, labels_attr, real_attr in (("asd", "label_asd", "asd"), ("referral", "label_referral", "referral")):
        mask, y = binary_target(getattr(train, labels_attr))
        X, y, w = stack(mask, y, getattr(real, real_attr) if real else None, binary_target)
        model = boosted(seed).fit(X, y, sample_weight=w)
        cmask, cy = binary_target(getattr(cal, labels_attr))
        heads[name] = Head(model, fit_platt(model._raw_predict(Xcal[cmask])[:, 0], cy))
        if name == "asd":
            lin = linear().fit(X, y)
            comparison["logistic_regression_cal_auroc"] = round(roc_auc_score(cy, lin.predict_proba(Xcal[cmask])[:, 1]), 4)
            comparison["boosted_trees_cal_auroc"] = round(roc_auc_score(cy, heads[name].proba(Xcal[cmask])), 4)

    mask, y = severity_target(train.label_severity)
    X, y, w = stack(mask, y, real.severity if real else None, severity_target)
    model = boosted(seed).fit(X, y, sample_weight=w)
    cmask, cy = severity_target(cal.label_severity)
    heads["severity"] = Head(model, fit_temperature(model._raw_predict(Xcal[cmask]), cy))

    # Operating points chosen on the calibration split, never on test data.
    cmask, cy = binary_target(cal.label_asd)
    p = heads["asd"].proba(Xcal[cmask])
    screen = float(np.quantile(p[cy == 1], 1 - TARGET_SENSITIVITY))
    grid = np.linspace(0.02, 0.98, 97)
    youden = [(at_threshold(cy, p >= t)["sensitivity"] or 0) + (at_threshold(cy, p >= t)["specificity"] or 0) for t in grid]
    balanced = float(grid[int(np.argmax(youden))])
    return {"heads": heads, "thresholds": {"screen": round(screen, 4), "balanced": round(balanced, 4)}, "comparison": comparison}


def evaluate(kind: str, trained: dict, c: Cohort, detailed: bool = False) -> dict:
    X = matrix(c, kind)
    mask, y = binary_target(c.label_asd)
    Xm = X[mask]
    p = trained["heads"]["asd"].proba(Xm)
    strata = np.round(rule_score(Xm, kind), 3)
    out = {"asd": binary_report(y, p, trained["thresholds"]["screen"], rule_score(Xm, kind), rule_flag(Xm, kind), strata)}

    rmask, ry = binary_target(c.label_referral)
    rp = trained["heads"]["referral"].proba(X[rmask])
    out["referral"] = {"auroc": round(roc_auc_score(ry, rp), 4), "app_rule_auroc": round(roc_auc_score(ry, rule_score(X[rmask], kind)), 4)}

    if not detailed:
        return out

    smask, sy = severity_target(c.label_severity)
    sp = trained["heads"]["severity"].proba(X[smask])
    pred = sp.argmax(axis=1)
    out["severity"] = {
        "n": int(len(sy)),
        "macro_f1": round(f1_score(sy, pred, average="macro"), 4),
        "quadratic_kappa": round(cohen_kappa_score(sy, pred, weights="quadratic"), 4),
        "confusion_matrix": {"classes": SEVERITY_CLASSES, "rows_true_cols_pred": confusion_matrix(sy, pred, labels=range(4)).tolist()},
    }
    if kind == "isaa":
        app_level = np.select([X[smask, feature_index(kind, "percent")] >= 71, X[smask, feature_index(kind, "percent")] >= 31], [2, 1], 0)
        app_level = np.where((X[smask, feature_index(kind, "speech_loss_flag")] + X[smask, feature_index(kind, "self_injury_flag")]) > 0, 3, app_level)
        out["severity"]["app_level_quadratic_kappa"] = round(cohen_kappa_score(sy, app_level, weights="quadratic"), 4)

    groups = np.asarray(c.group)[mask]
    flagged = p >= trained["thresholds"]["screen"]
    out["specificity_by_comparison_group"] = {
        g: round(float((~flagged[(groups == g) & (y == 0)]).mean()), 4)
        for g in cohort_module.GROUPS if g not in ASD_GROUPS and ((groups == g) & (y == 0)).any()
    }
    sex, age = np.asarray(c.sex)[mask], np.asarray(c.age_years)[mask]
    out["subgroups"] = {}
    for label, sub in (("female", sex == "female"), ("male", sex == "male"), ("age 2-3", age <= 3), ("age 4-6", (age >= 4) & (age <= 6)), ("age 7-12", age >= 7)):
        if len(np.unique(y[sub])) == 2:
            out["subgroups"][label] = {"n": int(sub.sum()), "auroc": round(roc_auc_score(y[sub], p[sub]), 4), **at_threshold(y[sub], flagged[sub])}
    return out


def scenarios(test_size: int) -> dict[str, ShiftConfig]:
    out = {
        "Community screening, ~3% autism": ShiftConfig(mix=dict(COMMUNITY_MIX)),
        "Caregivers under-report": ShiftConfig(reporter_bias_shift=-0.5),
        "Caregivers over-report": ShiftConfig(reporter_bias_shift=0.5),
        "Many 'not applicable' answers": ShiftConfig(extra_not_applicable=0.15),
        "Toddlers only (2-3 years)": ShiftConfig(min_age=2, max_age=3),
        "Full 40-item form": ShiftConfig(full_form=True),
    }
    for k in range(1, 6):
        out[f"Misspecified simulator #{k}"] = ShiftConfig(misspecify_seed=k)
    return out


def summarise_misspecification(results: dict, kind: str) -> dict:
    rows = [v[kind]["asd"] for k, v in results.items() if k.startswith("Misspecified")]
    pick = lambda f: [f(r) for r in rows]  # noqa: E731
    model, rule = pick(lambda r: r["model"]["auroc"]), pick(lambda r: r["app_rule"]["auroc"])
    beyond = pick(lambda r: r["model"]["beyond_app_score_auroc"])
    return {"model_auroc_mean": round(float(np.mean(model)), 4), "model_auroc_min": round(float(np.min(model)), 4),
            "app_rule_auroc_mean": round(float(np.mean(rule)), 4),
            "beyond_app_score_auroc_mean": round(float(np.mean(beyond)), 4)}


def export_models(kind: str, trained: dict, metrics: dict, created: str) -> dict:
    heads = trained["heads"]
    document = {
        "schema_version": "vaakya.classifier_model.v1",
        "model_id": f"{kind}-poc-{created[:10]}",
        "kind": "isaa_questionnaire" if kind == "isaa" else "conversational",
        "created_at": created,
        "training_data": {
            "source": "synthetic", "generator": GENERATOR_VERSION,
            "note": "Proof of concept trained on a simulated cohort. Not clinically validated.",
        },
        "features": ISAA_FEATURES if kind == "isaa" else CONVERSATION_FEATURES,
        "thresholds": trained["thresholds"],
        "heads": {
            "asd": export_binary(heads["asd"].model, heads["asd"].calibration),
            "referral": export_binary(heads["referral"].model, heads["referral"].calibration),
            "severity": export_multiclass(heads["severity"].model, heads["severity"].calibration),
        },
        "metrics": {"asd_auroc": metrics["asd"]["model"]["auroc"], "asd_beyond_app_score_auroc": metrics["asd"]["model"]["beyond_app_score_auroc"]},
    }
    document["heads"]["severity"]["classes"] = SEVERITY_CLASSES
    WEB_MODELS.mkdir(parents=True, exist_ok=True)
    path = WEB_MODELS / f"{'isaa' if kind == 'isaa' else 'conversation'}.json"
    path.write_text(json.dumps(document, separators=(",", ":"), allow_nan=False), encoding="utf-8")
    return document


def parity_cases(kind: str, trained: dict, document: dict, c: Cohort, count: int = 30) -> list[dict]:
    """Cases scored by scikit-learn; the TypeScript evaluator must reproduce them."""
    rng = np.random.default_rng(99)
    cases = []
    X = matrix(c, kind)
    for i in rng.choice(len(c.group), size=count, replace=False):
        x = X[i:i + 1]
        expected = {
            "asd": float(trained["heads"]["asd"].proba(x)[0]),
            "referral": float(trained["heads"]["referral"].proba(x)[0]),
            "severity": [float(v) for v in trained["heads"]["severity"].proba(x)[0]],
        }
        row = [float(v) for v in x[0]]
        # The exported JSON must reproduce scikit-learn before TypeScript is asked to.
        assert abs(predict_binary(document["heads"]["asd"], row) - expected["asd"]) < 1e-9
        assert np.allclose(predict_multiclass(document["heads"]["severity"], row), expected["severity"], atol=1e-9)
        if kind == "isaa":
            age = c.reported_age[i]
            case = {"answers": {str(k): v for k, v in c.answers[i].items()}, "ageYears": None if math.isnan(age) else float(age)}
        else:
            case = {"extraction": c.extractions[i]}
        cases.append({**case, "features": [None if math.isnan(v) else v for v in row], "expected": expected})
    return cases


def explanation_cases(kind: str, document: dict, c: Cohort, count: int = 8, samples: int = 400) -> list[dict]:
    """SHAP and LIME computed in Python; web/lib/classifier/explain.ts must reproduce them."""
    from .explain import explain_conversation, explain_isaa
    rng = np.random.default_rng(77)
    cases = []
    for i in rng.choice(len(c.group), size=count, replace=False):
        seed = int(i) + 1
        if kind == "isaa":
            age = None if math.isnan(c.reported_age[i]) else float(c.reported_age[i])
            result = explain_isaa(document, c.answers[i], age, samples, seed)
            case = {"answers": {str(k): v for k, v in c.answers[i].items()}, "ageYears": age}
        else:
            result = explain_conversation(document, c.extractions[i], samples, seed)
            case = {"extraction": c.extractions[i]}
        cases.append({**case, "samples": samples, "seed": seed, **result})
    return cases


def adaptive_flow_cases(count: int = 300) -> list[dict]:
    """Question orders from the Python port; the TypeScript flow must ask the same questions."""
    from .isaa import ITEM_IDS, administer
    rng = np.random.default_rng(123)
    cases = []
    for _ in range(count):
        full = {i: int(rng.choice(6, p=[0.1, 0.3, 0.2, 0.15, 0.15, 0.1])) for i in ITEM_IDS}
        cases.append({"responses": {str(k): v for k, v in full.items()}, "asked": list(administer(full))})
    return cases


FORMULA_FEATURES = {
    "isaa": {"answered", "scored", "not_applicable", "total", "percent", "elevated", "elevated_domains", "completed"},
    "conversation": {"affected_domains", "indicator_total", "app_total_score"} | {f"{d}_app_score" for d in SCREENING_DOMAINS},
}


def explanation_summary(kind: str, trained: dict, c: Cohort, document: dict, sample: int = 3000, lime_cases: int = 150) -> dict:
    """Global SHAP importance (shap library) and a LIME-vs-SHAP agreement check."""
    import shap
    from scipy.stats import spearmanr

    from .explain import (conversation_components, conversation_masked_features, isaa_components,
                          isaa_masked_features, lime_explain)

    names = ISAA_FEATURES if kind == "isaa" else CONVERSATION_FEATURES
    head = trained["heads"]["asd"]
    X = matrix(c, kind)[:sample]
    phi = shap.TreeExplainer(head.model).shap_values(X) * head.calibration[0]
    mean_abs = np.abs(phi).mean(axis=0)
    order = np.argsort(-mean_abs)
    total = float(mean_abs.sum())
    formula = sum(float(mean_abs[names.index(n)]) for n in FORMULA_FEATURES[kind])

    groups: dict[str, float] = {}
    for name, value in zip(names, mean_abs):
        if kind == "isaa":
            if name.startswith(("item_", "na_")):
                key = f"question {name.split('_')[1]}"
            elif name.split("_")[0] in ("social", "emotional", "communication", "behaviour", "sensory", "cognitive"):
                key = f"{name.split('_')[0]} domain summary"
            else:
                key = name
        else:
            key = next((d for d in SCREENING_DOMAINS if name.startswith(d)), name)
        groups[key] = groups.get(key, 0.0) + float(value)

    # LIME-vs-SHAP agreement on a sample of sessions: rank correlation between each component's LIME
    # weight and the SHAP mass of the features built from that component.
    rng = np.random.default_rng(5)
    correlations, top_hits = [], []
    for i in rng.choice(len(X), size=lime_cases, replace=False):
        if kind == "isaa":
            answers, age = c.answers[i], (None if math.isnan(c.reported_age[i]) else float(c.reported_age[i]))
            components = isaa_components(answers, age)
            featurize = lambda m, a=answers, g=age, comp=components: isaa_masked_features(a, g, comp, m)  # noqa: E731
        else:
            components = conversation_components(c.extractions[i])
            featurize = lambda m, e=c.extractions[i], comp=components: conversation_masked_features(e, comp, m)  # noqa: E731
        if len(components) < 4:
            continue
        lime = lime_explain(document["heads"]["asd"], components, featurize, samples=500, seed=int(i))
        row_phi = dict(zip(names, phi[i]))
        shap_mass = []
        for comp in components:
            if kind == "isaa":
                shap_mass.append(row_phi.get(f"item_{comp.split('_')[1]}", 0.0) + row_phi.get(f"na_{comp.split('_')[1]}", 0.0) if comp != "age" else row_phi["age_years"])
            elif comp.startswith("domain_"):
                d = comp[len("domain_"):]
                shap_mass.append(sum(row_phi[f"{d}_{s}"] for s in ("strength", "age_relevance", "indicators", "app_score")))
            elif comp.startswith("flag_"):
                shap_mass.append(row_phi[comp])
            else:
                shap_mass.append(row_phi["age_months"])
        weights = [lime["weights"][comp] for comp in components]
        rho = spearmanr(weights, shap_mass).statistic
        if not math.isnan(rho):
            correlations.append(rho)
        top_hits.append(int(np.argmax(np.abs(weights))) in set(np.argsort(-np.abs(shap_mass))[:3]))
    return {
        "top_features": [{"feature": names[j], "mean_abs_shap": round(float(mean_abs[j]), 4)} for j in order[:15]],
        "top_groups": [{"group": g, "mean_abs_shap": round(v, 4)} for g, v in sorted(groups.items(), key=lambda kv: -kv[1])[:12]],
        "app_formula_feature_share": round(formula / total, 4) if total else None,
        "lime_shap_spearman_mean": round(float(np.mean(correlations)), 4) if correlations else None,
        "lime_top_component_in_shap_top3": round(float(np.mean(top_hits)), 4) if top_hits else None,
        "sessions_compared": len(correlations),
    }


def calibration_check(seed: int) -> dict:
    """How the simulated full-form ISAA compares with the published field-trial figures."""
    c = generate(10000, seed, ShiftConfig(full_form=True))
    responses = np.where(c.full_responses == 0, 1, c.full_responses)
    total = responses.sum(axis=1)
    asd = np.isin(c.group, list(ASD_GROUPS))
    k = responses.shape[1]
    alpha = k / (k - 1) * (1 - responses.var(axis=0, ddof=1).sum() / total.var(ddof=1))
    return {
        "full_form_total_auroc_autism_vs_all": round(roc_auc_score(asd, total), 4),
        "full_form_total_auroc_autism_vs_typical": round(roc_auc_score(asd[asd | (c.group == "typical")], total[asd | (c.group == "typical")]), 4),
        "cutoff_70": at_threshold(asd.astype(int), total >= 70),
        "cronbach_alpha": round(float(alpha), 4),
        "mean_total_by_group": {g: round(float(total[c.group == g].mean()), 1) for g in cohort_module.GROUPS},
        "published_reference": "ISAA field trial: AUROC 0.931 at cut-off 70, Cronbach alpha 0.932, mean totals autism > ADHD > ID > other > controls (Chakraborty et al., 2015, doi:10.4103/0253-7176.155616).",
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--seed", type=int, default=7)
    parser.add_argument("--train-size", type=int, default=50000)
    parser.add_argument("--cal-size", type=int, default=12500)
    parser.add_argument("--test-size", type=int, default=25000)
    parser.add_argument("--stress-size", type=int, default=10000)
    parser.add_argument("--real", type=Path, help="JSONL export of clinician-labeled sessions")
    parser.add_argument("--train-on-real", action="store_true", help="add real labeled sessions to training (weighted)")
    parser.add_argument("--no-export", action="store_true")
    args = parser.parse_args()

    started = time.time()
    created = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    log = lambda msg: print(f"[{time.time() - started:6.1f}s] {msg}", flush=True)  # noqa: E731

    real_isaa = real_chat = None
    if args.real:
        real_isaa, real_chat = load_export(args.real)
        log(f"real export: {len(real_isaa.X)} questionnaire and {len(real_chat.X)} conversational labeled sessions")

    log("generating cohorts")
    # The adaptive flow follows up only one question deep, so a few items are rarely or never asked
    # (see ml/README.md). A share of full-form sessions keeps every feature trained, so the model stays
    # valid if the flow is extended or a clinician administers the full form.
    mixed = ShiftConfig(full_form_share=0.2)
    train = generate(args.train_size, args.seed, mixed)
    cal = generate(args.cal_size, args.seed + 1, mixed)
    test = generate(args.test_size, args.seed + 2)

    report: dict = {"created_at": created, "generator": GENERATOR_VERSION, "seed": args.seed,
                    "sizes": {"train": args.train_size, "calibration": args.cal_size, "test": args.test_size},
                    "simulator_calibration": calibration_check(args.seed + 3)}
    trained = {}
    for kind, real in (("isaa", real_isaa), ("conversation", real_chat)):
        log(f"training {kind} models")
        trained[kind] = train_kind(kind, train, cal, args.seed, real if args.train_on_real else None)
        report[kind] = {"thresholds": trained[kind]["thresholds"], "model_comparison": trained[kind]["comparison"],
                        "test": evaluate(kind, trained[kind], test, detailed=True)}

    stress = {}
    for i, (name, shift) in enumerate(scenarios(args.stress_size).items()):
        log(f"stress test: {name}")
        size = args.stress_size * 3 if "Community" in name else args.stress_size
        c = generate(size, args.seed + 100 + i, shift)
        stress[name] = {kind: evaluate(kind, trained[kind], c) for kind in trained}
    report["stress_tests"] = stress
    report["misspecification_summary"] = {kind: summarise_misspecification(stress, kind) for kind in trained}

    if real_isaa is not None:
        report["real_data"] = {}
        for kind, real in (("isaa", real_isaa), ("conversation", real_chat)):
            mask, y = binary_target(real.asd)
            entry: dict = {"labeled_sessions": len(real.X), "usable_for_autism_head": int(mask.sum())}
            if mask.sum() and len(np.unique(y)) == 2:
                X = np.array(real.X)[mask]
                p = trained[kind]["heads"]["asd"].proba(X)
                entry["asd"] = binary_report(y, p, trained[kind]["thresholds"]["screen"], rule_score(X, kind), rule_flag(X, kind), np.round(rule_score(X, kind), 3))
                if args.train_on_real:
                    entry["warning"] = "Real sessions were also used for training, so these figures are optimistic."
            report["real_data"][kind] = entry

    if not args.no_export:
        fixture = {}
        for kind in trained:
            document = export_models(kind, trained[kind], report[kind]["test"], created)
            fixture[kind] = parity_cases(kind, trained[kind], document, test)
            fixture[f"{kind}_explanations"] = explanation_cases(kind, document, test)
            log(f"explaining {kind} model (SHAP, LIME)")
            report[kind]["explanations"] = explanation_summary(kind, trained[kind], test, document)
        fixture["adaptive_flow"] = adaptive_flow_cases()
        FIXTURE.write_text(json.dumps(fixture, indent=1, allow_nan=False), encoding="utf-8")
        log("exported models and parity fixture")

    REPORTS.mkdir(parents=True, exist_ok=True)
    (REPORTS / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    from .model_card import write_model_card
    write_model_card(report, REPORTS / "MODEL_CARD.md")
    log("wrote ml/reports/report.json and ml/reports/MODEL_CARD.md")


if __name__ == "__main__":
    main()
