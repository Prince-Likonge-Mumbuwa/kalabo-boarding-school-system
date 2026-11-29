# Design and Technology diagrams

The AI can now put real D&T figures in tests, homework and learner notes,
the way ECZ papers do ("Figure 2 shows a tool used in the workshop. Name the
parts labelled A and B."). The AI only *describes* a figure in a ```figure
block; the app draws it, so the drawing is always correct.

## The 18 new diagrams ("scenes")

| Scene | Kinds (variants) | Parts that can carry a letter |
|---|---|---|
| claw-hammer | | face, head, eye, claw, handle |
| try-square | | stock, blade, rivet, face-strip |
| marking-gauge | | stem, stock, thumbscrew, spur |
| tenon-saw | | back, blade, teeth, handle, toe, heel, screw |
| wood-chisel | | handle, ferrule, tang, shoulder, blade, bevel, cutting-edge |
| hacksaw | | frame, blade, wing-nut, pin, handle, teeth |
| file | | tang, heel, face, edge, point |
| bench-vice | | fixed-jaw, moving-jaw, jaw-plate, screw, handle, body, base |
| odd-leg-calipers | | rivet, scriber-leg, point, stepped-leg, heel |
| wood-screw | countersunk, round-head, raised-head | head, slot, shank, thread, point |
| three-pin-plug | | earth/live/neutral pins and wires, fuse, cord-grip, cable |
| wood-joint | mortise-tenon, butt, corner-halving, cross-halving, dovetail, housing, mitre, comb | depends on the joint (tenon, mortise, tail, pin, shoulder, cheek…) |
| gears | spur, idler, rack-and-pinion, worm-and-wheel | driver, driven, idler, pinion, rack, worm, worm-wheel, shaft, teeth |
| cam-follower | pear, eccentric, heart, snail | cam, follower, guide, camshaft, knife-edge |
| crank-slider | | crank, connecting-rod, slider, guide, crankshaft |
| belt-pulley | open, crossed | driver-pulley, driven-pulley, belt, shaft |
| chain-sprocket | | driver-sprocket, driven-sprocket, chain |
| linkage | reverse-motion, parallel-motion, bell-crank | input, output, fixed-pivot, moving-pivot, link, bell-crank |

D&T also gets the figure types the Physics papers already had: **circuit**
(LED, LDR, thermistor, motor…), **logic** gates with truth tables, and
**machine** (levers and pulleys, with the key worked out by the server).

Wood joints are drawn in isometric, pulled apart (exploded) so the tenon,
mortise, tails and pins can be seen.

## Where the files are and what they do

| File | What it does |
|---|---|
| `client/components/ai/figures/render/scenes/dttools.ts` | Draws the tools, the screw and the plug |
| `client/components/ai/figures/render/scenes/dtjoints.ts` | Draws the wood joints (a small isometric 3-D engine: blocks, slots, hidden faces) |
| `client/components/ai/figures/render/scenes/dtmech.ts` | Draws the mechanisms (gears, cams, crank, pulleys, chain, linkages) |
| `client/components/ai/figures/render/scene.ts` | Connects each scene name to its drawing function (the `DRAWERS` list) |
| `client/components/ai/figures/sceneCatalog.ts` and `ai-server/src/services/figures/sceneCatalog.ts` | The list of scenes and their parts. **Keep the two copies identical.** The server uses it to check the AI's figures and to write "A = back of the saw" into the marking key |
| `ai-server/src/services/generation/figures.ts` | What the AI is told. A new "design" family: D&T gets only the D&T scenes, plus circuit, logic and machine, and the way ECZ asks with them. Other subjects never see the D&T scenes |
| `ai-server/src/services/generation/designTechGuide.ts`, `eczStyle.ts` | Wording updated: build Section A and Part II questions on these figures when figures are switched on |

Drawing questions (orthographic views, developments, plane geometry) are
still set in words with every dimension given: the learner draws those.

To add another D&T diagram: write a drawer in one of the three `dt*.ts`
files, add it to `DRAWERS` in `scene.ts`, add the same entry to both
`sceneCatalog.ts` copies, and add its name to `DT_SCENES` in `figures.ts`.

## Round 2: every figure type from the past papers (Nov 2026)

A check of all 9 D&T papers (2016–2025) found figures the first 18
drawings could not show. These were added:

| Scene | Kinds | Papers that use it |
|---|---|---|
| screwdriver | flat, cross | 2021 |
| hammer | ball-pein, cross-pein, mallet | 2022 |
| chisel | bevel-edge, mortise, cold (with cross-sections) | 2023 GCE, 2024 GCE, 2025 |
| marking-knife | | 2022 GCE |
| combination-square | | 2024 |
| saw | rip, cross-cut (teeth enlarged), coping | 2022, 2023 GCE |
| tin-snips, pincers | | 2023 GCE, 2022 |
| countersink-bit, machine-vice | | 2024, 2022 |
| hinge | butt, piano, tee | 2020, 2022 |
| rivet | snap-head, countersunk, pop | 2020, 2022 |
| nut-bolt | bolt-nut, coach-bolt, exploded | 2023 GCE, 2024 GCE |
| wood-joint | + t-halving, lap (rebate) | 2021, 2022 |
| wood-screw | + cross-head; head shown from above | 2024, 2024 GCE |
| circuit-symbols | chart of 19 symbols ("items" picks which) | 2024 |
| transistor-circuit | light-sensor, heat-sensor, relay-motor | 2022 GCE, 2023 GCE, 2024 GCE |
| structure | roof-truss, bridge-truss, wall-bracket, tank-stand | 2020, 2022, 2023 GCE |
| car-brake, windlass | | 2025 |
| safety-signs | 7 signs and the recycling symbol | 2022, 2022 GCE |
| orthographic | frustum, cone, cylinder, square-pyramid, pyramid-frustum, hexagonal-prism, truncated-cylinder, intersecting-cylinders | Part III, every paper |

**Part III drawings** (`dtortho.ts`): the solid in first-angle projection,
front elevation over plan (plus an end elevation for the T-pipe), with
centre lines and dimension lines. The sizes come from the labels
(`"base-diameter": "Ø300"`), and the views are drawn to scale from them. A
letter label ("H") is printed on its dimension line so a question can ask
for that size.

New files: `dttools2.ts`, `dtfittings.ts`, `dtelec.ts`, `dtstruct.ts`,
`dtortho.ts` (all in `client/components/ai/figures/render/scenes/`).
`check.ts` now rejects a symbol or sign chart that lists or labels
something it cannot show.

Still described in words: plane-geometry profiles with blended arcs (each
one is a different shape), whole products (a stool, a cabinet) and the
Part I situation pictures of people.
