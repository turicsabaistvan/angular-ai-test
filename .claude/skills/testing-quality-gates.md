# Testing & Quality Gate Standards
- Unit tests live in `tests/unit/*.test.ts` and test pure functions, validation, Angular services/pipes/state helpers, and data helpers.
- E2E tests live in `tests/e2e/*.spec.ts` and verify critical user flows in a real browser.
- Before finishing any task, verify all three gates pass:
  1. `npm run lint`
  2. `npx tsc --noEmit`
  3. `npm test`
