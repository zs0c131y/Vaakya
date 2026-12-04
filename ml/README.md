# Vaakya classifier proof of concept

Python pipeline that trains review-support classifiers for the two kinds of Vaakya session, stress-tests
them, and exports them as dependency-free JSON that the web app scores in `web/lib/classifier/model.ts`.

**Status: proof of concept, trained on simulated data, not clinically validated.** The models are not
wired into any page. Results and caveats are in [`reports/MODEL_CARD.md`](reports/MODEL_CARD.md).

## What gets trained

| Model | Input | Outputs |
|---|---|---|
| Questionnaire | Adaptive ISAA answers (unasked items missing, "not applicable" kept separate), domain summaries, child age | P(clinician confirms autism), P(referral needed), distribution over severity (none, mild, moderate, severe) |
| Conversational | The structured extraction stored with a free-text conversation | Same three outputs |

Both are gradient-boosted trees (`HistGradientBoostingClassifier`) with probability calibration fitted on a
separate split. Inputs are read from the same fields as the `vaakya.training_record.v1` export
(`docs/data-export.md`), so real labeled sessions plug in without a schema change.

## Explanations: SHAP and LIME

Every prediction can be explained in Python (`vaakya_ml/explain.py`) and in the app
(`web/lib/classifier/explain.ts`, `explainIsaa` / `explainConversation`), with parity tests between them.

- **SHAP:** exact path-dependent TreeSHAP over the exported trees, checked against the `shap` library to
  1e-10. Contributions are on the calibrated log-odds scale and add up exactly: base value + contributions
  = log-odds of the reported probability.
- **LIME:** a local linear surrogate over interpretable components: answered questions and age for a
  questionnaire; discussed domains, raised red flags and age for a conversation. Each perturbed sample
  hides some components, as if they had never been asked. Weights come from a weighted ridge regression
  (`lime.lime_base.LimeBase`). Sampling uses a seeded generator, so the same session always gets the same
  explanation, in either language.

`train.py` also reports global SHAP importance, the share of attribution on the app's own score features,
and LIME-vs-SHAP agreement. See the model card.

## Why simulated data, and how it avoids copying the app's formula

No public item-level ISAA dataset exists, and the public autism-screening sets compute their label from
the item total (see [`DATASETS.md`](DATASETS.md)). `vaakya_ml/cohort.py` instead simulates children from
an explicit generative model: diagnostic group (typical, autism, autism with intellectual disability or ADHD,
intellectual disability, ADHD, language disorder, anxiety), correlated latent traits, a graded-response
item model, caregiver reporting styles, and the app's own adaptive question flow. Parameters are
calibrated to the published ISAA field trial (AUROC 0.931 at cut-off 70, Cronbach's alpha 0.932, group
ordering autism > ADHD > ID > other > controls; Chakraborty et al., 2015, doi:10.4103/0253-7176.155616).

To stop the model from simply relearning the app's scoring formula:

1. **Labels come from each child's hidden diagnosis and severity, never from the answers.** Clinician
   disagreement and "uncertain" labels are modelled near the boundary.
2. **Beyond-app-score AUROC** measures accuracy only among sessions with the same app score. A copy of the
   formula scores exactly 0.50 there.
3. **Misspecified simulators**: test cohorts from five deliberately altered generators show how much the
   result depends on the simulator's assumptions.
4. **Real data**: an external check on real children (Polish Q-CHAT), and `--real` for Vaakya's own
   clinician-labeled export. Only real-data results count as evidence.

## Run it

From the repository root:

```powershell
python -m pip install -r ml/requirements.txt
cd ml
python -m vaakya_ml.train                    # a few minutes: 50k train / 12.5k calibration / 25k test
python -m vaakya_ml.external_qchat           # downloads and verifies the Polish Q-CHAT file, scores it
cd ..
python -m unittest discover -s ml/tests -t ml
```

`train.py` writes `ml/reports/report.json`, regenerates `ml/reports/MODEL_CARD.md`, and refreshes
`web/lib/classifier/models/*.json` and `web/lib/classifier/parity-fixture.json`. Afterwards run `npm test`
in `web/`: the parity tests confirm that TypeScript reproduces the scikit-learn probabilities, the feature
vectors, and the adaptive question order.

### With real labeled sessions

```powershell
python -m vaakya_ml.train --real path\to\vaakya-training-export.jsonl                  # validate only
python -m vaakya_ml.train --real path\to\vaakya-training-export.jsonl --train-on-real  # also train (weighted x5)
```

Training on pilot data is a separate data use from clinical review and needs governance approval first
(`docs/data-export.md`). When `--train-on-real` is used, the real-data metrics in the report are optimistic,
because the same sessions were trained on. Hold some out for a clean estimate.

## Adaptive questionnaire: defect found and fixed

Building the simulator surfaced two problems in the app's adaptive flow (`web/lib/isaa.ts`). Together they
meant the **emotional responsiveness (items 10-14) and cognitive (items 37-40) domains were never asked**,
and with no "not applicable" answers more than half of the 40 items were never reached.

1. **Wrong "most recent answer".** `nextIsaaQuestionId` read it as `Object.keys(answers).at(-1)`, but
   JavaScript lists integer keys in ascending order, so it got the highest-numbered answered item. The Back
   button had the same flaw and removed the highest-numbered answer, not the last one given. Fixed: the
   questionnaire records the order answers were given (`answerOrder`, read through `isaaAnswerOrder`), and
   both follow-ups and Back use it.
2. **No route to two domains.** Fixing the order alone was not enough. Emotional and cognitive had no core
   question and did not count towards completion, so sessions finished first. Fixed: each has a core
   question (10 and 37) with a follow-up cluster, and every domain must be covered before the questionnaire
   can finish.

After the fix, every finished session asks all six domains. On the simulated cohort, sessions average about
14 questions.

**Remaining limitation (design, not fixed):** an elevated answer is followed up by only one related question
before the flow returns to the core list, so a few items (for example 7, 8, 9, 14, 35 and 36) are rarely or
never asked. Making follow-ups go deeper would lengthen the questionnaire and needs a clinical decision.

## Layout

```
ml/
  vaakya_ml/isaa.py            Python port of the ISAA flow and scoring (kept in sync by tests)
  vaakya_ml/cohort.py          synthetic cohort generator
  vaakya_ml/features.py        feature definitions (mirrored in web/lib/classifier/features.ts)
  vaakya_ml/train.py           train, calibrate, stress-test, export
  vaakya_ml/export.py          scikit-learn trees -> JSON, plus a reference evaluator
  vaakya_ml/explain.py         SHAP (TreeSHAP) and LIME explanations
  vaakya_ml/records.py         reader for the app's labeled-session export
  vaakya_ml/external_qchat.py  external validation on the Polish Q-CHAT dataset
  vaakya_ml/model_card.py      renders reports/MODEL_CARD.md
  reports/                     generated evaluation reports
  tests/                       unit tests
```
