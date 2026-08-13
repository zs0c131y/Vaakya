# Release Readiness

## Completed in the clinical-pilot baseline

- Shared reviewer workspace access is the approved authorization model. Active clinicians, researchers, and administrators access the common queue; researcher views are de-identified; clinical labels remain restricted to clinicians and administrators.
- In-process pilot rate limits protect chat, transcription, screening analysis, follow-up generation, title generation, sign-in, and password-reset routes. The limiter is bounded and covered by unit tests.
- Health checks, Fly configuration, HSTS, CSP reporting, unprivileged Docker runtime, image health checks, production dependency updates, and accurate project documentation are in place.
- Review refresh, recording accessibility, recording-size validation, and home navigation defects are resolved.

## Public-launch gates

1. **Distributed rate limiting and monitored telemetry**
   - The current limiter is intentionally limited to the clinician-supervised pilot and does not coordinate across instances.
   - Configure a durable rate-limit provider and an external log/error-monitoring service with ownership and alerting before public access or horizontal scaling.

2. **Clinical validation and governance**
   - Complete the approved pilot protocol, clinician training, escalation procedures, and clinical validation before presenting any output as more than clinician review support.
   - Obtain appropriate ethics, privacy, legal, and child-data reviews for the intended jurisdiction and operating model.

3. **Data lifecycle operations**
   - Verify backup, restore, export, retention, and deletion procedures across database backups, provider logs, and disaster-recovery systems. Application TTL indexes do not manage those systems.

4. **Credential lifecycle**
   - Migrate system-administrator access fully to managed accounts and remove environment-based bootstrap credentials once a managed account is established.

## Future product decisions

- Revisit reviewer access if the pilot requires case assignment, organisation tenancy, or restricted clinical teams; the present shared-workspace model must not be reused for those workflows without server-side access controls.
