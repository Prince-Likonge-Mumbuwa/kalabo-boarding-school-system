# Mathematics vectors kit (round 5)

## What was wrong
Vectors come up in about 35 past-paper questions, usually Paper 2 Q6. The AI made the diagrams up. Geometry figures had no arrows, and nothing checked that the ratios stated in the question matched where the points were drawn. So the marking key could disagree with the diagram.

## How ECZ sets it (from the papers)
- **Triangle:** OA = a and OB = b. C lies on AB with AC : CB = 2 : 1, and B lies on OD with OB : OD = 1 : 3. Sometimes M is the midpoint of OC. You express AB, AC, OC and CD, or show that AM = (1/6)(b − 4a).
- **Parallelogram:** OABC with OA = a and OC = b, or OA = a and AB = 2b. The diagonals meet at D, and E is the midpoint of CD.
- **Lines meeting:** P lies on OA and Q lies on OB. AQ and BP meet at X, with AX = h·AQ and BX = k·BP. You find h and k.

## What changed
| File | Change |
|---|---|
| `client/.../render/geometry.ts` | A side with `"arrow": true` gets a filled arrowhead in its middle and a bold label, the way vectors are printed. |
| `client/.../figures/spec.ts`, `ai-server/.../figures/spec.ts` | `arrow` added to geometry sides (the two copies match). |
| `ai-server/.../figures/checkMaths.ts` | New vector check. It reads **a** and **b** from the two labelled arrows and works out any `vector XY` in `find` as exact fractions in ECZ form, e.g. `(3/7)(b - 2a)`. It flags an arrow label that doesn't match the drawing, and checks every ratio the question states ("AC : CB = 2 : 1") against the points. |
| `ai-server/.../generation/variety.ts` | `vectorKit`: the three patterns above, with random letters (never the same as the vector letters), multiples (OA = 2a, 3b), ratios and shapes. Every fraction has a denominator of 12 or less. |
| `ai-server/.../generation/figures.ts` | The geometry type explains arrows and `vector AB`. A new Vectors line describes how ECZ sets the question. |
| `ai-server/.../generation/variety.spec.ts` | Tests: 60 kits agree with the checker, and a wrong ratio or a wrong arrow label gets caught. |

## Checks
- 400 kits (231 triangle, 119 parallelogram, 50 lines meeting): 0 problems, 0 answer mismatches.
- Full test run: 23 files and 208 tests passed. Client and server TypeScript are clean.

## To push
Run `push-vectors-kit.bat` from the project folder, after `push-maths-kits.bat`. Then restart the AI server.
