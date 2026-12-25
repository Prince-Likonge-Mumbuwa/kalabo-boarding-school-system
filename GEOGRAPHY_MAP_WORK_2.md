# Geography map work, round 2: land use, area, vegetation, cross-sections

## Why
In Paper 1 map work, ECZ asks for:
- the vegetation in a grid square (every year);
- the area of a plantation, reservoir or swamp, by counting squares;
- the land use or main economic activity;
- a cross-section between two places, sometimes with "can X be seen from Y?".

The generated map extract had no land use at all, so none of these could be asked or marked.

## What the map now has
- **Woodland:** a forest reserve round a hill away from the town, with tree symbols.
- **Swamp:** on the flat valley floor of the main river (about 4 maps in 10), with marsh symbols.
- **Estate:** a sugar, tobacco, coffee or citrus estate on gentle ground near water, with plantation dots. It keeps clear of the town, the dam, the huts and the other features.
- Each area has a dotted boundary, its name, and an entry in the key.
- **Line A–B:** with `"section": true`, the map draws a line A–B between two features. The A and B letters are placed clear of other labels.
- **Cross-section drawing:** `"view": "section"` draws the cross-section A–B of the same map for the marking key. It has a height axis, the horizontal scale 1:50 000, a vertical scale chosen to fit, the vertical exaggeration, the rivers, road and railway it crosses, and the line of sight when B can be seen from A.

## Answers the key gets (all worked out from the same map)
- **Area:** the exact area, plus the counting method (full squares + half the part squares) and the range to accept.
- **Vegetation:** the vegetation in the grid square each area covers most.
- **Land use:** the land use and main economic activity.
- **Cross-section:**
  - where A and B are, the length, and what the line crosses (with distances);
  - the profile in words (rises and falls of 15 m or more);
  - the highest and lowest points, and the vertical exaggeration;
  - whether B is visible from A, and if not, what blocks the view ("the convex slope" or "higher land", at a grid reference).
- The cross-section answers go into the key only when the map shows the line.

## Old maps
The land use has its own random numbers. Every map already in a saved paper keeps exactly the same rivers, roads, huts, railway and features. I checked 30 maps against the version on your computer: 30 of 30 unchanged.

## Files
| File | Change |
|---|---|
| `client/.../figures/topoMath.ts` and `ai-server/.../figures/topoMath.ts` (identical) | `addLandUse`, `landArea`, `sectionOf`, `sectionProfile`, `intervisible`, and new lines in `topoFacts`. |
| `client/.../render/topo.ts` | Land-use symbols, boundaries, names and key; the line A–B; `renderSection`. The scale bar now sits below the key. |
| `client/.../figures/spec.ts`, `ai-server/.../figures/spec.ts` | `section` and `view` on the topo figure. |
| `ai-server/.../figures/check.ts` | Cross-section answers only when the line is shown. |
| `ai-server/.../generation/variety.ts`, `figures.ts` | The map kit and the Geography guidance explain the new options and questions. |
| `topo.spec.ts` (client and server) | Tests: land-use areas, cross-sections, line-of-sight logic, key answers, old maps unchanged, drawing. |

## Checks
- All 23 test files (213 tests) pass. Client and server TypeScript are clean.
- Sample maps checked by eye: `map work sample - map.png` and `map work sample - cross-section.png`.

## To push
Run `push-map-work-2.bat`, or `push-all-changes.bat` (which now includes this round). Then restart the AI server.
