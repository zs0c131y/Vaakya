"""SHAP and LIME explanations for the exported models.

Both are mirrored in ``web/lib/classifier/explain.ts`` so a session can be explained in the app without
Python. The parity fixture written by ``train.py`` holds cases computed here, and the TypeScript tests
must reproduce them.

SHAP
    Exact path-dependent TreeSHAP (Lundberg et al., 2020, Algorithm 2) over the exported trees, using the
    training-sample count of each node as its cover. ``tests/test_pipeline.py`` checks it against the
    ``shap`` library. Values are reported on the calibrated log-odds scale: the Platt calibration is
    affine in the raw margin, so every raw SHAP value is multiplied by its slope ``a``. They add up
    exactly: base value + sum of contributions = calibrated log-odds of the prediction.

LIME
    Local surrogate over *interpretable components*, not raw features: each answered question (and the
    child's age) for a questionnaire session; each discussed domain, each raised red flag and the age for
    a conversation. A perturbed sample hides a random subset of components, as if they had never been
    asked or mentioned. The features are rebuilt from what remains and the calibrated autism probability
    is recorded. As in LIME's text explainer, distance is cosine distance to the full session x 100 with a
    kernel width of 25. A weighted ridge regression (``lime.lime_base.LimeBase``, alpha = 1) gives each
    component's weight. Sampling uses a seeded mulberry32 generator so Python and TypeScript draw
    identical samples.
"""

from __future__ import annotations

import copy
import math

import numpy as np

from .export import predict_binary
from .features import RED_FLAGS, SCREENING_DOMAINS, conversation_features, isaa_features

# ---------------------------------------------------------------------------
# TreeSHAP
# ---------------------------------------------------------------------------


def _tree_shap(tree: dict, x: list[float], phi: list[float]) -> None:
    f, t, left, right, miss, value, cover = tree["f"], tree["t"], tree["l"], tree["r"], tree["m"], tree["v"], tree["c"]

    def extend(path, pz, po, pi):
        path = [list(e) for e in path]
        depth = len(path)
        path.append([pi, pz, po, 1.0 if depth == 0 else 0.0])
        for i in range(depth - 1, -1, -1):
            path[i + 1][3] += po * path[i][3] * (i + 1) / (depth + 1)
            path[i][3] = pz * path[i][3] * (depth - i) / (depth + 1)
        return path

    def unwind(path, i):
        path = [list(e) for e in path]
        depth = len(path) - 1
        n = path[depth][3]
        _, zi, oi, _ = path[i]
        for j in range(depth - 1, -1, -1):
            if oi != 0:
                tmp = path[j][3]
                path[j][3] = n * (depth + 1) / ((j + 1) * oi)
                n = tmp - path[j][3] * zi * (depth - j) / (depth + 1)
            else:
                path[j][3] = path[j][3] * (depth + 1) / (zi * (depth - j))
        for j in range(i, depth):
            path[j][0], path[j][1], path[j][2] = path[j + 1][0], path[j + 1][1], path[j + 1][2]
        path.pop()
        return path

    def unwound_sum(path, i):
        return sum(e[3] for e in unwind(path, i))

    def recurse(node, path, pz, po, pi):
        path = extend(path, pz, po, pi)
        if f[node] == -1:
            for i in range(1, len(path)):
                phi[path[i][0]] += unwound_sum(path, i) * (path[i][2] - path[i][1]) * value[node]
            return
        feature = f[node]
        xv = x[feature]
        goes_left = bool(miss[node]) if math.isnan(xv) else xv <= t[node]
        hot, cold = (left[node], right[node]) if goes_left else (right[node], left[node])
        iz = io = 1.0
        k = next((i for i in range(1, len(path)) if path[i][0] == feature), None)
        if k is not None:
            iz, io = path[k][1], path[k][2]
            path = unwind(path, k)
        recurse(hot, path, iz * cover[hot] / cover[node], io, feature)
        recurse(cold, path, iz * cover[cold] / cover[node], 0.0, feature)

    recurse(0, [], 1.0, 1.0, -1)


def _tree_expectation(tree: dict) -> float:
    total = tree["c"][0]
    return sum(v * c for fi, v, c in zip(tree["f"], tree["v"], tree["c"]) if fi == -1) / total


def shap_binary(head: dict, x: list[float]) -> tuple[float, list[float]]:
    """(base value, contributions) on the calibrated log-odds scale of a binary head."""
    phi = [0.0] * len(x)
    expected = head["baseline"]
    for tree in head["trees"]:
        _tree_shap(tree, x, phi)
        expected += _tree_expectation(tree)
    a, b = head["calibration"]["a"], head["calibration"]["b"]
    return a * expected + b, [a * p for p in phi]


# ---------------------------------------------------------------------------
# LIME
# ---------------------------------------------------------------------------

KERNEL_WIDTH = 25.0
RIDGE_ALPHA = 1.0
DEFAULT_SAMPLES = 1000


def mulberry32(seed: int):
    state = seed & 0xFFFFFFFF

    def imul(a: int, b: int) -> int:
        return (a * b) & 0xFFFFFFFF

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = imul(state ^ (state >> 15), state | 1)
        t = ((t + imul(t ^ (t >> 7), t | 61)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    return draw


def lime_masks(components: int, samples: int, seed: int) -> list[list[int]]:
    """Row 0 is the full session; each later row hides 1..d components chosen at random."""
    draw = mulberry32(seed)
    masks = [[1] * components]
    for _ in range(samples - 1):
        hide = 1 + int(draw() * components)
        order = list(range(components))
        for i in range(hide):  # partial Fisher-Yates
            j = i + int(draw() * (components - i))
            order[i], order[j] = order[j], order[i]
        mask = [1] * components
        for i in order[:hide]:
            mask[i] = 0
        masks.append(mask)
    return masks


def lime_distance(mask: list[int]) -> float:
    kept = sum(mask)
    return 100.0 if kept == 0 else (1 - math.sqrt(kept / len(mask))) * 100


def isaa_components(answers: dict[int, int], age_years: float | None) -> list[str]:
    names = [f"item_{i}" for i in sorted(answers)]  # ascending, as JavaScript lists integer keys
    if age_years is not None and math.isfinite(age_years) and age_years > 0:
        names.append("age")
    return names


def isaa_masked_features(answers: dict[int, int], age_years: float | None, components: list[str], mask: list[int]) -> list[float]:
    kept = {name for name, keep in zip(components, mask) if keep}
    reduced = {i: v for i, v in answers.items() if f"item_{i}" in kept}
    return isaa_features(reduced, age_years if "age" in kept else None)


def conversation_components(extraction: dict) -> list[str]:
    domains = extraction.get("domains") or {}
    names = [f"domain_{d}" for d in SCREENING_DOMAINS
             if (domains.get(d) or {}).get("present") or (domains.get(d) or {}).get("age_relevance", "unknown") != "unknown"]
    names += [f"flag_{f}" for f in RED_FLAGS if (extraction.get("red_flags") or {}).get(f)]
    age = (extraction.get("child") or {}).get("age_months")
    if isinstance(age, (int, float)) and math.isfinite(age) and age > 0:
        names.append("age")
    return names


def conversation_masked_features(extraction: dict, components: list[str], mask: list[int]) -> list[float]:
    hidden = {name for name, keep in zip(components, mask) if not keep}
    reduced = copy.deepcopy(extraction)
    for name in hidden:
        if name.startswith("domain_"):
            reduced.setdefault("domains", {})[name[len("domain_"):]] = {
                "present": False, "strength": "none", "indicators": [], "age_relevance": "unknown"}
        elif name.startswith("flag_"):
            reduced.setdefault("red_flags", {})[name[len("flag_"):]] = False
        elif name == "age":
            reduced.setdefault("child", {})["age_months"] = None
    return conversation_features(reduced)


def lime_explain(head: dict, components: list[str], featurize, samples: int = DEFAULT_SAMPLES, seed: int = 1) -> dict:
    from lime.lime_base import LimeBase
    from sklearn.linear_model import Ridge

    if not components:
        return {"intercept": None, "score": None, "weights": {}}
    masks = lime_masks(len(components), samples, seed)
    targets = np.array([[predict_binary(head, featurize(mask))] for mask in masks])
    distances = np.array([lime_distance(mask) for mask in masks])
    base = LimeBase(kernel_fn=lambda d: np.sqrt(np.exp(-(d ** 2) / KERNEL_WIDTH ** 2)), random_state=0)
    intercept, weights, score, _ = base.explain_instance_with_data(
        np.array(masks, dtype=float), targets, distances, label=0, num_features=len(components),
        feature_selection="none", model_regressor=Ridge(alpha=RIDGE_ALPHA, fit_intercept=True),
    )
    return {"intercept": float(intercept), "score": float(score), "weights": {components[i]: float(w) for i, w in weights}}


def explain_isaa(model: dict, answers: dict[int, int], age_years: float | None, samples: int = DEFAULT_SAMPLES, seed: int = 1) -> dict:
    x = isaa_features(answers, age_years)
    base, contributions = shap_binary(model["heads"]["asd"], x)
    components = isaa_components(answers, age_years)
    lime = lime_explain(model["heads"]["asd"], components,
                        lambda mask: isaa_masked_features(answers, age_years, components, mask), samples, seed)
    return {"shap": {"base": base, "contributions": contributions}, "lime": lime}


def explain_conversation(model: dict, extraction: dict, samples: int = DEFAULT_SAMPLES, seed: int = 1) -> dict:
    x = conversation_features(extraction)
    base, contributions = shap_binary(model["heads"]["asd"], x)
    components = conversation_components(extraction)
    lime = lime_explain(model["heads"]["asd"], components,
                        lambda mask: conversation_masked_features(extraction, components, mask), samples, seed)
    return {"shap": {"base": base, "contributions": contributions}, "lime": lime}
