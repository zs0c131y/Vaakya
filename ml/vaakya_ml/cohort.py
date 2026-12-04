"""Synthetic ISAA cohort generator.

There is no public item-level ISAA dataset, and the public autism-screening datasets (UCI AQ-10,
Q-CHAT-10) use different instruments and derive their label from the same items, so a model
trained on them learns the scoring rule, not a clinical judgment. This module generates a cohort
from an explicit, documented generative model instead.

Generative model, per child:

1. **Diagnostic group.** One of typical development, autism (alone, with intellectual disability,
   or with ADHD), intellectual disability, ADHD, language disorder, or anxiety / other psychiatric
   disorder, matching the comparison groups of the ISAA field trials (Chakraborty et al., 2015,
   doi:10.4103/0253-7176.155616).
2. **Latent traits.** Eight correlated traits (social communication, language, repetitive
   behaviour, sensory, emotional dysregulation, hyperactivity / attention, cognitive delay,
   splinter skills), drawn as group profile x severity + correlated individual variation.
   Females with autism get a slightly attenuated observable profile.
3. **Item responses.** A multidimensional graded-response model maps traits to 1-5 answers. Item
   loadings follow item content (for example, ADHD loads on restlessness, aggression, tantrums,
   pain insensitivity and peer relations, as the field trial reported). Speech loss and
   self-injury are separate events, as they behave in practice.
4. **Caregiver as reporter.** Per-caregiver leniency/severity bias, response-scale use, a share of
   minimising or highly worried caregivers, random responders, and "not applicable" answers that
   depend on age and on whether the child speaks.
5. **Administration.** The app's adaptive flow (``isaa.administer``) decides which items are
   seen; a share of caregivers stop early.
6. **Clinician label.** Taken from the latent diagnosis and severity, never from the answers, with
   boundary-dependent disagreement and "uncertain" labels to model single-rater noise.
7. **Conversational extraction.** The same child described in a free-text conversation, passed
   through a noisy model of the structured extraction the app stores (partial coverage, strength
   misgrading, missed red flags).

The parameters are calibrated so that the full-form ISAA total separates autism from other groups
with an AUC close to the published 0.93 at the cut-off of 70, the group ordering matches the field
trial (autism > ADHD > intellectual disability > other disorders > controls), and the internal
consistency is near the published Cronbach's alpha of 0.93. ``train.py`` checks and reports all
three every run.
"""

from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

from .isaa import ITEM_IDS, NOT_APPLICABLE, SELF_INJURY_ITEM, SPEECH_LOSS_ITEM, administer

TRAITS = ("sc", "lang", "rrb", "sens", "emo", "hyp", "cog", "sav")
T = {name: index for index, name in enumerate(TRAITS)}

GROUPS = ("typical", "asd", "asd_id", "asd_adhd", "id", "adhd", "language", "anxiety_other")
ASD_GROUPS = {"asd", "asd_id", "asd_adhd"}

# Clinic-referral mix: the population a pilot clinic actually sees.
CLINIC_MIX = {
    "typical": 0.28, "asd": 0.22, "asd_id": 0.05, "asd_adhd": 0.04,
    "id": 0.11, "adhd": 0.12, "language": 0.10, "anxiety_other": 0.08,
}
# Community mix: open caregiver screening, roughly 3% autism.
COMMUNITY_MIX = {
    "typical": 0.83, "asd": 0.022, "asd_id": 0.005, "asd_adhd": 0.004,
    "id": 0.02, "adhd": 0.06, "language": 0.04, "anxiety_other": 0.019,
}

# Group profiles in latent-SD units (sc, lang, rrb, sens, emo, hyp, cog, sav).
ASD_PROFILE = np.array([1.00, 0.70, 0.85, 0.65, 0.35, 0.25, 0.30, 0.35])
ID_PROFILE = np.array([0.35, 1.10, 0.20, 0.25, 0.15, 0.30, 1.70, 0.00])
ADHD_PROFILE = np.array([0.35, 0.05, 0.05, 0.30, 0.60, 2.10, 0.20, 0.00])
LANGUAGE_PROFILE = np.array([0.25, 1.50, 0.05, 0.05, 0.15, 0.10, 0.25, 0.00])
ANXIETY_PROFILE = np.array([0.45, 0.05, 0.25, 0.35, 1.70, 0.20, 0.00, 0.00])

TRAIT_CORRELATION = np.array([
    # sc    lang  rrb   sens  emo   hyp   cog   sav
    [1.00, 0.50, 0.40, 0.30, 0.20, 0.15, 0.25, 0.05],
    [0.50, 1.00, 0.25, 0.20, 0.10, 0.10, 0.40, 0.00],
    [0.40, 0.25, 1.00, 0.40, 0.25, 0.15, 0.15, 0.15],
    [0.30, 0.20, 0.40, 1.00, 0.30, 0.20, 0.15, 0.05],
    [0.20, 0.10, 0.25, 0.30, 1.00, 0.40, 0.10, 0.00],
    [0.15, 0.10, 0.15, 0.20, 0.40, 1.00, 0.20, 0.00],
    [0.25, 0.40, 0.15, 0.15, 0.10, 0.20, 1.00, 0.00],
    [0.05, 0.00, 0.15, 0.05, 0.00, 0.00, 0.00, 1.00],
])
INDIVIDUAL_SD = 0.70


def _loadings() -> np.ndarray:
    spec: dict[int, dict[str, float]] = {
        1: {"sc": 1.4}, 2: {"sc": 1.3}, 3: {"sc": 1.3, "emo": 0.3}, 4: {"sc": 1.4},
        5: {"sc": 1.3, "cog": 0.3}, 6: {"sc": 1.1, "cog": 0.4, "hyp": 0.2}, 7: {"sc": 0.9, "rrb": 0.7},
        8: {"sc": 0.8, "hyp": 0.7}, 9: {"sc": 0.9, "hyp": 0.7, "emo": 0.3},
        10: {"sc": 0.6, "emo": 0.8}, 11: {"emo": 1.3, "sens": 0.3}, 12: {"sc": 0.6, "rrb": 0.7},
        13: {"cog": 0.7, "hyp": 0.7, "sc": 0.4}, 14: {"hyp": 1.1, "emo": 0.5},
        16: {"sc": 1.0, "lang": 0.7}, 17: {"rrb": 0.7, "lang": 0.7}, 18: {"lang": 0.7, "rrb": 0.6, "sc": 0.4},
        19: {"lang": 0.7, "rrb": 0.6}, 20: {"sc": 1.0, "lang": 0.9}, 21: {"lang": 1.2},
        22: {"lang": 0.8, "sc": 0.6}, 23: {"sc": 1.0, "lang": 0.6},
        24: {"rrb": 1.4}, 25: {"rrb": 1.1}, 26: {"hyp": 1.4}, 27: {"hyp": 1.0, "emo": 0.7},
        28: {"emo": 0.9, "hyp": 0.8}, 30: {"rrb": 1.2, "emo": 0.4},
        31: {"sens": 1.4}, 32: {"sens": 0.7, "cog": 0.6, "sc": 0.3}, 33: {"sens": 0.8, "cog": 0.6},
        34: {"sens": 1.0, "rrb": 0.5}, 35: {"sens": 0.9, "hyp": 0.6}, 36: {"sens": 0.9, "cog": 0.5},
        37: {"hyp": 1.1, "cog": 0.6}, 38: {"cog": 1.0, "lang": 0.6}, 39: {"sav": 1.0, "rrb": 0.3},
        40: {"sav": 1.1},
    }
    matrix = np.zeros((len(ITEM_IDS), len(TRAITS)))
    for item, loads in spec.items():
        for trait, value in loads.items():
            matrix[item - 1, T[trait]] = value
    return matrix


LOADINGS = _loadings()
CATEGORY_STEP = 1.05  # distance between successive response-category thresholds


@dataclass
class Cohort:
    group: np.ndarray            # (n,) str
    sex: np.ndarray              # (n,) "male" | "female"
    age_years: np.ndarray        # (n,) int
    asd_severity: np.ndarray     # (n,) float, 0 for non-autistic children
    traits: np.ndarray           # (n, 8)
    regression: np.ndarray       # (n,) bool
    self_injury: np.ndarray      # (n,) bool
    full_responses: np.ndarray   # (n, 40) int, 0 = not applicable
    answers: list[dict[int, int]] = field(default_factory=list)
    reported_age: np.ndarray | None = None   # age recorded at intake, NaN when skipped
    label_asd: np.ndarray | None = None       # "yes" | "no" | "uncertain"
    label_referral: np.ndarray | None = None  # "yes" | "no" | "uncertain"
    label_severity: np.ndarray | None = None  # "none" | "mild" | "moderate" | "severe" | None
    extractions: list[dict] = field(default_factory=list)


@dataclass
class ShiftConfig:
    """Knobs for stress-testing a trained model outside the training distribution."""
    mix: dict[str, float] = field(default_factory=lambda: dict(CLINIC_MIX))
    reporter_bias_shift: float = 0.0     # +: caregivers over-report, -: under-report
    extra_not_applicable: float = 0.0    # added per-item probability of "not applicable"
    min_age: int = 2
    max_age: int = 12
    dropout_rate: float = 0.06           # share of caregivers who stop before completion
    full_form: bool = False              # administer all 40 items instead of the adaptive flow
    full_form_share: float = 0.0         # share of sessions answered on the full form
    misspecify_seed: int | None = None   # perturb the generative model itself (see ``_model_params``)


def _model_params(shift: "ShiftConfig") -> dict:
    """The generative model's structural parameters.

    With ``misspecify_seed`` set, every item loading is rescaled by up to +/-45%, new
    cross-loadings appear, group profiles are perturbed and the response scale changes. A model
    trained on the default generator and evaluated on a perturbed one shows how much of its
    accuracy depends on assumptions baked into this simulator, rather than on the signal.
    """
    params = {
        "loadings": LOADINGS.copy(),
        "asd": ASD_PROFILE.copy(), "id": ID_PROFILE.copy(), "adhd": ADHD_PROFILE.copy(),
        "language": LANGUAGE_PROFILE.copy(), "anxiety": ANXIETY_PROFILE.copy(),
        "step": CATEGORY_STEP, "threshold": 1.35,
    }
    if shift.misspecify_seed is None:
        return params
    rng = np.random.default_rng(10_000 + shift.misspecify_seed)
    loadings = params["loadings"] * rng.uniform(0.55, 1.45, size=LOADINGS.shape)
    cross = (rng.random(LOADINGS.shape) < 0.12) & (LOADINGS == 0)
    loadings[cross] = rng.uniform(0.2, 0.6, size=int(cross.sum()))
    params["loadings"] = loadings
    for key in ("asd", "id", "adhd", "language", "anxiety"):
        params[key] = np.clip(params[key] + rng.normal(0, 0.3, size=len(TRAITS)), 0, None)
    params["step"] = CATEGORY_STEP * rng.uniform(0.8, 1.25)
    params["threshold"] = 1.35 + rng.normal(0, 0.2)
    return params


def _sigmoid(x: np.ndarray) -> np.ndarray:
    return 1.0 / (1.0 + np.exp(-x))


def generate(n: int, seed: int, shift: ShiftConfig | None = None) -> Cohort:
    shift = shift or ShiftConfig()
    rng = np.random.default_rng(seed)

    names = list(shift.mix)
    probabilities = np.array([shift.mix[g] for g in names], dtype=float)
    group = rng.choice(names, size=n, p=probabilities / probabilities.sum())
    is_asd = np.isin(group, list(ASD_GROUPS))

    male_share = np.where(is_asd, 0.80, np.where(np.isin(group, ["adhd"]), 0.75, 0.52))
    sex = np.where(rng.random(n) < male_share, "male", "female")
    age = rng.integers(shift.min_age, shift.max_age + 1, size=n)

    # Autism severity on a continuous latent scale; labels are cut from it later.
    asd_severity = np.where(is_asd, np.clip(1.15 + rng.gamma(2.2, 0.48, size=n), 1.0, 4.6), 0.0)
    asd_severity = np.where(group == "asd_id", asd_severity + 0.35, asd_severity)

    params = _model_params(shift)
    mean = np.zeros((n, len(TRAITS)))
    mean += asd_severity[:, None] * params["asd"]
    other_scale = rng.uniform(0.7, 1.3, size=n)
    mean += np.where(group == "id", 1.0, np.where(group == "asd_id", 0.7, 0.0))[:, None] * other_scale[:, None] * params["id"]
    mean += np.where(group == "adhd", 1.0, np.where(group == "asd_adhd", 0.75, 0.0))[:, None] * other_scale[:, None] * params["adhd"]
    mean += (group == "language")[:, None] * other_scale[:, None] * params["language"]
    mean += (group == "anxiety_other")[:, None] * other_scale[:, None] * params["anxiety"]
    # Camouflaging: autistic girls tend to show fewer observable social and repetitive signs.
    female_asd = is_asd & (sex == "female")
    mean[female_asd, T["sc"]] -= 0.25
    mean[female_asd, T["rrb"]] -= 0.35

    chol = np.linalg.cholesky(TRAIT_CORRELATION)
    traits = mean + INDIVIDUAL_SD * rng.standard_normal((n, len(TRAITS))) @ chol.T

    # Rare events with their own base rates.
    regression_rate = np.select([is_asd, group == "id", group == "language"], [0.22, 0.04, 0.03], 0.008)
    regression = rng.random(n) < regression_rate
    sib_logit = -4.2 + 0.55 * traits[:, T["emo"]] + 0.45 * traits[:, T["cog"]] + 0.35 * traits[:, T["hyp"]] + 0.25 * np.clip(asd_severity, 0, None)
    self_injury = rng.random(n) < _sigmoid(sib_logit)

    full = _responses(rng, traits, regression, self_injury, age, shift, params)
    cohort = Cohort(group, sex, age, asd_severity, traits, regression, self_injury, full)

    _administer(rng, cohort, shift)
    _labels(rng, cohort)
    cohort.extractions = [_extraction(rng, cohort, i) for i in range(n)]
    return cohort


def _responses(rng, traits, regression, self_injury, age, shift: ShiftConfig, params: dict) -> np.ndarray:
    n = traits.shape[0]
    item_threshold = np.full(len(ITEM_IDS), params["threshold"])
    item_threshold[[38, 39]] = 1.9  # memory and savant items are rarer endorsements
    item_threshold[[6, 7, 8]] -= 0.15  # play and peer items endorsed more freely by caregivers

    reporter_bias = rng.normal(0.0, 0.30, size=n) + shift.reporter_bias_shift
    style = rng.random(n)
    reporter_bias[style < 0.08] -= 0.8                    # minimising caregivers
    reporter_bias[(style >= 0.08) & (style < 0.13)] += 0.8  # highly worried caregivers
    scale_use = rng.lognormal(0.0, 0.18, size=n)          # extreme vs. central response style

    eta = (traits @ params["loadings"].T) * scale_use[:, None] + reporter_bias[:, None]
    # Toddlers: everyday social expectations are looser, so typical answers drift upward a little.
    eta += np.where(age < 3, 0.25, 0.0)[:, None]

    thresholds = item_threshold[None, :, None] + params["step"] * np.arange(4)[None, None, :]
    cumulative = _sigmoid(1.15 * (eta[:, :, None] - thresholds))  # P(Y >= k + 2)
    uniform = rng.random((n, len(ITEM_IDS)))[:, :, None]
    responses = 1 + (uniform < cumulative).sum(axis=2)

    # Speech loss: a reported regression is answered frequently or more; otherwise rarely.
    speech = np.where(regression, rng.choice([3, 4, 5], size=n, p=[0.3, 0.35, 0.35]),
                      rng.choice([1, 2, 3], size=n, p=[0.9, 0.08, 0.02]))
    responses[:, SPEECH_LOSS_ITEM - 1] = speech
    injury = np.where(self_injury, rng.choice([3, 4, 5], size=n, p=[0.5, 0.3, 0.2]),
                      rng.choice([1, 2], size=n, p=[0.88, 0.12]))
    responses[:, SELF_INJURY_ITEM - 1] = injury

    # Random responders.
    random_rows = rng.random(n) < 0.02
    responses[random_rows] = rng.integers(1, 6, size=(int(random_rows.sum()), len(ITEM_IDS)))

    # "Not applicable": speech-dependent items for children who do not speak, peer and
    # conversation items for toddlers, and occasional item-level uncertainty.
    nonverbal = _sigmoid(2.2 * (traits[:, T["lang"]] + 0.4 * traits[:, T["sc"]] - 3.1)) > rng.random(n)
    speech_items = np.array([17, 18, 21, 22]) - 1
    na = np.zeros_like(responses, dtype=bool)
    na[:, speech_items] |= nonverbal[:, None] & (rng.random((n, len(speech_items))) < 0.5)
    responses[np.ix_(nonverbal, speech_items)] = np.maximum(responses[np.ix_(nonverbal, speech_items)], 4)
    responses[nonverbal, 19] = 5  # back-and-forth conversation
    toddler_items = np.array([9, 20, 23, 22, 38]) - 1
    na[:, toddler_items] |= (age < 3)[:, None] & (rng.random((n, len(toddler_items))) < 0.35)
    na |= rng.random(responses.shape) < (0.02 + shift.extra_not_applicable)
    na[:, [SPEECH_LOSS_ITEM - 1, SELF_INJURY_ITEM - 1]] &= rng.random((n, 2)) < 0.15
    responses[na] = NOT_APPLICABLE
    return responses.astype(int)


def _administer(rng, cohort: Cohort, shift: ShiftConfig) -> None:
    n = len(cohort.group)
    dropout = rng.random(n) < shift.dropout_rate
    full_form = rng.random(n) < shift.full_form_share
    for i in range(n):
        full = {item: int(cohort.full_responses[i, item - 1]) for item in ITEM_IDS}
        if shift.full_form or full_form[i]:
            cohort.answers.append(full)
            continue
        stop_after = int(rng.integers(3, 12)) if dropout[i] else None
        cohort.answers.append(administer(full, stop_after))
    # Age is optional at intake; about one caregiver in ten skips it.
    cohort.reported_age = np.where(rng.random(n) < 0.9, cohort.age_years.astype(float), np.nan)


def _labels(rng, cohort: Cohort) -> None:
    n = len(cohort.group)
    is_asd = np.isin(cohort.group, list(ASD_GROUPS))
    sc = cohort.traits[:, T["sc"]]
    u = rng.random(n)

    near_boundary_asd = is_asd & (cohort.asd_severity < 1.7)
    look_alike = ~is_asd & (sc > 1.4)
    label_asd = np.where(is_asd, "yes", "no").astype(object)
    flip = np.where(near_boundary_asd | look_alike, 0.07, 0.012)
    uncertain = np.where(near_boundary_asd | look_alike, 0.16, 0.03)
    label_asd[u < flip] = np.where(is_asd[u < flip], "no", "yes")
    label_asd[(u >= flip) & (u < flip + uncertain)] = "uncertain"

    noisy_severity = cohort.asd_severity + rng.normal(0, 0.22, size=n)
    severity = np.select([noisy_severity < 2.05, noisy_severity < 2.85], ["mild", "moderate"], "severe").astype(object)
    severity = np.where(label_asd == "yes", severity, np.where(label_asd == "no", "none", None))

    impaired = cohort.traits.max(axis=1) > 1.6
    needs = (
        is_asd
        | np.isin(cohort.group, ["id", "language"])
        | cohort.regression
        | cohort.self_injury
        | (np.isin(cohort.group, ["adhd", "anxiety_other"]) & impaired)
    )
    label_referral = np.where(needs, "yes", "no").astype(object)
    v = rng.random(n)
    label_referral[v < 0.025] = np.where(needs[v < 0.025], "no", "yes")
    label_referral[(v >= 0.025) & (v < 0.06)] = "uncertain"

    cohort.label_asd, cohort.label_severity, cohort.label_referral = label_asd, severity, label_referral


SCREENING_TRAIT_MAP = {
    "social_communication": {"sc": 1.0},
    "language_communication": {"lang": 0.65, "sc": 0.45},
    "restricted_repetitive": {"rrb": 1.0},
    "sensory": {"sens": 1.0},
    "emotional_regulation": {"emo": 0.6, "hyp": 0.5},
    "adaptive_functioning": {"cog": 0.7, "lang": 0.3},
}
STRENGTHS = ("none", "mild", "moderate", "strong")


def _extraction(rng, cohort: Cohort, i: int) -> dict:
    """A noisy stand-in for the structured extraction stored with a conversational session."""
    traits = cohort.traits[i]
    turns = int(rng.integers(2, 14))
    coverage = 1 - np.exp(-turns / 6.0)
    domains = {}
    for domain, loads in SCREENING_TRAIT_MAP.items():
        level = sum(traits[T[t]] * w for t, w in loads.items())
        discussed = rng.random() < min(0.97, coverage * (0.45 + 0.5 * _sigmoid(np.array(level - 0.8)).item()))
        if not discussed:
            domains[domain] = {"present": False, "strength": "none", "indicators": [], "age_relevance": "unknown"}
            continue
        graded = level + rng.normal(0, 0.75)
        strength = STRENGTHS[int(np.digitize(graded, [0.7, 1.6, 2.5]))]
        relevance_draw = level + rng.normal(0, 0.8)
        relevance = ("typical", "unclear", "possibly_atypical", "atypical")[int(np.digitize(relevance_draw, [0.4, 1.0, 1.9]))]
        count = int(rng.poisson(1.1 * STRENGTHS.index(strength))) if strength != "none" else 0
        domains[domain] = {
            "present": strength != "none",
            "strength": strength,
            "indicators": ["indicator"] * count,
            "age_relevance": relevance,
        }
    max_level = max(sum(traits[T[t]] * w for t, w in loads.items()) for loads in SCREENING_TRAIT_MAP.values())
    flags = {
        "language_regression": bool(cohort.regression[i] and rng.random() < 0.7 * coverage + 0.2),
        "skill_regression": bool(cohort.regression[i] and rng.random() < 0.3),
        "self_harm_or_safety_risk": bool(cohort.self_injury[i] and rng.random() < 0.6),
        "major_daily_impairment": bool(max_level > 2.4 and rng.random() < 0.5 * coverage + 0.1),
    }
    informative = sum(1 for d in domains.values() if d["age_relevance"] != "unknown")
    confidence = "high" if informative >= 5 else "medium" if informative >= 3 else "low"
    return {
        "schema_version": "vaakya.screening.v1",
        "child": {"age_months": int(cohort.age_years[i] * 12 + rng.integers(0, 12)) if rng.random() < 0.7 else None},
        "domains": domains,
        "red_flags": flags,
        "llama_confidence": confidence,
    }
