# Gránit presszó character sprites

Drop optional PNG portraits here, named exactly after the character id:

| File | Character |
| --- | --- |
| `csaba.png` | Csaba |
| `kata.png` | Kata |
| `denes.png` | Dénes |
| `robi.png` | Robi |
| `jani.png` | Jani |

Each PNG should be a transparent, full-body cartoon sprite with a thick black
outline. When a file is missing, the 3D scene generates a matching placeholder
with the HTML5 `<canvas>` API (`THREE.CanvasTexture`), so the scene works out of
the box.
