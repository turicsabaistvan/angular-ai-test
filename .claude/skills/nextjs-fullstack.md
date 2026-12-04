# Next.js Full-Stack & Database Conventions
- Use Server Components by default; add `"use client"` only when browser interactivity or React hooks are strictly required.
- Place database logic in `src/lib/db/` using parameterized queries to prevent SQL injection.
- Return structured JSON errors with proper HTTP status codes (`400`, `401`, `404`, `500`) from API routes.
- Include `data-testid` attributes on key interactive elements so Playwright tests stay stable.
