# Datasets reviewed for classifier training

Survey carried out in December 2026 across open repositories (Kaggle, Hugging Face, Mendeley Data,
Zenodo, Figshare, Dryad, OSF, Harvard Dataverse, OpenML, UCI), Indian sources (AIKosh, data.gov.in,
ICMR, NIMHANS, National Trust) and gated research archives. Entries marked *unverified* could not be
confirmed directly because the source page was unreachable.

## The test every dataset must pass

The label has to be an **independent clinical diagnosis**, not a value computed from the same
questionnaire. If the label is "total score above a cut-off", a model trained on the items just
relearns the sum and its accuracy looks near perfect while meaning nothing.

## Open and usable

| Dataset | What it holds | Label | Use |
|---|---|---|---|
| [Polish Q-CHAT](https://data.mendeley.com/datasets/tmpkt2mfkg) (doi:10.17632/tmpkt2mfkg.2, CC BY 4.0) | 252 toddlers, 18-24 months, all 25 Q-CHAT items (0-4) | Community diagnosis, independent of the items | **External validation** (`python -m vaakya_ml.external_qchat`). Too small, and a different instrument, to train on. |
| [IASQ validation, Chakraborty et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8062015/), PLoS ONE S1 File | About 145 Indian caregivers, 10-item IASQ, Hindi and English | ICD-10 clinician diagnosis | Worth inspecting; contents *unverified*. ISAA appears only as a criterion measure, so do not build labels from it. |

## Rejected: label computed from the items

- UCI "Autistic Spectrum Disorder Screening Data" (adult, child, adolescent; AQ-10), and its OpenML,
  Kaggle and Hugging Face mirrors: class = score > 6.
- Kaggle Q-CHAT-10 toddlers (ASDTests, New Zealand) and Saudi Q-CHAT-10: class = score threshold.
- Kaggle "Autism Prediction" competition: derived from the UCI adult data (*unverified*).
- Mendeley "Unified Autism Screening Dataset" (kyxh45xb56): a merge of the sets above.
- Mendeley "Autism Screening Behavioral Corpus" (ck6v9fxf2h): synthetic, and its label is a screening result.
- Mendeley "Dataset for Autism Diagnosis Based on DSM-5" (749k3cwbnm): self-reported, unverified diagnosis.

## Gated, worth applying for (real training data)

| Source | Why | Access |
|---|---|---|
| [Healthy Brain Network](https://fcon_1000.projects.nitrc.org/indi/cmi_healthy_brain_network/Phenotypic.html) (Child Mind Institute) | Item-level SCQ, SRS-2, ASSQ, RBS, CBCL and SDQ with clinician-consensus DSM-5 diagnoses, and ADHD and anxiety comparison groups: the closest match to ISAA's domains | Data-use agreement, about 3 weeks, no IRB needed for transfer |
| SFARI Base: Simons Simplex Collection | SCQ, SRS, CBCL and RBS-R items with ADI-R/ADOS diagnosis. Do not use ADI-R items as features; the diagnosis is partly derived from them | Application reviewed by SFARI; needs an institutional affiliation |
| SFARI Base: SPARK | Very large caregiver-report sample (SCQ, RBS-R, CBCL); diagnosis is parent-reported | Application |
| NIMH Data Archive (includes AGRE) | Item-level SRS, SCQ, ADI-R and M-CHAT with clinical diagnoses. AGRE status is ADI-R-derived, so its ADI-R items leak | Data Use Certification signed by an institutional official |
| ISAA machine-learning study (Multimedia Tools and Applications 2024, doi:10.1007/s11042-024-18519-y) | The only known item-level ISAA data | Restricted Figshare; ask the authors. Check whether the labels are ISAA severity bands (leakage) |
| AIIMS-modified INDT-ASD (Gulati et al.) | Indian diagnostic-tool data with expert DSM diagnosis | Not public; ask the authors |

## Conversational model

No public dataset pairs caregiver free text with a clinical diagnosis. TalkBank ASDBank (free registration)
holds child and parent-child interaction transcripts with diagnostic groups, which is only an indirect fit.
The realistic route is Vaakya's own clinician-labeled conversational sessions.

## Recommendation

1. Keep the Polish Q-CHAT check in every release as a real-data sanity check.
2. Apply to Healthy Brain Network now; it has the clinical comparison groups the model most needs.
3. Treat clinician-labeled Vaakya sessions (`--real`) as the only evidence that counts for this product,
   once governance approves that data use.
