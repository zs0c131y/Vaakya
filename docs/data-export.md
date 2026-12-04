# Clinician-labeled data export

This document covers the `GET /api/sysa/classifier-export` endpoint, which turns clinician review
labels into a training-ready dataset. It exists to let labeled data accumulate now, ahead of any
decision to train a model — see `lib/classifier-export.ts` and `lib/screening.ts` for the
underlying types.

## Why this exists

Two independent things get captured for every reviewed session:

- **Features** — either the caregiver's ISAA questionnaire answers and the deterministic outcome
  computed from them (`lib/isaa.ts`), or, for free-text conversations, the LLM's structured
  extraction and deterministic score for the most recent message (`lib/screening.ts`).
- **Labels** — a clinician's confirmed judgment on the case (`confirmed_asd`, `referral_needed`,
  `severity_level`, `validated_instrument`, free-text `notes`), saved through
  `PATCH /api/dashboard/transcripts/[id]/labels` and stored as `clinicianLabels` on the
  `chat_transcripts` document.

Nothing previously joined these two into a `{features, label}` pair. `lib/screening.ts` already
defined a `ClassifierTrainingRecord` type with `target_placeholders` for this exact purpose, but
those placeholders were always `null` — no code path ever filled them from `clinicianLabels`. This
export closes that gap.

## What the endpoint does

`GET /api/sysa/classifier-export` (sysa admin session required):

1. Queries `chat_transcripts` for every non-deleted document that has a `clinicianLabels` field.
2. Runs each through `buildClassifierExportRecord` (`lib/classifier-export.ts`), which:
   - Returns `null` for a case with no label, or a `clinicianLabels` object that was never actually
     submitted (no `labeledAt`) — labels can exist as a stub before a clinician saves them.
   - For an ISAA questionnaire session, pulls `answers` and `outcome` from the document's
     `researchView.isaa`. Returns `null` if either is missing (an incomplete or corrupted record).
   - For a conversational session, pulls every message with non-empty content from
     `researchView.messages`, plus the `screening` result on the most recent message that has one
     (not necessarily the last message overall — a trailing caregiver reply may not have been
     re-scored yet). Returns `null` if there are no usable messages.
3. Serializes the surviving records as newline-delimited JSON (`toJsonl`) and returns them with
   `Content-Type: application/x-ndjson` and a `Content-Disposition: attachment` filename of
   `vaakya-training-export-<date>.jsonl`.

The sysa admin console's "Caregiver records" view shows a **Labeled** badge on each labeled session
and an **Export training data (N)** button with a live count of labeled sessions, so an admin can
see there's something to export before downloading.

## Record schema (`vaakya.training_record.v1`)

```jsonc
{
  "schema_version": "vaakya.training_record.v1",
  "case_id": "string",                     // chat_transcripts._id
  "session_type": "chat" | "isaa_questionnaire",
  "created_at": "ISO-8601 string | null",
  "labeled_at": "ISO-8601 string | null",
  "label": {
    "confirmed_asd": "yes" | "no" | "uncertain" | null,
    "referral_needed": "yes" | "no" | "uncertain" | null,
    "severity_level": "none" | "mild" | "moderate" | "severe" | null,
    "validated_instrument": "string",       // free text, may be empty
    "notes": "string"                       // free text, may be empty
  },
  "features":
    // sessionType === "isaa_questionnaire"
    { "kind": "isaa_questionnaire", "answers": { "1": 4, "2": 3, "...": "..." }, "outcome": { /* IsaaOutcome */ },
      "intake": { "ageYears": 4 } }        // present only when the caregiver gave the child's age
    // sessionType === "chat" (default when unset)
    | { "kind": "conversational", "messages": [{ "role": "user" | "ai", "content": "string" }], "latest_screening": { /* ScreeningAnalysis */ } | null }
}
```

`answers`/`outcome`/`messages`/`latest_screening` all come from the same `researchView` field stored
on every transcript (see [Privacy, security, and retention](privacy-security.md)), so this export is
de-identified: caregiver name, email, and phone are stripped from the ISAA intake, and
email/phone/URL/handle/name patterns are scrubbed from conversational message content and screening
evidence quotes before they ever reach `researchView`.

Only the child's age is exported from the intake. It is already kept in the de-identified research view
and is an input to the questionnaire classifier.

## Training a classifier on the export

The proof-of-concept pipeline in [`ml/`](../ml/README.md) reads this file directly:
`python -m vaakya_ml.train --real <export.jsonl>` validates the models on labeled sessions, and
`--train-on-real` also adds them to training. The governance requirement below still applies.

## Access control

The endpoint checks `isSysaAuthenticated()` and returns `401` for any other caller — it is not
reachable by clinician or admin (workspace) accounts, only the separate system-admin session. This is
a bulk, cross-account export of every labeled case in the system, which is a materially different
exposure than a single clinician reviewing their own queue, so it is scoped more narrowly than
ordinary reviewer access.

## Known limitations

- **No persistence of the export itself.** Every call recomputes the dataset from current
  `chat_transcripts` state; nothing is written to disk or to `CLASSIFIER_STORAGE_DIR` (that
  environment variable is legacy and currently unused by any code path).
- **Single-rater labels.** Each case carries one clinician's judgment; there is no inter-rater
  agreement tracking, so label noise is not currently measurable.
- **Conversational features are themselves LLM output**, not an independent signal — a model
  trained on `latest_screening → label` is calibrating against the extraction LLM's own read of the
  transcript, not learning something the LLM couldn't already tell you directly.
- **Volume is a pilot-stage constraint.** This is a small, clinician-supervised pilot by design (see
  [`todo.md`](../todo.md)); the export will only ever contain as many rows as clinicians have
  actively labeled.
- **Using this data to train a model is a different data use than storing it for human review**, and
  is not currently covered by the pilot's clinical-validation and governance approvals. Get that
  sign-off before treating this export as ready for training, not just accumulation.
