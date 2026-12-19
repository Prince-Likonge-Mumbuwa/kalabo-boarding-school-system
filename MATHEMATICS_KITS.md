# Mathematics diagram kits (round 4)

## What was wrong
In Mathematics, only circles, constructions, Venn diagrams, the globe, cubic graphs and inequalities had fresh diagrams. Bearings, trigonometry, solids (mensuration) and transformations still got one fixed example each in the prompt, and the AI copied it. Speed-time graphs and statistics tables were made up with no worked answers to check against.

## What the papers ask (27 Mathematics papers studied)
- **Trigonometry**: Paper 2, Q10 almost every year. Three villages, schools or towns, with two sides and the angle between them, or all three sides. You find a side or an angle (cosine rule or sine rule), the area (½ab sin C), and the shortest distance to a side.
- **Bearings**: Paper 1, around Q14. A journey on two bearings. You find the reverse bearing, an angle, the bearing between the two ends, and a distance.
- **Mensuration**: cone, cylinder, frustum, pyramid, hemisphere, prism or sphere, with π = 22/7 or 3.142.
- **Transformations**: a shape and its image on a grid. You describe the single transformation.
- **Speed-time graphs**: Paper 1, Q23 every year. The car speeds up from rest, goes at a steady speed, then slows to rest.
- **Statistics**: Paper 2, Q8–9. A grouped table, then the mean or standard deviation, the cumulative frequency, the ogive, the median and the quartiles.

## What changed (all in `ai-server/src/services/generation/`)
| File | Change |
|---|---|
| `variety.ts` | Six new kits: `trigKit`, `bearingKit`, `solidKit`, `transformKit`, `speedTimeKit` and `statsKit`. Each maths paper gets a new set drawn from its own seed. Each kit comes with its worked answers. |
| `figures.ts` | The fixed bearings, trigonometry, solid and transformation examples are swapped out (`FIXED_EXAMPLES`). The guidance for Trigonometry, Bearings, Speed-time and Statistics is now written the way ECZ sets those questions. |
| `variety.spec.ts` | New tests. 40 seeds of each kit go through the figure checker, bearing answers must match the checker, and the statistics are recomputed from the table. |

Rules the kits follow:
- In transformations, the shape and its image never overlap on the grid. This is how ECZ draws them.
- Bearings are given as three figures, with a north line at each point a bearing is taken from.
- Statistics answers are exact values. Ogive readings are found by interpolation (accept ± half a class width).

## Checks
- 200 of each kit went through `checkFigure`: 0 problems, 0 answer mismatches.
- Full test run: 23 files and 206 tests passed. Server TypeScript is clean.
- Prompt test: no fixed maths example is left, two papers differ, and 22 maths kits are offered. The marking-key check prompt is unchanged.

## To push
Run `push-maths-kits.bat` from the project folder, after the earlier push files. Then restart the AI server (`ai-server\restart-ai-server.bat`).
