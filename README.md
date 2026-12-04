# Vaakya

Vaakya is a clinician-supervised pilot application that helps caregivers record developmental observations and helps authorised clinicians organise those observations for review. It is not a diagnostic service, an emergency service, or a validated clinical decision system.

The shipped application is a Next.js web service. It offers a consent-led caregiver conversation, optional voice transcription, structured observation extraction, a deterministic review-support score, a shared clinician review queue, clinician labels, audit events, and time-limited sharing.

## Documentation

- [Architecture and data flow](docs/architecture.md)
- [Local setup and verification](docs/development.md)
- [Clinical-pilot operating guide](docs/clinical-pilot.md)
- [Privacy, security, and retention](docs/privacy-security.md)
- [Fly.io deployment and release checklist](docs/operations.md)
- [Clinician-labeled data export](docs/data-export.md)
- [Classifier proof of concept](ml/README.md)

## Quick start

Install dependencies and configure the required environment variables from `web/.env.example`, then run:

```powershell
cd web
npm ci
npm run dev
```

Before submitting a change, run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` from `web/`.

## Current boundaries

The application uses a hosted language model and hosted speech transcription; it does not include the Python/FastAPI or fine-tuned Whisper stack described in older project materials. A proof-of-concept classifier with SHAP and LIME explanations lives in `ml/` and `web/lib/classifier/`; it is trained on simulated data and is not wired into the product. Structured outputs are aids for clinician review and must not be treated as a diagnosis, clinical severity assessment, or independently validated screening result.

The repository is suitable for a clinician-supervised pilot only. An unrestricted public release requires completed clinical validation and protocol approvals, privacy/legal review, tested backup and disaster recovery procedures, a distributed rate-limit provider, and external error monitoring.
