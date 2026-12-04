Diagnose and fix a failing CI pipeline:
1. Run `npm run lint`, `npx tsc --noEmit`, and `npm test` to reproduce the exact failure.
2. Identify the root cause in application code or test setup—do not delete or skip failing tests to make CI pass.
3. Apply a minimal, clean fix and re-run all checks to verify green status.
