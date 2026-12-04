"""Feature definitions shared by training (Python) and inference (``web/lib/classifier``).

Both models read only what a ``vaakya.training_record.v1`` export carries, so a model trained
here can be scored on real exported sessions and later retrained on them without a schema
change. Any change here must be mirrored in ``web/lib/classifier/features.ts``; the parity
fixture written by ``train.py`` and checked by ``web/lib/classifier/classifier.test.ts`` fails
otherwise.

Missing values are ``NaN``. Gradient-boosted trees learn a direction for them at every split,
so "not asked" is information rather than something to impute.
"""

from __future__ import annotations

import math

from .isaa import DOMAINS, DOMAIN_ITEMS, ITEM_IDS, NOT_APPLICABLE, SELF_INJURY_ITEM, SPEECH_LOSS_ITEM, is_screening_complete

NAN = math.nan

# ---------------------------------------------------------------------------
# ISAA questionnaire features
# ---------------------------------------------------------------------------

ISAA_FEATURES: list[str] = (
    [f"item_{i}" for i in ITEM_IDS]
    + [f"na_{i}" for i in ITEM_IDS]
    + [f"{d}_{stat}" for d in DOMAINS for stat in ("mean", "max", "scored", "elevated", "na")]
    + [
        "answered",
        "scored",
        "not_applicable",
        "total",
        "percent",
        "elevated",
        "elevated_domains",
        "speech_loss_flag",
        "self_injury_flag",
        "completed",
        "age_years",
    ]
)


def isaa_features(answers: dict[int, int], age_years: float | None = None) -> list[float]:
    """``answers`` maps item id to 0 (not applicable) or 1-5; unasked items are absent."""
    row: list[float] = []
    row += [float(answers[i]) if answers.get(i, NOT_APPLICABLE) > 0 else NAN for i in ITEM_IDS]
    row += [1.0 if i in answers and answers[i] == NOT_APPLICABLE else 0.0 for i in ITEM_IDS]

    elevated_domains = 0
    for domain in DOMAINS:
        items = DOMAIN_ITEMS[domain]
        scored = [answers[i] for i in items if answers.get(i, 0) > 0]
        elevated = sum(1 for v in scored if v >= 3)
        elevated_domains += 1 if elevated else 0
        row += [
            sum(scored) / len(scored) if scored else NAN,
            float(max(scored)) if scored else NAN,
            float(len(scored)),
            float(elevated),
            float(sum(1 for i in items if i in answers and answers[i] == NOT_APPLICABLE)),
        ]

    scored_all = [v for v in answers.values() if v > 0]
    total = float(sum(scored_all))
    row += [
        float(len(answers)),
        float(len(scored_all)),
        float(sum(1 for v in answers.values() if v == NOT_APPLICABLE)),
        total,
        total / (len(scored_all) * 5) * 100 if scored_all else NAN,
        float(sum(1 for v in scored_all if v >= 3)),
        float(elevated_domains),
        1.0 if answers.get(SPEECH_LOSS_ITEM, 0) >= 3 else 0.0,
        1.0 if answers.get(SELF_INJURY_ITEM, 0) >= 3 else 0.0,
        1.0 if is_screening_complete(answers) else 0.0,
        float(age_years) if age_years is not None and math.isfinite(age_years) and age_years > 0 else NAN,
    ]
    assert len(row) == len(ISAA_FEATURES)
    return row


# ---------------------------------------------------------------------------
# Conversational (structured-extraction) features
# ---------------------------------------------------------------------------

SCREENING_DOMAINS = (
    "social_communication",
    "language_communication",
    "restricted_repetitive",
    "sensory",
    "emotional_regulation",
    "adaptive_functioning",
)
STRENGTH_SCORE = {"none": 0, "mild": 1, "moderate": 2, "strong": 3}
AGE_RELEVANCE_RANK = {"unknown": 0, "typical": 1, "unclear": 2, "possibly_atypical": 3, "atypical": 4}
CONFIDENCE_RANK = {"low": 0, "medium": 1, "high": 2}
RED_FLAGS = ("language_regression", "skill_regression", "self_harm_or_safety_risk", "major_daily_impairment")
MAX_INDICATORS = 10

CONVERSATION_FEATURES: list[str] = (
    [f"{d}_{stat}" for d in SCREENING_DOMAINS for stat in ("strength", "age_relevance", "indicators", "app_score")]
    + [f"flag_{f}" for f in RED_FLAGS]
    + ["affected_domains", "indicator_total", "app_total_score", "domains_with_information", "age_months", "confidence"]
)


def _app_domain_score(evidence: dict) -> int:
    """Mirrors the per-domain part of ``scoreScreening`` in ``web/lib/screening.ts``."""
    score = STRENGTH_SCORE.get(evidence.get("strength", "none"), 0) if evidence.get("present") else 0
    relevance = evidence.get("age_relevance", "unknown")
    if relevance == "atypical":
        score += 1
    if relevance == "typical":
        score = max(0, score - 1)
    return min(score, 4)


def conversation_features(extraction: dict) -> list[float]:
    """``extraction`` is a ``vaakya.screening.v1`` object (``ScreeningAnalysis.extraction``)."""
    domains = extraction.get("domains") or {}
    flags = extraction.get("red_flags") or {}
    row: list[float] = []
    affected = indicator_total = app_total = with_information = 0
    for domain in SCREENING_DOMAINS:
        evidence = domains.get(domain) or {}
        present = bool(evidence.get("present"))
        strength = STRENGTH_SCORE.get(evidence.get("strength", "none"), 0) if present else 0
        relevance = AGE_RELEVANCE_RANK.get(evidence.get("age_relevance", "unknown"), 0)
        indicators = min(len(evidence.get("indicators") or []), MAX_INDICATORS)
        app_score = _app_domain_score(evidence)
        affected += 1 if app_score > 0 else 0
        indicator_total += indicators
        app_total += app_score
        with_information += 1 if present or relevance > 0 else 0
        row += [float(strength), float(relevance), float(indicators), float(app_score)]

    flag_values = [1.0 if flags.get(f) else 0.0 for f in RED_FLAGS]
    red_flag_score = 5 * (flag_values[0] + flag_values[1] + flag_values[2]) + 3 * flag_values[3]
    child = extraction.get("child") or {}
    age_months = child.get("age_months")
    row += flag_values
    row += [
        float(affected),
        float(indicator_total),
        float(app_total + red_flag_score),
        float(with_information),
        float(age_months) if isinstance(age_months, (int, float)) and math.isfinite(age_months) and age_months > 0 else NAN,
        float(CONFIDENCE_RANK.get(extraction.get("llama_confidence", "low"), 0)),
    ]
    assert len(row) == len(CONVERSATION_FEATURES)
    return row
