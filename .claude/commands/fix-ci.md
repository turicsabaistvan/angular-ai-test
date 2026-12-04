Diagnose and fix a failing Angular CI pipeline:
1. Run `npm run lint`, `npx tsc --noEmit`, and `npm test` to reproduce the exact failure.
2. Identify the root cause in Angular components, services/state, build/static export config, or test setup—do not delete or skip failing tests to make CI pass.
3. Apply a minimal, clean fix and re-run all checks (`npm run lint`, `npx tsc --noEmit`, `npm test`, and Angular build if applicable) to verify green status.
