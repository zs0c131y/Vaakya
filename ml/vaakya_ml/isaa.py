"""Python mirror of the ISAA questionnaire logic in ``web/lib/isaa.ts``.

The simulator administers the questionnaire through exactly the same adaptive flow the
caregiver sees in the app, so the models are trained on the same missingness pattern they
will meet in production. ``tests/test_isaa_parity.py`` parses ``web/lib/isaa.ts`` and fails if
the item domains, the core sequence or the related-item clusters drift apart.
"""

from __future__ import annotations

DOMAINS = ("social", "emotional", "communication", "behaviour", "sensory", "cognitive")

# Domain of each item, in item-id order (id = index + 1).
ITEM_DOMAINS: tuple[str, ...] = (
    *("social",) * 9,
    *("emotional",) * 5,
    *("communication",) * 9,
    *("behaviour",) * 7,
    *("sensory",) * 6,
    *("cognitive",) * 4,
)
ITEM_IDS = tuple(range(1, len(ITEM_DOMAINS) + 1))
DOMAIN_ITEMS = {domain: tuple(i for i in ITEM_IDS if ITEM_DOMAINS[i - 1] == domain) for domain in DOMAINS}

NOT_APPLICABLE = 0
SPEECH_LOSS_ITEM = 15
SELF_INJURY_ITEM = 29

CORE = (1, 4, 15, 16, 20, 24, 30, 31, 10, 37, 29)
RELATED: dict[int, tuple[int, ...]] = {
    1: (2, 3, 4, 5, 7, 8, 9),
    4: (5, 6, 7, 8, 9),
    10: (11, 12, 13, 14),
    15: (16, 17, 18, 19, 20, 21, 22, 23),
    16: (20, 23),
    20: (17, 18, 21, 22, 23),
    24: (25, 26, 27, 28, 29, 30),
    30: (24, 28),
    31: (32, 33, 34, 35, 36),
    37: (38, 39, 40),
    29: (),
}
REQUIRED_DOMAINS = DOMAINS  # every domain must be covered before the questionnaire can finish

HIGH_MINIMUM = 71
MODERATE_MINIMUM = 31


def is_screening_complete(answers: dict[int, int]) -> bool:
    def addressed(item: int) -> bool:
        return item in answers

    if answers.get(SPEECH_LOSS_ITEM, 0) >= 3 or answers.get(SELF_INJURY_ITEM, 0) >= 3:
        return addressed(SPEECH_LOSS_ITEM) and addressed(SELF_INJURY_ITEM)
    scored = [i for i in ITEM_IDS if answers.get(i, 0) > 0]
    elevated_domains = {ITEM_DOMAINS[i - 1] for i in scored if answers.get(i, 0) >= 3}

    def domain_covered(domain: str) -> bool:
        items = DOMAIN_ITEMS[domain]
        return any(answers.get(i, 0) > 0 for i in items) or all(i in answers for i in items)

    return (
        addressed(SELF_INJURY_ITEM)
        and len(scored) >= 10
        and all(domain_covered(d) for d in REQUIRED_DOMAINS)
        and (len(elevated_domains) >= 2 or len(scored) >= 12)
    )


def next_question_id(answers: dict[int, int]) -> int | None:
    """Port of ``nextIsaaQuestionId``. ``answers`` must preserve the order the answers were given
    (a plain dict does); the app passes the same order explicitly as ``answerOrder``."""
    unanswered = [i for i in ITEM_IDS if i not in answers]
    if not unanswered:
        return None
    if is_screening_complete(answers):
        return None
    if not answers:
        return CORE[0]
    most_recent = list(answers)[-1]
    most_recent_value = answers[most_recent]
    if most_recent_value >= 2:
        related = next((i for i in RELATED.get(most_recent, ()) if i not in answers), None)
        if related:
            return related
    if most_recent_value == NOT_APPLICABLE:
        domain = ITEM_DOMAINS[most_recent - 1]
        sibling = next((i for i in RELATED.get(most_recent, ()) if i not in answers), None)
        if sibling is None:
            sibling = next((i for i in DOMAIN_ITEMS[domain] if i not in answers), None)
        if sibling is not None:
            return sibling
    core = next((i for i in CORE if i not in answers), None)
    if core:
        return core

    def average(domain: str) -> float:
        values = [answers[i] for i in DOMAIN_ITEMS[domain] if answers.get(i, 0) > 0]
        return sum(values) / len(values) if values else 0.0

    return sorted(unanswered, key=lambda i: (-average(ITEM_DOMAINS[i - 1]), i))[0]


def percent_score(answers: dict[int, int]) -> float:
    scored = [v for v in answers.values() if v > 0]
    return (sum(scored) / (len(scored) * 5)) * 100 if scored else 0.0


def severity_level(answers: dict[int, int]) -> str | None:
    """The app's deterministic concern level (``createIsaaOutcome``), used as the baseline."""
    if not is_screening_complete(answers):
        return None
    if answers.get(SPEECH_LOSS_ITEM, 0) >= 3 or answers.get(SELF_INJURY_ITEM, 0) >= 3:
        return "urgent"
    pct = percent_score(answers)
    if pct >= HIGH_MINIMUM:
        return "high"
    if pct >= MODERATE_MINIMUM:
        return "moderate"
    return "low"


def administer(full_responses: dict[int, int], stop_after: int | None = None) -> dict[int, int]:
    """Run the adaptive flow against a child's full set of would-be answers.

    ``stop_after`` simulates a caregiver leaving partway through (an incomplete session).
    The returned dict keeps insertion order, i.e. the order the questions were asked.
    """
    answers: dict[int, int] = {}
    while True:
        if stop_after is not None and len(answers) >= stop_after:
            break
        question = next_question_id(answers)
        if question is None:
            break
        answers[question] = full_responses[question]
    return answers
