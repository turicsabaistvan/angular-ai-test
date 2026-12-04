# Fade & Fortune

A responsive landing page for a barbershop and hair salon, built with Angular
standalone components, signals, strict TypeScript, and hand-written CSS.

## Commands

| Command | Description |
| --- | --- |
| `npm start` | Run the development server |
| `npm run build` | Build the static site into `./out` (`./out/index.html`) |
| `npm run lint` | Run ESLint over TypeScript and Angular templates |
| `npx tsc --noEmit` | Type-check the application and tests |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Build and run the Playwright end-to-end suite |
| `npm run serve:static` | Serve the built `./out` directory on port 4173 |

## Structure

- `src/app/core` — salon data plus booking models, helpers, and signal state.
- `src/app/sections` — standalone hero, services, hours/contact, and booking components.
- `src/app/layout` — header and footer components.
- `tests/unit` — Vitest tests for booking helpers and signal state.
- `tests/e2e` — Playwright tests for the rendered landing page and booking flow.
