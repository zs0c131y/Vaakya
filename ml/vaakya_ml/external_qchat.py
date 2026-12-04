"""External validation on real children: the Polish Q-CHAT dataset.

    python -m vaakya_ml.external_qchat            # downloads, verifies and scores the dataset

Dataset: "Q-CHAT scores of Polish toddlers with autism spectrum disorders and typically developing
controls", Mendeley Data, doi:10.17632/tmpkt2mfkg.2, CC BY 4.0. 252 toddlers aged 18-24 months:
135 with a community diagnosis of autism and 117 typically developing controls. Each child has all 25
Q-CHAT items scored 0-4 (higher = more atypical). The diagnosis was made independently of the
questionnaire, so the label does not leak from the items.

Q-CHAT is a different instrument from ISAA. Each Q-CHAT item that asks about the same behaviour as an
ISAA item is mapped onto it (0-4 becomes 1-5; several Q-CHAT items on one ISAA item are averaged). The
remaining ISAA items, including the whole emotional and cognitive domains, stay unasked, which the
model is trained to handle. Because the two response scales are anchored differently, calibrated
probabilities do not transfer; rank-based measures (AUROC) are the meaningful result here.

Changes made to the dataset: items were re-expressed on the ISAA scale as described above. The data
file itself is not redistributed with this repository.
"""

from __future__ import annotations

import hashlib
import json
import sys
import tempfile
import urllib.request
from pathlib import Path

import numpy as np
from sklearn.metrics import roc_auc_score

from .export import predict_binary
from .features import ISAA_FEATURES, isaa_features

ROOT = Path(__file__).resolve().parents[2]
MODEL = ROOT / "web" / "lib" / "classifier" / "models" / "isaa.json"
REPORT = ROOT / "ml" / "reports" / "external_qchat.json"

DOWNLOAD_URL = "https://data.mendeley.com/public-files/datasets/tmpkt2mfkg/files/00096601-2f85-4738-9a35-a639eec41131/file_downloaded"
SHA256 = "7fed516fc4e615f4750d0e44c1eea538bbdcdee989e8c2ff8de719976fa08a41"
CITATION = "Q-CHAT scores of Polish toddlers with autism spectrum disorders and typically developing controls. Mendeley Data, v2, doi:10.17632/tmpkt2mfkg.2 (CC BY 4.0)."

# ISAA item -> Q-CHAT items asking about the same behaviour (Allison et al., 2008 item content).
CROSSWALK: dict[int, tuple[int, ...]] = {
    1: (2, 21),       # eye contact; checks your face for a reaction
    4: (1, 6),        # responds to name; points to share interest
    5: (15,),         # comforts others who are upset
    6: (10,),         # follows where you are looking
    7: (3, 9),        # lines objects up; pretend play
    16: (5, 12, 19),  # points to request; uses your hand as a tool; simple gestures
    18: (18,),        # echoes what is heard
    19: (17,),        # unusual first words
    20: (8,),         # size of spoken vocabulary
    21: (4,),         # can others understand the child's speech
    24: (13, 16, 23), # tiptoe walking; does the same thing over and over; twiddles objects
    25: (22,),        # long interest in one or two objects
    30: (14,),        # copes with a change of routine
    31: (24,),        # oversensitive to noise
    32: (25,),        # stares at nothing
    34: (7, 20),      # watches spinning objects; finger movements near the eyes
    36: (11,),        # sniffs or licks unusual objects
}


def fetch(destination: Path) -> Path:
    request = urllib.request.Request(DOWNLOAD_URL, headers={"User-Agent": "Mozilla/5.0 (dataset-validation-script)"})
    data = urllib.request.urlopen(request, timeout=60).read()
    digest = hashlib.sha256(data).hexdigest()
    if digest != SHA256:
        raise RuntimeError(f"Downloaded file hash {digest} does not match the published {SHA256}.")
    destination.write_bytes(data)
    return destination


def load(path: Path):
    import pyreadstat  # optional dependency, only needed for this external check

    df, _ = pyreadstat.read_sav(str(path))
    items = df[[f"qchat{i}recode" for i in range(1, 26)]].to_numpy(dtype=float, copy=True)
    # One response is coded 11, outside the 0-4 scale: treat it as unanswered.
    items[(items < 0) | (items > 4)] = np.nan
    label = (df["group"].to_numpy() == 1).astype(int)
    age_years = df["age"].to_numpy(dtype=float) / 12.0
    return items, label, age_years


def to_isaa(row: np.ndarray) -> dict[int, int]:
    answers = {}
    for isaa_item, qchat_items in CROSSWALK.items():
        values = [row[q - 1] for q in qchat_items if not np.isnan(row[q - 1])]
        if values:
            answers[isaa_item] = int(np.clip(np.round(np.mean(values)) + 1, 1, 5))
    return answers


def main() -> None:
    model = json.loads(MODEL.read_text(encoding="utf-8"))
    if model["features"] != ISAA_FEATURES:
        raise RuntimeError("The exported model's features do not match vaakya_ml.features.")

    if len(sys.argv) > 1:
        path = Path(sys.argv[1])
    else:
        path = fetch(Path(tempfile.mkdtemp()) / "qchat.sav")
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA256:
        raise RuntimeError("The dataset file does not match the published hash.")

    items, y, age = load(path)
    answers = [to_isaa(row) for row in items]
    X = [isaa_features(a, float(ag)) for a, ag in zip(answers, age)]
    p = np.array([predict_binary(model["heads"]["asd"], x) for x in X])
    percent = np.array([x[ISAA_FEATURES.index("percent")] for x in X])
    percent = np.nan_to_num(percent, nan=0.0)
    qchat_total = np.nansum(items, axis=1)

    def bootstrap(score: np.ndarray, reps: int = 2000) -> list[float]:
        rng = np.random.default_rng(0)
        values = []
        for _ in range(reps):
            idx = rng.integers(0, len(y), len(y))
            if len(np.unique(y[idx])) == 2:
                values.append(roc_auc_score(y[idx], score[idx]))
        return [round(float(np.percentile(values, 2.5)), 4), round(float(np.percentile(values, 97.5)), 4)]

    # Same beyond-app-score measure as train.py: AUROC within sessions sharing the app's percent score.
    total = weighted = 0.0
    for value in np.unique(np.round(percent, 3)):
        m = np.round(percent, 3) == value
        pos, neg = int(y[m].sum()), int(m.sum() - y[m].sum())
        if pos and neg:
            weighted += roc_auc_score(y[m], p[m]) * pos * neg
            total += pos * neg

    result = {
        "dataset": CITATION,
        "n": int(len(y)), "autism": int(y.sum()), "controls": int(len(y) - y.sum()),
        "isaa_items_mapped": len(CROSSWALK),
        "model_auroc": round(roc_auc_score(y, p), 4), "model_auroc_95ci": bootstrap(p),
        "app_percent_score_auroc": round(roc_auc_score(y, percent), 4), "app_percent_score_auroc_95ci": bootstrap(percent),
        "qchat_own_total_auroc": round(roc_auc_score(y, qchat_total), 4),
        "beyond_app_score_auroc": round(weighted / total, 4) if total else None,
        "comparable_pairs_for_beyond_app_score": int(total),
        "note": "Case-control toddlers (18-24 months) without clinical comparison groups; calibration does not transfer across instruments, so only rank-based results are reported.",
    }
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps(result, indent=2))
    report_path = REPORT.parent / "report.json"
    if report_path.exists():
        from .model_card import write_model_card
        write_model_card(json.loads(report_path.read_text(encoding="utf-8")), REPORT.parent / "MODEL_CARD.md")


if __name__ == "__main__":
    main()
