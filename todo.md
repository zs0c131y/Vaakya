# Security TODO

## Deferred Critical Items

3. Dashboard access scoping
   - Current reviewer dashboard queries can list and open transcripts globally for authenticated reviewer users.
   - Revisit when the product model moves beyond the current chatbot-style flow.
   - Decide the intended authorization boundary before implementing: shared clinical queue, assigned reviewer, organization/team scope, or admin-only global access.
   - Enforce the decision in MongoDB queries and mutation routes, not only in UI rendering.

Context: these are deferred because the app is currently operating as a chatbot-style experience, and users are not expected to submit personal information at this stage.
