# Privacy, security, and retention

## Data handling

Caregiver content can include sensitive personal and health-related information. Collect only information necessary for the pilot, obtain consent before persistence and structured analysis, and limit account access to authorised pilot personnel. Researcher accounts receive a de-identified representation of transcripts.

Authentication sessions and reset/share tokens are stored as hashes. Cookies are HTTP-only, secure in production, and same-site. Security headers include a per-request content-security policy, frame protection, referrer policy, permissions policy, and HSTS in production.

Content-security-policy violations are accepted by a same-origin report endpoint and written to structured server logs. This is a collection seam only; operators must connect logs to monitored storage and alerting before unrestricted public use.

## Retention and deletion

The application uses database TTL indexes for operational retention. TTL cleanup is eventual, not immediate. Operators must define and document the authoritative retention period for production backups, exports, provider logs, and disaster-recovery replicas. A deletion request must be verified against all of those systems.

## Incident response

Restrict production credentials, rotate them after suspected exposure, revoke affected sessions, preserve necessary audit records, investigate access scope, and follow the pilot's approved notification and escalation process. External error monitoring and a distributed rate-limit provider are still required before an unrestricted public launch.

## Compliance status

This repository does not establish legal or regulatory compliance. Privacy, child-data, data-processing, and clinical-research obligations must be reviewed by qualified legal, privacy, and ethics professionals for the jurisdiction and pilot protocol.
