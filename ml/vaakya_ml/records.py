"""Read real clinician-labeled sessions exported from the app (``vaakya.training_record.v1``).

The admin console's "Export training data" button produces this JSONL file. Rows are routed to the
questionnaire or the conversational model by ``features.kind``. See ``docs/data-export.md``.
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path

from .features import conversation_features, isaa_features


@dataclass
class RealRows:
    X: list[list[float]] = field(default_factory=list)
    asd: list[str | None] = field(default_factory=list)
    referral: list[str | None] = field(default_factory=list)
    severity: list[str | None] = field(default_factory=list)
    case_ids: list[str] = field(default_factory=list)


def load_export(path: str | Path) -> tuple[RealRows, RealRows]:
    """Returns ``(questionnaire_rows, conversational_rows)``; malformed lines are skipped."""
    isaa, chat = RealRows(), RealRows()
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        record = json.loads(line)
        if record.get("schema_version") != "vaakya.training_record.v1":
            continue
        features, label = record.get("features") or {}, record.get("label") or {}
        if features.get("kind") == "isaa_questionnaire":
            answers = {int(k): int(v) for k, v in (features.get("answers") or {}).items()}
            age = (features.get("intake") or {}).get("ageYears")
            target, row = isaa, isaa_features(answers, age if isinstance(age, (int, float)) else None)
        elif features.get("kind") == "conversational":
            screening = features.get("latest_screening") or {}
            extraction = screening.get("extraction") if isinstance(screening, dict) else None
            if not extraction:
                continue
            target, row = chat, conversation_features(extraction)
        else:
            continue
        target.X.append(row)
        target.asd.append(label.get("confirmed_asd"))
        target.referral.append(label.get("referral_needed"))
        target.severity.append(label.get("severity_level"))
        target.case_ids.append(str(record.get("case_id")))
    return isaa, chat
