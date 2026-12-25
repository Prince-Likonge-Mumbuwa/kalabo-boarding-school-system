# Biology diagrams round 4: arm muscles, foetus, spinal cord

| Diagram | What changed |
|---|---|
| Arm muscles (`arm-muscles`) | Redrawn: elbow bent with the hand to the right. The biceps is in front of the humerus, with tendons up to the scapula and down to the radius just below the elbow. The triceps is behind, with tendons to the scapula and to the point of the ulna behind the elbow. The elbow is a hinge. |
| Foetus in the uterus (`foetus`) | Redrawn foetus: head down at the cervix, joined to a curled trunk. Smooth rounded limbs (thigh folded up, lower leg and foot, an arm by the face). The umbilical cord runs to the placenta, with its villi in the wall. |
| Spinal cord (`spinal-cord`, new) | Cross-section: the butterfly of grey matter round the central canal, white matter outside it, and on each side the dorsal root with its ganglion and the ventral root, joining into the spinal nerve. |

## Files
- `client/.../render/scenes/human2.ts`: arm and foetus.
- `client/.../render/scenes/skeleton.ts`: `spinalCord`.
- `client/.../render/scenes/biokit.ts`: new `limb()` helper, which draws a smooth outline with rounded ends (instead of `tube()`, whose ends are cut square).
- `client/.../render/scene.ts`: wires in `spinal-cord` and adds it to the mirror-safe list.
- `sceneCatalog.ts`, both copies (identical): the `spinal-cord` scene.
- `ai-server/.../generation/figures.ts`: tells the AI how these are asked.

## Checks
All 25 test files (224 tests) pass. Client and server TypeScript are clean. The two catalogs match. See `biology diagrams round 4.png`.

## To push
Run `push-biology-diagrams-4.bat`, or `push-all-changes.bat`. Then restart the AI server.
