# Security TODO

## Deferred Critical Items

1. Dashboard access scoping
   - Current reviewer dashboard queries can list and open transcripts globally for authenticated reviewer users.
   - Revisit when the product model moves beyond the current chatbot-style flow.
   - Decide the intended authorization boundary before implementing: shared clinical queue, assigned reviewer, organization/team scope, or admin-only global access.
   - Enforce the decision in MongoDB queries and mutation routes, not only in UI rendering.

2. Rate limiting coverage and durability
   - The only rate limit today is an in-memory per-IP map on `/api/chat`. It resets on deploy, breaks under multi-instance deployment, never prunes stale IPs, and can false-positive behind carrier-grade NAT.
   - No limits exist on `/api/auth/login`, `/api/auth/forgot`, `/api/auth/reset-password`, `/api/auth/sysa/login`, `/api/chat/transcribe`, `/api/screening/analyze`, `/api/chat/followups`, or `/api/chat/title`.
   - Move to a distributed store (e.g. Redis/Upstash) or edge-level limiting, and add credential-attack backoff on all auth endpoints. The transcribe endpoint is an unauthenticated Groq Whisper proxy and needs the strictest limit.

3. Observability
   - Logging is `console.error` JSON only. No error tracking (e.g. Sentry), no metrics, no alerting.
   - Add a `/api/health` endpoint and configure Fly/Railway health checks against it.
   - Add CSP `report-uri`/`report-to` so policy violations are visible.

Context: items 1–2 are deferred because the app is currently operating as a chatbot-style experience, and users are not expected to submit personal information at this stage.

## Hardening Backlog

4. HSTS — middleware sets `upgrade-insecure-requests` via CSP but never sends a `Strict-Transport-Security` header.
5. Docker image runs as root and defines no `HEALTHCHECK`; `fly.toml` has `min_machines_running = 0`, so cold starts (Next.js boot + Mongo SRV resolution + index setup) hit the first request after idle.
6. Dependency vulnerabilities — `npm audit` reports 2 moderate + 1 high; review and remediate.
7. Sysa bootstrap credentials — env-based fallback compares passwords with `===`; prefer the managed-account path and consider removing the env fallback once a managed account exists.
8. README vs implementation — the README describes a Python/FastAPI/PyTorch classifier with SHAP/LIME and fine-tuned Whisper; the shipped system is Groq-hosted LLM + Whisper with rule-based scoring. Align the docs (or build the model) before external review.
9. Regulatory/compliance — DPDP Act 2023 duties for children's data, documented data-retention enforcement (365-day transcript TTL exists; backups/DR for Mongo do not), and clinical validation before any severity claims are surfaced to users.

## UX Polish Backlog

10. After a successful label save in `TranscriptLabelForm`, the review-status card stays stale until manual reload (needs `router.refresh()`).
11. Recording indicator live-region announces the timer every second to screen readers; mark the timer `aria-hidden`.
12. No retry affordance for a failed voice transcription; no client-side recording size/length guard before the server's 12 MB limit.
13. Brand links in `Navbar`/`Footer` use `href="#"`; the "Read the consent notice" CTA does not reliably show the notice; follow-up preference copy mentions "browser settings" but the control lives in the app's data-and-privacy dialog.
14. Terminology/copy drift — "Log out" vs "Sign out", "Get report" vs "Download report", "…" vs "...", "super-admin" jargon in sysa toasts, raw lowercase role strings in the audit trail.
15. Orphaned/dead code removed recently (`Impact.tsx`, `next-rate-limit`); keep an eye on `LogoutButton`'s unused default export and the unused `bottomRef` in the explore page.
