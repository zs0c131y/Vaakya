# Architecture and data flow

## Application

The `web/` application is a Next.js service with server-rendered review pages and route handlers for authentication, caregiver conversations, transcript persistence, sharing, questionnaire scoring, and administration. MongoDB stores accounts, hashed sessions, reset tokens, consent records, transcripts, share records, deletion records, and case-audit events.

Caregiver conversations remain in the browser until consent is accepted. After consent, the client synchronises transcript snapshots. A caregiver may request a time-limited share link; share tokens are stored only as hashes. Deletion records prevent a deleted local conversation from being recreated by an older client snapshot.

## Screening-support flow

1. The caregiver enters text or records audio. Audio is transcribed by the configured hosted transcription provider.
2. The conversation route sends the bounded conversation context to the configured hosted language model and streams the reply back to the browser.
3. The analysis route extracts structured observations from the exchange, merges them with prior observations, and applies deterministic scoring.
4. The transcript stores the conversation, structured extraction, score, and a clinician-label placeholder. It also creates a de-identified research view.
5. Authenticated clinicians and administrators use the shared workspace queue. Researchers receive only de-identified transcript content. Labels and exports create audit events.

The adaptive questionnaire uses deterministic percentage bands to produce a non-diagnostic concern level: Low, Moderate, High, or Urgent. Urgent is reserved for reported speech loss, self-injury, or another safety concern. Incomplete questionnaires have no level. The server validates answers and recomputes the outcome before persistence; clients cannot supply an authoritative severity value. This level describes questionnaire concern and follow-up priority, not clinical autism severity.

Caregiver-facing titles, explanations, at-home support, professional follow-up, and repeat guidance are derived at render time from the stored level. Keeping presentation copy out of the persisted outcome allows clinical and content review without rewriting historical records. Exported reports derive the same guidance from the stored result.

## Roles and access

- **Clinician:** shared review queue, record detail, labels, audit trail, and identified export.
- **Researcher:** shared review queue and de-identified records/export; cannot save clinical labels.
- **Administrator:** clinician capabilities plus workspace administration.
- **System administrator:** separate administration session for account and operational management, plus the labeled-data export described in [Clinician-labeled data export](data-export.md).

This is a deliberate shared-workspace model. It is not case assignment or organisation-level tenancy; do not use it where those boundaries are required.

Every account (workspace or system-admin) can view and end its own signed-in sessions, including device and best-effort location, from its own settings page. Account settings also include a self-selected avatar color, purely cosmetic and stored per account.

## Retention

Database TTL indexes remove sessions, reset tokens, expired share links, consents, deletion markers, and transcripts according to the configured retention periods. MongoDB TTL cleanup is asynchronous. Backup retention and disaster recovery are external operational responsibilities and are not enforced by the application.
