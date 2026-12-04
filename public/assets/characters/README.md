# Gránit presszó characters

The pub scene does **not** load any image files. Every character — Csaba, Kata,
Dénes, Robi and Jani — is drawn in code with the HTML5 `<canvas>` API and
turned into a `THREE.CanvasTexture` billboard by
`src/app/components/pub-scene/pub-scene.art.ts`.

This folder is intentionally empty; there are no PNG sprites to drop in. The
thick black outlines, flat colours and simple cartoon shapes that match the
Family Guy-inspired look are all generated procedurally.
