# Biology diagrams round 3: skeleton, joint, gill, root hair

## Why these
From the Biology papers:
- **Vertebrae:** 13 papers. "Identify X, Y and Z" (centrum, neural spine, transverse process, neural canal), and "Which region is this vertebra from? Give a reason."
- **Fish gill:** 5 papers. "State the functions of X and Y" (gill filaments, gill rakers).
- **Root hair:** 10 papers.
- **Synovial joint:** 3 papers.

The old drawings were blobs. The vertebra types looked almost the same, the joint's ligaments floated loose, and there was no gill at all.

## What changed
| File | Change |
|---|---|
| `client/.../render/scenes/skeleton.ts` (new) | `vertebra`, `synovialJoint` and `fishGill`. |
| `client/.../render/scenes/human2.ts` | The old vertebra and synovial joint are removed (now in skeleton.ts). |
| `client/.../render/scenes/cells.ts` | Root hair cell redrawn: a thin layer of cytoplasm, the nucleus near the base, and a large vacuole running up into the hair. |
| `client/.../render/scene.ts` | Wires in skeleton.ts. `fish-gill` is added to the list of scenes that can be mirrored. |
| `sceneCatalog.ts` (both copies, identical) | Vertebra gets a `column` variant and the parts `disc` and `spinal-cord`. New `fish-gill` scene. |
| `ai-server/.../generation/figures.ts` | Tells the AI how the papers ask vertebra and gill questions. When a question asks for the region, parts are labelled with letters only. |

## The drawings
- **Cervical:** small flat centrum, short forked (bifid) spine, and a vertebrarterial canal in each transverse process (the usual reason given in the key).
- **Thoracic:** long neural spine, with facets for the ribs at the tips of the transverse processes.
- **Lumbar:** large centrum, long transverse processes, broad blunt spine.
- **Column:** a section through three vertebrae, with the centra, intervertebral discs, spinal cord in the neural canal, and neural arches with their spines.
- **Synovial joint:** a rounded bone end on a hollow one, both capped with cartilage of even thickness. Synovial fluid fills the cavity, which is lined by the synovial membrane inside a thick capsule. Ligaments run from bone to bone outside the capsule.
- **Fish gill:** the gill arch with its two blood vessels, feathery filaments with lamellae on the outer side, and stubby rakers on the inner side.

## Checks
- All 23 test files (208 tests) pass. Client and server TypeScript are clean. The two catalogs match.
- Each drawing was rendered with every part labelled and checked by eye (`biology diagrams round 3.png`).

## To push
Run `push-biology-diagrams-3.bat` after the earlier push files, then restart the AI server.
