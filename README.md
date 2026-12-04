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

## Gránit presszó 3D scene

The page includes an interactive Three.js diorama of the Gránit presszó
(`src/app/components/pub-scene`): wooden wainscoting, a bar counter with Kata
behind it, two round high tables with bar stools on the right, and the five
characters — Csaba, Kata, Dénes, Robi and Jani.

- The scene is lazy-loaded, so Three.js does not affect the initial bundle.
- Character sprites are generated procedurally with `HTMLCanvasElement` and
  `THREE.CanvasTexture` when no PNG exists in `public/assets/characters/`.
  Drop in `csaba.png`, `kata.png`, `denes.png`, `robi.png` or `jani.png` to
  replace a placeholder.
- Drag the scene to orbit the camera, use the roster or click a character for
  details, and toggle the automatic camera rotation.

## Structure

- `src/app/core` — salon data plus booking models, helpers, and signal state;
  Gránit presszó character/layout data and scene state.
- `src/app/components/pub-scene` — the standalone Three.js scene component,
  scene builder, and procedural canvas art.
- `src/app/sections` — standalone hero, services, hours/contact, and booking components.
- `src/app/layout` — header and footer components.
- `public/assets/characters` — optional PNG character sprites.
- `tests/unit` — Vitest tests for booking helpers, pub scene data, and signal state.
- `tests/e2e` — Playwright tests for the rendered landing page, booking flow, and 3D scene.
