"""Render ``ml/reports/MODEL_CARD.md`` from ``report.json``."""

from __future__ import annotations

import json
from pathlib import Path


ISAA_TS = Path(__file__).resolve().parents[2] / "web" / "lib" / "isaa.ts"


def _question_texts() -> dict[int, str]:
    import re
    try:
        rows = re.findall(r'^\s*\["\w+","[^"]*","[^"]*","([^"]*)"\]', ISAA_TS.read_text(encoding="utf-8"), flags=re.MULTILINE)
    except OSError:
        return {}
    return {i + 1: text for i, text in enumerate(rows)}


def _readable(feature: str, questions: dict[int, str]) -> str:
    for prefix, suffix in (("item_", ""), ("na_", " (not applicable)"), ("question ", "")):
        if feature.startswith(prefix) and feature[len(prefix):].isdigit():
            number = int(feature[len(prefix):])
            return f"Q{number} {questions.get(number, '')}{suffix}".strip()
    return feature.replace("_", " ")


def _pct(value) -> str:
    return "n/a" if value is None else f"{value * 100:.1f}%"


def _asd_table(rows: list[tuple[str, dict]]) -> list[str]:
    lines = [
        "| Scenario | Autism prevalence | Model AUROC | App score AUROC | Beyond app score | Model sensitivity | Model specificity | Model PPV |",
        "|---|---|---|---|---|---|---|---|",
    ]
    for name, asd in rows:
        m, r = asd["model"], asd["app_rule"]
        t = m["at_screen_threshold"]
        lines.append(
            f"| {name} | {_pct(asd['prevalence'])} | {m['auroc']:.3f} | {r['auroc']:.3f} | "
            f"{m['beyond_app_score_auroc'] if m['beyond_app_score_auroc'] is not None else 'n/a'} | "
            f"{_pct(t['sensitivity'])} | {_pct(t['specificity'])} | {_pct(t['ppv'])} |"
        )
    return lines


def write_model_card(report: dict, path: Path) -> None:
    cal = report["simulator_calibration"]
    lines = [
        "# Vaakya classifier proof of concept: model card",
        "",
        f"Generated {report['created_at']} by `python -m vaakya_ml.train` (seed {report['seed']}, generator `{report['generator']}`).",
        "",
        "> **Status: proof of concept, trained only on simulated data. Not clinically validated.** These figures",
        "> describe how well the models recover the simulator's own ground truth. They are not evidence of",
        "> real-world accuracy. Real-world performance is unknown until the models are evaluated on held-out,",
        "> clinician-labeled sessions (`--real`).",
        "",
        "## What the models do",
        "",
        "Two model families share one output contract: the probability that a clinician would confirm autism,",
        "the probability that a referral is needed, and a distribution over clinician severity (none, mild,",
        "moderate, severe).",
        "",
        "- **Questionnaire model:** the adaptive ISAA answers as stored for a session (unasked items missing, \"not",
        "  applicable\" kept separate), per-domain summaries, and the child's age when given.",
        "- **Conversational model:** the structured extraction stored with a free-text conversation.",
        "",
        "Both are gradient-boosted trees (scikit-learn `HistGradientBoostingClassifier`), with Platt or temperature",
        "calibration fitted on a separate split. They are exported as JSON and scored in the web app without Python.",
        "",
        "## Guarding against \"copying the app's formula\"",
        "",
        "1. **Labels never come from the answers.** Each simulated child has a hidden diagnosis and severity. The",
        "   clinician label is drawn from that, with realistic disagreement near the boundary. Public sets such as UCI",
        "   AQ-10 and Kaggle Q-CHAT-10 compute the label from the item total, so any model trained on them just",
        "   relearns that sum.",
        "2. **Beyond-app-score AUROC.** Accuracy measured only among sessions with the same app score. The app's",
        "   formula is constant there, so copying it scores exactly 0.50. Higher values mean signal the formula misses,",
        "   such as which items are elevated, look-alike profiles (ADHD, intellectual disability, anxiety) and",
        "   regression or safety flags.",
        "3. **Misspecified simulators.** Test cohorts drawn from five deliberately altered generators: different item",
        "   loadings, extra cross-loadings, shifted group profiles and a different response scale. The drop from",
        "   in-distribution performance is a rough measure of how much accuracy depends on this simulator's assumptions.",
        "4. **Real data hooks.** `--real export.jsonl` scores the app's own labeled export, and `--train-on-real` adds it",
        "   to training. Only those results count as evidence.",
        "",
        "## Simulator calibration against the published ISAA field trial",
        "",
        f"- Full-form total, autism vs. all other groups: AUROC **{cal['full_form_total_auroc_autism_vs_all']}**; vs. typical development: **{cal['full_form_total_auroc_autism_vs_typical']}**",
        f"- Cut-off 70: sensitivity {_pct(cal['cutoff_70']['sensitivity'])}, specificity {_pct(cal['cutoff_70']['specificity'])}",
        f"- Cronbach's alpha: **{cal['cronbach_alpha']}**",
        "- Mean full-form total by group: " + ", ".join(f"{g} {v}" for g, v in cal["mean_total_by_group"].items()),
        f"- Reference: {cal['published_reference']}",
        "",
    ]

    for kind, title in (("isaa", "Questionnaire model"), ("conversation", "Conversational model")):
        section = report[kind]
        test = section["test"]
        lines += [
            f"## {title}",
            "",
            f"Operating thresholds (chosen on the calibration split): screen ≥ {section['thresholds']['screen']} (targets 90% sensitivity), "
            f"balanced ≥ {section['thresholds']['balanced']}.",
            "",
        ]
        if section.get("model_comparison"):
            mc = section["model_comparison"]
            lines += [f"Calibration-split AUROC: boosted trees {mc['boosted_trees_cal_auroc']}, logistic regression {mc['logistic_regression_cal_auroc']}.", ""]
        rows = [("Held-out clinic cohort", test["asd"])]
        rows += [(name, results[kind]["asd"]) for name, results in report["stress_tests"].items()]
        lines += ["### Autism head", ""] + _asd_table(rows) + [""]
        app_flag = test["asd"]["app_rule"]["at_app_flag"]
        lines += [
            f"The app's own decision rule on the held-out cohort: sensitivity {_pct(app_flag['sensitivity'])}, specificity {_pct(app_flag['specificity'])}, PPV {_pct(app_flag['ppv'])}.",
            "",
            f"Misspecified simulators (mean of five): model AUROC {report['misspecification_summary'][kind]['model_auroc_mean']} "
            f"(worst {report['misspecification_summary'][kind]['model_auroc_min']}), app score AUROC {report['misspecification_summary'][kind]['app_rule_auroc_mean']}, "
            f"beyond-app-score AUROC {report['misspecification_summary'][kind]['beyond_app_score_auroc_mean']}.",
            "",
            "Specificity at the screen threshold by comparison group: "
            + ", ".join(f"{g} {_pct(v)}" for g, v in test["specificity_by_comparison_group"].items()) + ".",
            "",
            "| Subgroup | n | AUROC | Sensitivity | Specificity |",
            "|---|---|---|---|---|",
        ]
        lines += [f"| {g} | {v['n']} | {v['auroc']:.3f} | {_pct(v['sensitivity'])} | {_pct(v['specificity'])} |" for g, v in test["subgroups"].items()]
        sev = test["severity"]
        lines += [
            "",
            f"### Referral and severity heads",
            "",
            f"- Referral AUROC {test['referral']['auroc']} (app score {test['referral']['app_rule_auroc']}).",
            f"- Severity: macro-F1 {sev['macro_f1']}, quadratic-weighted kappa {sev['quadratic_kappa']}"
            + (f" (app concern level vs. clinician severity: {sev['app_level_quadratic_kappa']})" if "app_level_quadratic_kappa" in sev else "")
            + ".",
            "",
        ]

    if report["isaa"].get("explanations"):
        questions = _question_texts()
        lines += [
            "## Explanations (SHAP and LIME)",
            "",
            "Every prediction can be explained two ways, in Python (`vaakya_ml/explain.py`) and in the app",
            "(`web/lib/classifier/explain.ts`), with parity tests between them:",
            "",
            "- **SHAP** (exact TreeSHAP, checked against the `shap` library): how much each input moved this session's",
            "  autism log-odds away from the average session. The contributions add up exactly to the prediction.",
            "- **LIME** (local surrogate, regression from the `lime` library): how the probability changes when individual",
            "  answers, domains or red flags are hidden, as if they had never been asked or mentioned.",
            "",
        ]
        for kind, title in (("isaa", "Questionnaire model"), ("conversation", "Conversational model")):
            ex = report[kind]["explanations"]
            lines += [
                f"### {title}",
                "",
                f"- Share of SHAP attribution on the app's own score features (totals, percentages, counts): **{_pct(ex['app_formula_feature_share'])}**.",
                "  The rest comes from individual answers, domain patterns, red flags and age. This is the same \"not just",
                "  copying the formula\" question as the beyond-app-score AUROC, seen from the inside.",
                f"- LIME vs. SHAP agreement over {ex['sessions_compared']} sessions: mean rank correlation {ex['lime_shap_spearman_mean']},"
                f" and LIME's top component is in SHAP's top three {_pct(ex['lime_top_component_in_shap_top3'])} of the time.",
                "",
                "| Input group | Mean absolute SHAP (log-odds) |",
                "|---|---|",
            ]
            lines += [f"| {_readable(g['group'], questions)} | {g['mean_abs_shap']} |" for g in ex["top_groups"][:10]]
            lines.append("")

    external_path = path.parent / "external_qchat.json"
    if external_path.exists():
        ext = json.loads(external_path.read_text(encoding="utf-8"))
        lines += [
            "## External validation on real children (Polish Q-CHAT)",
            "",
            f"Dataset: {ext['dataset']} {ext['n']} toddlers aged 18-24 months ({ext['autism']} autistic, {ext['controls']} typically",
            f"developing), diagnosis independent of the questionnaire. Q-CHAT items were mapped onto {ext['isaa_items_mapped']} ISAA items;",
            "the rest stayed unasked. Run with `python -m vaakya_ml.external_qchat`.",
            "",
            "| Score | AUROC | 95% CI |",
            "|---|---|---|",
            f"| Questionnaire model | {ext['model_auroc']} | {ext['model_auroc_95ci'][0]}-{ext['model_auroc_95ci'][1]} |",
            f"| App percent score (same mapped items) | {ext['app_percent_score_auroc']} | {ext['app_percent_score_auroc_95ci'][0]}-{ext['app_percent_score_auroc_95ci'][1]} |",
            f"| Q-CHAT's own total (reference) | {ext['qchat_own_total_auroc']} | |",
            "",
            f"Beyond-app-score AUROC: {ext['beyond_app_score_auroc']} ({ext['comparable_pairs_for_beyond_app_score']} comparable pairs).",
            "",
            "**Reading:** on real children the model separates autism from typical development about as well as the",
            "app's simple percent score, and does not add measurable signal beyond it. The advantage seen on simulated",
            "data did not transfer here. Caveats: a different instrument mapped by hand, toddlers only, and no ADHD,",
            "intellectual-disability or anxiety comparison groups, which is where the simulated advantage came from.",
            "This dataset cannot confirm or rule out that advantage. Only clinician-labeled Vaakya sessions can.",
            "",
        ]

    if report.get("real_data"):
        lines += ["## Real clinician-labeled sessions", ""]
        for kind, entry in report["real_data"].items():
            lines.append(f"- **{kind}:** {entry['labeled_sessions']} labeled sessions, {entry['usable_for_autism_head']} with a yes/no autism label.")
            if "asd" in entry:
                lines.append(f"  Model AUROC {entry['asd']['model']['auroc']}, app score AUROC {entry['asd']['app_rule']['auroc']}.")
            if "warning" in entry:
                lines.append(f"  {entry['warning']}")
        lines.append("")

    lines += [
        "## Known limitations",
        "",
        "- The simulator encodes our assumptions about how autism and look-alike conditions show up in caregiver",
        "  answers. The model can only be as right as those assumptions, which the misspecification tests probe but",
        "  cannot remove.",
        "- The conversational model learns from a simulated stand-in for the extraction step, not from real",
        "  extraction errors. In production its inputs are themselves model outputs.",
        "- Sex is deliberately not a model input. Simulated autistic girls present with fewer observable signs, so",
        "  check the female subgroup row before relying on any threshold.",
        "- Using clinician-labeled pilot data for training is a separate data use that needs governance approval",
        "  (see `docs/data-export.md`).",
        "",
    ]
    path.write_text("\n".join(lines), encoding="utf-8")
