"""Run with:  python -m unittest discover -s ml/tests -t ml   (from the repository root)."""

from __future__ import annotations

import math
import re
import unittest
from pathlib import Path

import numpy as np

from vaakya_ml import isaa
from vaakya_ml.cohort import ASD_GROUPS, ShiftConfig, generate
from vaakya_ml.features import CONVERSATION_FEATURES, ISAA_FEATURES, conversation_features, isaa_features

ISAA_TS = Path(__file__).resolve().parents[2] / "web" / "lib" / "isaa.ts"


class IsaaMirrorTests(unittest.TestCase):
    """The Python port must match web/lib/isaa.ts, or the models learn the wrong missingness."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.source = ISAA_TS.read_text(encoding="utf-8")

    def test_item_domains_match(self) -> None:
        domains = re.findall(r'^\s*\["(\w+)","', self.source, flags=re.MULTILINE)
        self.assertEqual(tuple(domains), isaa.ITEM_DOMAINS)

    def test_core_sequence_matches(self) -> None:
        core = re.search(r"const CORE = \[([\d,\s]+)\]", self.source).group(1)
        self.assertEqual(tuple(int(x) for x in core.split(",")), isaa.CORE)

    def test_related_clusters_match(self) -> None:
        body = re.search(r"const RELATED: Record<number, number\[\]> = \{(.*?)\}\n", self.source).group(1)
        parsed = {int(k): tuple(int(x) for x in v.split(",") if x.strip()) for k, v in re.findall(r"(\d+):\[([\d,]*)\]", body)}
        self.assertEqual(parsed, isaa.RELATED)

    def test_flow_ends_with_a_complete_or_exhausted_session(self) -> None:
        rng = np.random.default_rng(1)
        for _ in range(200):
            full = {i: int(rng.integers(0, 6)) for i in isaa.ITEM_IDS}
            answers = isaa.administer(full)
            self.assertTrue(isaa.is_screening_complete(answers) or len(answers) == len(isaa.ITEM_IDS))

    def test_known_unreachable_items(self) -> None:
        # The app treats the highest answered id as the "most recent" answer, so whole domains are
        # never asked. If this test fails, the app's flow changed: re-check the simulator and retrain.
        rng = np.random.default_rng(2)

        def unreachable(lowest_answer: int) -> list[int]:
            seen: set[int] = set()
            for _ in range(3000):
                seen |= set(isaa.administer({i: int(rng.integers(lowest_answer, 6)) for i in isaa.ITEM_IDS}))
            return sorted(set(isaa.ITEM_IDS) - seen)

        # Whatever the answers, the emotional and cognitive domains are never reached.
        self.assertEqual(unreachable(0), [10, 11, 12, 13, 14, 37, 38, 39, 40])
        # With no "not applicable" answers, more than half of the 40 items are never asked
        # (22-23 in sampled runs; rare paths make the exact count sampling-dependent).
        without_na = unreachable(1)
        self.assertGreaterEqual(len(without_na), 20)
        self.assertTrue({10, 11, 12, 13, 14, 37, 38, 39, 40} <= set(without_na))


class FeatureTests(unittest.TestCase):
    def test_isaa_feature_length_and_missingness(self) -> None:
        row = isaa_features({1: 4, 2: 0, 15: 3})
        self.assertEqual(len(row), len(ISAA_FEATURES))
        named = dict(zip(ISAA_FEATURES, row))
        self.assertEqual(named["item_1"], 4.0)
        self.assertTrue(math.isnan(named["item_2"]))
        self.assertEqual(named["na_2"], 1.0)
        self.assertTrue(math.isnan(named["item_3"]))
        self.assertEqual(named["na_3"], 0.0)
        self.assertEqual(named["speech_loss_flag"], 1.0)
        self.assertTrue(math.isnan(named["age_years"]))

    def test_empty_inputs(self) -> None:
        self.assertEqual(len(isaa_features({})), len(ISAA_FEATURES))
        self.assertEqual(len(conversation_features({})), len(CONVERSATION_FEATURES))


class SimulatorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.cohort = generate(3000, 11)

    def test_reproducible(self) -> None:
        again = generate(3000, 11)
        np.testing.assert_array_equal(self.cohort.full_responses, again.full_responses)
        self.assertEqual(self.cohort.answers, again.answers)

    def test_labels_come_from_latent_diagnosis_not_answers(self) -> None:
        # Two cohorts with identical children but different caregiver reporting must carry
        # identical diagnoses: labels are a property of the child, not of the answers.
        shifted = generate(3000, 11, ShiftConfig(reporter_bias_shift=1.0))
        np.testing.assert_array_equal(self.cohort.group, shifted.group)
        self.assertFalse(np.array_equal(self.cohort.full_responses, shifted.full_responses))

    def test_autism_labels_mostly_agree_with_diagnosis(self) -> None:
        is_asd = np.isin(self.cohort.group, list(ASD_GROUPS))
        agree = np.mean((self.cohort.label_asd == "yes") == is_asd)
        self.assertGreater(agree, 0.85)
        self.assertLess(agree, 1.0)  # single-rater noise is modelled

    def test_misspecified_generator_differs(self) -> None:
        other = generate(3000, 11, ShiftConfig(misspecify_seed=1))
        self.assertFalse(np.array_equal(self.cohort.full_responses, other.full_responses))


class ExportTests(unittest.TestCase):
    def test_exported_trees_reproduce_scikit_learn(self) -> None:
        from sklearn.ensemble import HistGradientBoostingClassifier

        from vaakya_ml.export import export_binary, export_multiclass, predict_binary, predict_multiclass

        rng = np.random.default_rng(0)
        X = rng.normal(size=(600, 5))
        X[rng.random(X.shape) < 0.2] = np.nan
        y = (np.nan_to_num(X[:, 0]) + rng.normal(scale=0.5, size=600) > 0).astype(int)
        model = HistGradientBoostingClassifier(max_iter=30, random_state=0).fit(X, y)
        head = export_binary(model, (1.0, 0.0))
        expected = model.predict_proba(X)[:, 1]
        got = np.array([predict_binary(head, list(row)) for row in X])
        np.testing.assert_allclose(got, expected, atol=1e-10)

        y3 = np.digitize(np.nan_to_num(X[:, 1]), [-0.5, 0.5])
        model3 = HistGradientBoostingClassifier(max_iter=20, random_state=0).fit(X, y3)
        head3 = export_multiclass(model3, 1.0)
        got3 = np.array([predict_multiclass(head3, list(row)) for row in X])
        np.testing.assert_allclose(got3, model3.predict_proba(X), atol=1e-10)


class ExplanationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        from sklearn.ensemble import HistGradientBoostingClassifier

        from vaakya_ml.export import export_binary

        rng = np.random.default_rng(3)
        X = rng.normal(size=(1500, 6))
        X[rng.random(X.shape) < 0.25] = np.nan
        y = ((np.nan_to_num(X[:, 0]) + np.nan_to_num(X[:, 1]) * np.nan_to_num(X[:, 2])) > 0).astype(int)
        cls.X = X
        cls.model = HistGradientBoostingClassifier(max_iter=40, max_leaf_nodes=15, early_stopping=True, random_state=0).fit(X, y)
        cls.head = export_binary(cls.model, (0.8, -0.1))

    def test_tree_shap_matches_shap_library(self) -> None:
        import shap

        from vaakya_ml.explain import shap_binary

        explainer = shap.TreeExplainer(self.model)
        reference = explainer.shap_values(self.X[:40]) * 0.8
        ours = np.array([shap_binary(self.head, list(row))[1] for row in self.X[:40]])
        np.testing.assert_allclose(ours, reference, atol=1e-10)
        base, _ = shap_binary(self.head, list(self.X[0]))
        self.assertAlmostEqual(base, 0.8 * float(np.ravel(explainer.expected_value)[0]) - 0.1, places=10)

    def test_shap_is_additive_on_calibrated_log_odds(self) -> None:
        from vaakya_ml.explain import shap_binary
        from vaakya_ml.export import predict_binary

        for row in self.X[:20]:
            base, phi = shap_binary(self.head, list(row))
            self.assertAlmostEqual(1 / (1 + math.exp(-(base + sum(phi)))), predict_binary(self.head, list(row)), places=10)

    def test_mulberry32_matches_reference_sequence(self) -> None:
        from vaakya_ml.explain import mulberry32

        draw = mulberry32(1)
        # Reference values from the canonical JavaScript implementation.
        self.assertEqual([round(draw(), 10) for _ in range(3)], [0.6270739406, 0.0027357212, 0.52744704])

    def test_lime_masks_keep_the_full_session_first(self) -> None:
        from vaakya_ml.explain import lime_masks

        masks = lime_masks(5, 50, seed=4)
        self.assertEqual(masks[0], [1] * 5)
        self.assertTrue(all(0 <= sum(m) < 5 for m in masks[1:]))


if __name__ == "__main__":
    unittest.main()
