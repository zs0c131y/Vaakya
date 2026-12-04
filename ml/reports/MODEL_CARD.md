# Vaakya classifier proof of concept: model card

Generated 2026-12-04T04:34:59+00:00 by `python -m vaakya_ml.train` (seed 7, generator `vaakya.synthetic_isaa.v1`).

> **Status: proof of concept, trained only on simulated data. Not clinically validated.** These figures
> describe how well the models recover the simulator's own ground truth. They are not evidence of
> real-world accuracy. Real-world performance is unknown until the models are evaluated on held-out,
> clinician-labeled sessions (`--real`).

## What the models do

Two model families share one output contract: the probability that a clinician would confirm autism,
the probability that a referral is needed, and a distribution over clinician severity (none, mild,
moderate, severe).

- **Questionnaire model:** the adaptive ISAA answers as stored for a session (unasked items missing, "not
  applicable" kept separate), per-domain summaries, and the child's age when given.
- **Conversational model:** the structured extraction stored with a free-text conversation.

Both are gradient-boosted trees (scikit-learn `HistGradientBoostingClassifier`), with Platt or temperature
calibration fitted on a separate split. They are exported as JSON and scored in the web app without Python.

## Guarding against "copying the app's formula"

1. **Labels never come from the answers.** Each simulated child has a hidden diagnosis and severity. The
   clinician label is drawn from that, with realistic disagreement near the boundary. Public sets such as UCI
   AQ-10 and Kaggle Q-CHAT-10 compute the label from the item total, so any model trained on them just
   relearns that sum.
2. **Beyond-app-score AUROC.** Accuracy measured only among sessions with the same app score. The app's
   formula is constant there, so copying it scores exactly 0.50. Higher values mean signal the formula misses,
   such as which items are elevated, look-alike profiles (ADHD, intellectual disability, anxiety) and
   regression or safety flags.
3. **Misspecified simulators.** Test cohorts drawn from five deliberately altered generators: different item
   loadings, extra cross-loadings, shifted group profiles and a different response scale. The drop from
   in-distribution performance is a rough measure of how much accuracy depends on this simulator's assumptions.
4. **Real data hooks.** `--real export.jsonl` scores the app's own labeled export, and `--train-on-real` adds it
   to training. Only those results count as evidence.

## Simulator calibration against the published ISAA field trial

- Full-form total, autism vs. all other groups: AUROC **0.9007**; vs. typical development: **0.9461**
- Cut-off 70: sensitivity 86.2%, specificity 76.8%
- Cronbach's alpha: **0.9423**
- Mean full-form total by group: typical 55.0, asd 95.2, asd_id 114.9, asd_adhd 109.6, id 66.2, adhd 68.5, language 62.1, anxiety_other 62.9
- Reference: ISAA field trial: AUROC 0.931 at cut-off 70, Cronbach alpha 0.932, mean totals autism > ADHD > ID > other > controls (Chakraborty et al., 2015, doi:10.4103/0253-7176.155616).

## Questionnaire model

Operating thresholds (chosen on the calibration split): screen ≥ 0.155 (targets 90% sensitivity), balanced ≥ 0.28.

Calibration-split AUROC: boosted trees 0.9186, logistic regression 0.916.

### Autism head

| Scenario | Autism prevalence | Model AUROC | App score AUROC | Beyond app score | Model sensitivity | Model specificity | Model PPV |
|---|---|---|---|---|---|---|---|
| Held-out clinic cohort | 30.6% | 0.918 | 0.902 | 0.6107 | 90.1% | 75.4% | 61.8% |
| Community screening, ~3% autism | 4.5% | 0.825 | 0.818 | 0.5082 | 71.0% | 82.4% | 16.1% |
| Caregivers under-report | 31.0% | 0.912 | 0.895 | 0.6211 | 83.3% | 84.0% | 70.1% |
| Caregivers over-report | 30.3% | 0.914 | 0.901 | 0.6319 | 93.7% | 61.8% | 51.6% |
| Many 'not applicable' answers | 29.7% | 0.920 | 0.903 | 0.6407 | 90.2% | 74.7% | 60.0% |
| Toddlers only (2-3 years) | 31.8% | 0.917 | 0.905 | 0.6023 | 91.0% | 74.3% | 62.3% |
| Full 40-item form | 30.7% | 0.938 | 0.899 | 0.7675 | 92.7% | 76.4% | 63.5% |
| Misspecified simulator #1 | 31.4% | 0.948 | 0.935 | 0.6204 | 93.1% | 78.4% | 66.4% |
| Misspecified simulator #2 | 31.0% | 0.874 | 0.885 | 0.5188 | 91.6% | 59.5% | 50.4% |
| Misspecified simulator #3 | 31.2% | 0.929 | 0.918 | 0.6148 | 92.9% | 72.3% | 60.3% |
| Misspecified simulator #4 | 30.2% | 0.930 | 0.920 | 0.6005 | 93.2% | 72.6% | 59.6% |
| Misspecified simulator #5 | 30.8% | 0.942 | 0.930 | 0.6539 | 94.8% | 71.8% | 60.0% |

The app's own decision rule on the held-out cohort: sensitivity 42.1%, specificity 91.3%, PPV 68.0%.

Misspecified simulators (mean of five): model AUROC 0.9244 (worst 0.8736), app score AUROC 0.9175, beyond-app-score AUROC 0.6017.

Specificity at the screen threshold by comparison group: typical 84.5%, id 66.8%, adhd 75.5%, language 67.0%, anxiety_other 71.6%.

| Subgroup | n | AUROC | Sensitivity | Specificity |
|---|---|---|---|---|
| female | 8848 | 0.896 | 86.6% | 76.2% |
| male | 15085 | 0.922 | 91.0% | 74.9% |
| age 2-3 | 4473 | 0.914 | 90.1% | 73.0% |
| age 4-6 | 6464 | 0.928 | 90.8% | 76.1% |
| age 7-12 | 12996 | 0.915 | 89.7% | 76.0% |

### Referral and severity heads

- Referral AUROC 0.7992 (app score 0.779).
- Severity: macro-F1 0.5285, quadratic-weighted kappa 0.7381 (app concern level vs. clinician severity: 0.4488).

## Conversational model

Operating thresholds (chosen on the calibration split): screen ≥ 0.1525 (targets 90% sensitivity), balanced ≥ 0.36.

Calibration-split AUROC: boosted trees 0.9061, logistic regression 0.8984.

### Autism head

| Scenario | Autism prevalence | Model AUROC | App score AUROC | Beyond app score | Model sensitivity | Model specificity | Model PPV |
|---|---|---|---|---|---|---|---|
| Held-out clinic cohort | 30.6% | 0.907 | 0.862 | 0.7233 | 90.2% | 67.3% | 54.8% |
| Community screening, ~3% autism | 4.5% | 0.822 | 0.804 | 0.5746 | 74.5% | 74.1% | 12.1% |
| Caregivers under-report | 31.0% | 0.907 | 0.861 | 0.7386 | 90.2% | 66.7% | 54.9% |
| Caregivers over-report | 30.3% | 0.906 | 0.862 | 0.7272 | 90.4% | 67.0% | 54.3% |
| Many 'not applicable' answers | 29.7% | 0.909 | 0.864 | 0.7374 | 90.4% | 66.7% | 53.4% |
| Toddlers only (2-3 years) | 31.8% | 0.908 | 0.860 | 0.7385 | 90.5% | 66.3% | 55.7% |
| Full 40-item form | 30.7% | 0.911 | 0.869 | 0.7245 | 90.8% | 67.6% | 55.3% |
| Misspecified simulator #1 | 31.4% | 0.939 | 0.893 | 0.7741 | 93.8% | 66.5% | 56.2% |
| Misspecified simulator #2 | 31.0% | 0.878 | 0.860 | 0.6847 | 87.4% | 66.6% | 54.1% |
| Misspecified simulator #3 | 31.2% | 0.897 | 0.852 | 0.7239 | 88.7% | 67.7% | 55.5% |
| Misspecified simulator #4 | 30.2% | 0.911 | 0.864 | 0.7522 | 92.9% | 61.8% | 51.3% |
| Misspecified simulator #5 | 30.8% | 0.928 | 0.874 | 0.7682 | 92.5% | 67.8% | 56.1% |

The app's own decision rule on the held-out cohort: sensitivity 69.5%, specificity 84.0%, PPV 65.6%.

Misspecified simulators (mean of five): model AUROC 0.9105 (worst 0.8779), app score AUROC 0.8685, beyond-app-score AUROC 0.7406.

Specificity at the screen threshold by comparison group: typical 76.2%, id 57.2%, adhd 66.6%, language 61.0%, anxiety_other 63.0%.

| Subgroup | n | AUROC | Sensitivity | Specificity |
|---|---|---|---|---|
| female | 8848 | 0.883 | 85.8% | 68.1% |
| male | 15085 | 0.911 | 91.4% | 66.6% |
| age 2-3 | 4473 | 0.907 | 90.3% | 66.4% |
| age 4-6 | 6464 | 0.913 | 91.1% | 66.5% |
| age 7-12 | 12996 | 0.904 | 89.7% | 68.0% |

### Referral and severity heads

- Referral AUROC 0.814 (app score 0.7869).
- Severity: macro-F1 0.5141, quadratic-weighted kappa 0.7193.

## Explanations (SHAP and LIME)

Every prediction can be explained two ways, in Python (`vaakya_ml/explain.py`) and in the app
(`web/lib/classifier/explain.ts`), with parity tests between them:

- **SHAP** (exact TreeSHAP, checked against the `shap` library): how much each input moved this session's
  autism log-odds away from the average session. The contributions add up exactly to the prediction.
- **LIME** (local surrogate, regression from the `lime` library): how the probability changes when individual
  answers, domains or red flags are hidden, as if they had never been asked or mentioned.

### Questionnaire model

- Share of SHAP attribution on the app's own score features (totals, percentages, counts): **37.1%**.
  The rest comes from individual answers, domain patterns, red flags and age. This is the same "not just
  copying the formula" question as the beyond-app-score AUROC, seen from the inside.
- LIME vs. SHAP agreement over 150 sessions: mean rank correlation 0.5964, and LIME's top component is in SHAP's top three 47.3% of the time.

| Input group | Mean absolute SHAP (log-odds) |
|---|---|
| percent | 1.0387 |
| social domain summary | 0.4548 |
| communication domain summary | 0.2065 |
| Q24 Shows repetitive body movements | 0.1247 |
| Q15 Lost words or speech they previously used | 0.1217 |
| Q28 Has frequent intense tantrums | 0.1033 |
| Q16 Has difficulty using or understanding gestures, pointing, or other non-verbal communication | 0.0905 |
| Q21 Frequently uses made-up or unclear words that others cannot understand | 0.0874 |
| Q20 Has difficulty starting or continuing a back-and-forth conversation | 0.0779 |
| Q30 Strongly insists that routines, activities, or arrangements stay the same | 0.0734 |

### Conversational model

- Share of SHAP attribution on the app's own score features (totals, percentages, counts): **57.4%**.
  The rest comes from individual answers, domain patterns, red flags and age. This is the same "not just
  copying the formula" question as the beyond-app-score AUROC, seen from the inside.
- LIME vs. SHAP agreement over 73 sessions: mean rank correlation 0.683, and LIME's top component is in SHAP's top three 97.3% of the time.

| Input group | Mean absolute SHAP (log-odds) |
|---|---|
| app total score | 1.2152 |
| social communication | 0.5502 |
| restricted repetitive | 0.4295 |
| language communication | 0.2704 |
| sensory | 0.203 |
| domains with information | 0.1954 |
| adaptive functioning | 0.1741 |
| emotional regulation | 0.1586 |
| affected domains | 0.0791 |
| flag self harm or safety risk | 0.0409 |

## External validation on real children (Polish Q-CHAT)

Dataset: Q-CHAT scores of Polish toddlers with autism spectrum disorders and typically developing controls. Mendeley Data, v2, doi:10.17632/tmpkt2mfkg.2 (CC BY 4.0). 252 toddlers aged 18-24 months (135 autistic, 117 typically
developing), diagnosis independent of the questionnaire. Q-CHAT items were mapped onto 17 ISAA items;
the rest stayed unasked. Run with `python -m vaakya_ml.external_qchat`.

| Score | AUROC | 95% CI |
|---|---|---|
| Questionnaire model | 0.8146 | 0.76-0.8641 |
| App percent score (same mapped items) | 0.8351 | 0.7838-0.8818 |
| Q-CHAT's own total (reference) | 0.852 | |

Beyond-app-score AUROC: 0.5237 (422 comparable pairs).

**Reading:** on real children the model separates autism from typical development about as well as the
app's simple percent score, and does not add measurable signal beyond it. The advantage seen on simulated
data did not transfer here. Caveats: a different instrument mapped by hand, toddlers only, and no ADHD,
intellectual-disability or anxiety comparison groups, which is where the simulated advantage came from.
This dataset cannot confirm or rule out that advantage. Only clinician-labeled Vaakya sessions can.

## Known limitations

- The simulator encodes our assumptions about how autism and look-alike conditions show up in caregiver
  answers. The model can only be as right as those assumptions, which the misspecification tests probe but
  cannot remove.
- The conversational model learns from a simulated stand-in for the extraction step, not from real
  extraction errors. In production its inputs are themselves model outputs.
- Sex is deliberately not a model input. Simulated autistic girls present with fewer observable signs, so
  check the female subgroup row before relying on any threshold.
- Using clinician-labeled pilot data for training is a separate data use that needs governance approval
  (see `docs/data-export.md`).
