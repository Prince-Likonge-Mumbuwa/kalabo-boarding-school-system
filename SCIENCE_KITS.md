# Physics and Chemistry: no more fixed examples to copy (round 7)

## What was wrong
The Physics and Chemistry guidance shows the AI one example of each figure type, 23 in all. The AI tends to copy them, so many papers got the same circuit (6 V, 4 Ω, 6 Ω and a 3 Ω lamp), the same lens (f = 10 cm, object at 25 cm), CO₂ for dot-and-cross, and the same energy profile.

## How this fits with the figure bank
While this round waited to be written back, the project gained the figure bank (`generation/figureBank/`). It already gives Physics and Chemistry papers fresh, checker-solved figures on the paper's topics. So this round no longer adds kits of its own. It does one thing the figure bank doesn't: it **replaces the 23 fixed examples in the guidance** with fresh figures, so the examples change on every paper too.

## What the papers ask (45 papers read: 29 Physics, 16 Chemistry)
- **Physics, 669 questions:** circuits and electricity 123, heat 95, magnetism 86, waves 80, light 64, radioactivity 58, motion graphs 50, moments and machines 49, instruments 43, pressure 43, electronics 30.
- **Chemistry, 376 questions:** acids, salts and analysis 132, mole calculations 95, rates and energy 88, bonding 57, electrolysis 43, states 43, industrial 41, organic 39, apparatus 31, Periodic Table 25.

## Files
| File | Change |
|---|---|
| `ai-server/src/services/generation/scienceKits.ts` (new) | Builds the replacement examples from random numbers. Each is checked by `checkPhysics.ts` / `checkChemistry.ts`, and is always the same kind as the example it replaces (a block for the block, a vernier for the vernier, an ionic lattice for the ionic lattice). Circuit readings need at most 2 decimal places, and the lever's W is always a whole or half newton, the beam's weight included. |
| `ai-server/src/services/generation/variety.ts` | For a Physics, Chemistry or Science paper (worked out from the paper's subject), `freshFigures` adds these replacement examples. Your figure bank and topic filtering are unchanged. |
| `ai-server/src/services/generation/figures.ts` | The 23 Physics and Chemistry examples are added to `FIXED_EXAMPLES`, so they get swapped. |
| `ai-server/src/services/generation/scienceKits.spec.ts` (new) | Tests: every replacement passes its checker, numbers are workable, papers differ, examples are swapped only for the same kind, and the old examples are gone from the Physics, Chemistry and Science prompts. |

## Checks
Merged onto your current code (with the figure bank). All 26 test files (255 tests) pass, including the figure bank's own tests. Client and server TypeScript are clean.

## To push
Run `push-science-kits.bat`, or `push-all-changes.bat`. Then restart the AI server.
