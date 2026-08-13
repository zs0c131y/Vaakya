# Privacy, security, and retention

## Data handling

Caregiver content can include sensitive personal and health-related information. Collect only information necessary for the pilot, obtain consent before persistence and structured analysis, and limit account access to authorised pilot personnel. Researcher accounts receive a de-identified representation of transcripts.

Authentication sessions and reset/share tokens are stored as hashes. Cookies are HTTP-only, secure in production, and same-site. Security headers include a per-request content-security policy, frame protection, referrer policy, permissions policy, and HSTS in production.

Every session record also stores the signed-in device's user agent and a best-effort IP-derived city/region/country (via a third-party geolocation lookup, skipped entirely for private/loopback addresses). This powers the "signed-in sessions" list every account can see and end from its own settings page — an account only ever sees its own sessions, and a session cannot be ended through that list except by the account it belongs to.

Clinicians can attach a confirmed_asd/referral_needed/severity_level label to a case they reviewed. A separate system-admin-only export (`GET /api/sysa/classifier-export`, documented in [Clinician-labeled data export](data-export.md)) joins those labels with each case's already de-identified questionnaire or conversation features into a downloadable dataset, intended to accumulate labeled data ahead of any future decision to train a classifier. It is not reachable by clinician, researcher, or admin (workspace) accounts.

Content-security-policy violations are accepted by a same-origin report endpoint and written to structured server logs. This is a collection seam only; operators must connect logs to monitored storage and alerting before unrestricted public use.

## Retention and deletion

The application uses database TTL indexes for operational retention. TTL cleanup is eventual, not immediate. Operators must define and document the authoritative retention period for production backups, exports, provider logs, and disaster-recovery replicas. A deletion request must be verified against all of those systems.

## Incident response

Restrict production credentials, rotate them after suspected exposure, revoke affected sessions, preserve necessary audit records, investigate access scope, and follow the pilot's approved notification and escalation process. External error monitoring and a distributed rate-limit provider are still required before an unrestricted public launch.

## Compliance status

This repository does not establish legal or regulatory compliance. Privacy, child-data, data-processing, and clinical-research obligations must be reviewed by qualified legal, privacy, and ethics professionals for the jurisdiction and pilot protocol.
