# Angular Frontend & Data Layer Conventions
- Use standalone components (`standalone: true`) by default and keep UI components focused on presentation.
- Place HTTP/API services, state/signal stores, and data/DB access helpers in dedicated services under `src/app/` (or `src/lib/`), using parameterized queries/validated payloads and proper error handling.
- Handle HTTP/API failures explicitly with clear error states and proper status codes (`400`, `401`, `404`, `500`) across service and backend boundaries.
- Include `data-testid` attributes on key interactive elements so Playwright tests stay stable.
