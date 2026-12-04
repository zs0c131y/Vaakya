"""Serialise fitted ``HistGradientBoostingClassifier`` models to a dependency-free JSON format.

The web app scores sessions with ``web/lib/classifier/model.ts``, which walks these trees
directly; no Python runtime or native inference library is needed in production.

Tree encoding (parallel arrays, one entry per node):
  f: feature index, -1 for a leaf      t: split threshold (go left when x <= t)
  l, r: child node indices             m: 1 when a missing value goes left
  v: leaf value (raw log-odds contribution)
  c: training samples reaching the node (cover, used by TreeSHAP)
"""

from __future__ import annotations

import math

import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier


def _threshold(value: float) -> float:
    # scikit-learn uses +/-inf thresholds for some splits; JSON has no infinity, and for any finite
    # input x, comparing against +/-1e308 gives the same branch.
    return float(np.clip(value, -1e308, 1e308))


def _tree(predictor) -> dict:
    nodes = predictor.nodes
    if np.any(nodes["is_categorical"]):
        raise ValueError("Categorical splits are not supported by the exporter.")
    leaf = nodes["is_leaf"].astype(bool)
    return {
        "f": [int(x) if not is_leaf else -1 for x, is_leaf in zip(nodes["feature_idx"], leaf)],
        "t": [_threshold(x) if not is_leaf else 0.0 for x, is_leaf in zip(nodes["num_threshold"], leaf)],
        "l": [int(x) for x in nodes["left"]],
        "r": [int(x) for x in nodes["right"]],
        "m": [int(x) for x in nodes["missing_go_to_left"]],
        "v": [float(x) if is_leaf else 0.0 for x, is_leaf in zip(nodes["value"], leaf)],
        "c": [int(x) for x in nodes["count"]],
    }


def export_binary(model: HistGradientBoostingClassifier, platt: tuple[float, float]) -> dict:
    baseline = float(np.asarray(model._baseline_prediction).ravel()[0])
    return {
        "type": "binary",
        "classes": [str(c) for c in model.classes_],
        "baseline": baseline,
        "trees": [_tree(iteration[0]) for iteration in model._predictors],
        "calibration": {"method": "platt", "a": platt[0], "b": platt[1]},
    }


def export_multiclass(model: HistGradientBoostingClassifier, temperature: float) -> dict:
    baseline = [float(x) for x in np.asarray(model._baseline_prediction).ravel()]
    return {
        "type": "multiclass",
        "classes": [str(c) for c in model.classes_],
        "baseline": baseline,
        "trees": [[_tree(p) for p in iteration] for iteration in model._predictors],
        "calibration": {"method": "temperature", "temperature": temperature},
    }


# ---------------------------------------------------------------------------
# Reference evaluator over the exported JSON, used to prove the export is lossless.
# ---------------------------------------------------------------------------

def _walk(tree: dict, x: list[float]) -> float:
    node = 0
    while tree["f"][node] != -1:
        value = x[tree["f"][node]]
        if math.isnan(value):
            node = tree["l"][node] if tree["m"][node] else tree["r"][node]
        else:
            node = tree["l"][node] if value <= tree["t"][node] else tree["r"][node]
    return tree["v"][node]


def raw_binary(head: dict, x: list[float]) -> float:
    return head["baseline"] + sum(_walk(tree, x) for tree in head["trees"])


def predict_binary(head: dict, x: list[float]) -> float:
    z = head["calibration"]["a"] * raw_binary(head, x) + head["calibration"]["b"]
    return 1.0 / (1.0 + math.exp(-z))


def predict_multiclass(head: dict, x: list[float]) -> list[float]:
    raw = list(head["baseline"])
    for iteration in head["trees"]:
        for k, tree in enumerate(iteration):
            raw[k] += _walk(tree, x)
    temperature = head["calibration"]["temperature"]
    scaled = [r / temperature for r in raw]
    top = max(scaled)
    exp = [math.exp(s - top) for s in scaled]
    total = sum(exp)
    return [e / total for e in exp]
