# Development and verification

## Prerequisites

Use Node.js 22 and npm. Copy `web/.env.example` to an ignored local environment file and supply the credentials required for the features being exercised. Do not commit credentials, transcripts, or generated research records.

## Commands

Run these commands from `web/`:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Clean local development start |
| `npm run dev:fast` | Restart without clearing development output |
| `npm run typecheck` | TypeScript validation |
| `npm run lint` | ESLint validation with no warnings |
| `npm test` | Vitest unit tests |
| `npm run build` | Production build |

CI runs clean install, typecheck, lint, tests, and production build on pull requests and the main branch.

## Test expectations

Add unit tests for pure utilities and route-adjacent logic. Exercise consent, authentication, role access, transcript lifecycle, error responses, and security controls when modifying those areas. A release requires a clean dependency audit and a successful production Docker build in addition to CI.
