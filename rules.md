# Rules

1. **Review this file before making any changes** and follow all requirements defined here.

2. **Use production-ready, user-facing copy throughout the application.**
   - Write in the voice of the product for end users, clinicians, researchers, or administrators.
   - Keep all visible text clear, professional, and appropriate for the intended audience.
   - Use clear action labels such as **"Sign in," "Continue," "Create account," "Reset password,"** and **"Manage users."**

3. **Do not expose implementation details in the product interface.**
   User-facing content must not include:
   - Internal route or endpoint names
   - Database names
   - Framework or library names
   - Environment variable names
   - Local development hosts or loopback addresses
   - Deployment, hosting, or infrastructure details

4. **Keep technical information outside the user interface.**
   Place setup instructions, architecture details, environment configuration, and deployment notes in:
   - Documentation
   - Code comments
   - Developer-facing configuration files
   - Final implementation notes

5. **Write production-level code.**
   - Avoid placeholder implementations.
   - Do not use native browser dialogs for important product workflows.
   - Avoid brittle UI behavior, hard-coded shortcuts, and temporary fixes.
   - Implement proper validation, error handling, loading states, and empty states.
   - Ensure all work is suitable for serious code review and production use.

6. **Do not include local development URLs in user-facing content, documentation links, or final responses.**

7. **Keep browser autofill styling invisible.**
   - Autofilled fields must retain the application’s intended background, text color, borders, and focus treatment.
   - Do not allow browser-supplied autofill lines, highlights, or other visual indicators to appear in the interface.
