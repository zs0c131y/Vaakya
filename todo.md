# Security TODO

## Deferred Critical Items

3. Dashboard access scoping
   - Current reviewer dashboard queries can list and open transcripts globally for authenticated reviewer users.
   - Revisit when the product model moves beyond the current chatbot-style flow.
   - Decide the intended authorization boundary before implementing: shared clinical queue, assigned reviewer, organization/team scope, or admin-only global access.
   - Enforce the decision in MongoDB queries and mutation routes, not only in UI rendering.

4. Researcher de-identification boundary
   - Current researcher views mask transcript text during rendering, but the server-side page still fetches raw transcript records first.
   - Revisit when users are expected to submit personal, clinical, or identifying information.
   - Prefer a data-boundary fix: store or generate a de-identified projection and ensure researcher paths never receive raw transcript content.

Context: these are deferred because the app is currently operating as a chatbot-style experience, and users are not expected to submit personal information at this stage.
