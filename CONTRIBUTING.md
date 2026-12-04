# Contributing Guidelines — CEE Prep Nepal

## Code Conventions
- **TypeScript Strict Mode**: Keep `strict: true`, avoid `any`, and type Supabase RPC responses explicitly.
- **Separation of Concerns**:
  - Place API calls in `src/services/`.
  - Place pure business logic (scoring, CSV validation, date/currency formatters) in `src/lib/`.
  - Keep UI components declarative inside `src/components/` and `src/pages/`.
- **Database Integrity**: All schema, RLS, and RPC changes must be authored as numbered migrations under `supabase/migrations/`. Never bypass RLS or move score/entitlement decisions to client state.
- **Content Quality**: Never upload copyrighted exam papers or unreviewed AI-generated MCQs directly to `published`.

## Branch & PR Workflow
1. Create feature branches from `main` (`feat/...`, `fix/...`, `docs/...`).
2. Before pushing, verify all checks pass locally:
   ```bash
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```
3. Run Playwright E2E checks (`npm run test:e2e`) for navigation, responsive layout, and exam flows.
