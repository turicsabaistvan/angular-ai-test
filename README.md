# Gránit presszó

A full-screen interactive 3D diorama of the Gránit presszó, built with Angular
standalone components, signals, strict TypeScript, Three.js, and hand-written
CSS. The page contains only the pub game and its compact on-canvas controls —
there is no separate navigation bar or footer.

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

The page is an interactive Three.js diorama of the Gránit presszó
(`src/app/components/pub-scene`). Every element is built in code from Three.js
geometry and procedural `HTMLCanvasElement` textures — no photos or external
image files are loaded:

- Wooden wainscoted walls, floor, bar counter and back-bar shelves.
- Two round high tables with stools on the right, four loose bar stools on the
  left, and a TV mounted at a 45° angle across the top-right corner, opposite
  the counter, with an animated cartoon screen.
- The five characters — Csaba, Kata, Dénes, Robi and Jani — are procedural
  cartoon figures with thick black outlines.
- Drunkenness rises only when Csaba orders a drink from Kata at the bar; there
  is no manual slider. At the maximum level Csaba collapses, the camera drops
  and rolls, and a "Kijózanodás / Újrakezdés" button resets the state.
- The scene is lazy-loaded, so Three.js does not affect the initial bundle.
- Drag the scene to orbit the camera, walk up to a character to start their
  conversation, or open the opt-in `Szereplők` drawer for a compact name list.
- The 3D stage fills the viewport; the title, camera controls, the collapsible
  character drawer, HUD, joystick, dialogues and collapse notice are compact
  overlays. On phones the HUD and title stack in a single column and the
  camera controls move to the bottom-right with a consistent gap.

## Structure

- `src/app/core` — Gránit presszó character/layout data, game state, and scene
  state.
- `src/app/components/pub-scene` — the standalone Three.js scene component,
  scene builder, and procedural canvas art.
- `src/app/components/hud` — compact drinks/drunkenness HUD.
- `src/app/components/dialogue-box` — branching conversations with the regulars.
- `tests/unit` — Vitest tests for game and pub scene data/state.
- `tests/e2e` — Playwright tests for the 3D scene and gameplay flows.
