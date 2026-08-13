# Fly.io operations and release checklist

## Deployment

Fly.io is the canonical deployment target. The application builds from `web/Dockerfile`; the final image runs as an unprivileged user and exposes a health check. The Fly configuration keeps one machine available for the clinician-supervised pilot and checks the application health endpoint.

Set production secrets through the deployment platform, not tracked files. Supply the application origin, database connection, hosted model credentials, and mail credentials required by the enabled features. Confirm the public origin is correct before sending reset or share links.

## Release checklist

- Clean install and run typecheck, lint, unit tests, production build, and dependency audit.
- Build the production container and confirm the health endpoint succeeds after startup.
- Verify HSTS, CSP, no-store handling for sensitive routes, authentication, role access, consent, transcript deletion, and share revocation.
- Confirm database indexes, backup/restore procedure, retention procedure, secret rotation owner, and clinical escalation owner.
- Confirm that the deployment remains clinician-supervised and that public-launch gates are visibly tracked.

## Public-launch blockers

The in-process clinical-pilot rate limiter protects chat, transcription, structured analysis, follow-up generation, title generation, and credential/reset endpoints, but is not durable across multiple instances. Select and configure a distributed rate-limit provider before scaling or opening access publicly. Configure external error monitoring and alerting, complete clinical validation, and obtain the required privacy/legal and pilot-governance approvals.
