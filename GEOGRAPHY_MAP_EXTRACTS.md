# Geography: generated topographical map extracts (Dec 2026)

## What the past papers showed

All 36 Geography papers in `Desktop\paspapers` (2016–2026) were read. Every Paper 1 opens with Section A,
**map work: about 12 questions on a 1:50 000 survey map extract**. Counting the map-work items:

- 34 ask for the feature in a grid square
- 13 ask for a six-figure grid reference
- 12 ask about relief
- 11 ask about the settlement pattern
- 11 ask about services or land use
- 9 ask about heights (trig stations, spot heights)
- 8 ask about direction or bearing, or which way a river flows
- 8 ask about vegetation
- 6 ask about the drainage pattern
- 5 ask about distance (along a road or railway, or straight)
- gradients and cross-sections also appear

ECZ reuses a few real sheets (Bindura, Port Louis, Savanna-la-Mar, Hwange). The app had no topographical
map at all.

## What was built

A new figure type, `topo`: a 1:50 000 map extract the app draws from one number, the seed. Every seed gives
a different map.

- `topoMath.ts` (two identical copies: `client/components/ai/figures/` and `ai-server/src/services/figures/`)
  builds the map:
  - **Terrain:** hills, ridges and a tilt; sometimes one big central hill (radial drainage).
  - **Rivers:** water is routed downhill (pits filled), and every stream with enough catchment is drawn.
    The rivers cut valleys, so the contours make a V upstream where they cross a river.
  - **The town:** on gentle low ground near the main river, with its school, clinic, church, post office
    and police station.
  - **Huts:** scattered (dispersed) or along the road (linear).
  - **Lines:** a main road from edge to edge through the town on gentle ground (with a bridge), a railway,
    and a track to a quarry.
  - **Other features:** a dip tank, a dam with its reservoir, trig stations on the highest hilltops, and
    spot heights.
  - **Map furniture:** a kilometre grid with eastings and northings.
- `topoFacts` works out what a learner can read from the map, which is what the marking key must say:
  - every feature's six-figure grid reference, grid square and height;
  - directions, bearings and straight-line distances between features;
  - the gradient (VI ÷ HE as 1 in n) and height differences;
  - the distance along the road;
  - which way the main river flows;
  - the contour interval, the drainage pattern, the settlement pattern (town and countryside) and the
    relief of two parts of the map.
- `render/topo.ts` draws it in black and white like a photocopied survey sheet:
  - contours every 20 m, with labelled index contours every 100 m;
  - rivers with names, the double-line road, the railway with cross ticks, the dashed track;
  - buildings and huts, and the school, clinic, church, post office, police, dip tank, quarry, bridge and
    dam symbols;
  - trig stations and spot heights;
  - the grid with numbers on all sides, a title, the contour interval, a north arrow, a scale bar and a key.

How it reaches a paper:

- `variety.ts`: every Geography paper gets a TOPOGRAPHICAL MAP KIT, a new seed plus the full fact sheet.
  The AI writes the map-work questions from it, and wrong options are near misses (a neighbouring grid
  reference, the reverse bearing).
- `figures.ts` and `geographyGuide.ts`: describe the figure and ECZ's map-work style.
- `spec.ts` (both sides), `check.ts` and `process.ts`: the figure format; the checker rebuilds the map from
  the seed and writes the facts into the marking key.
- `render/index.ts`: draws `topo` figures.

## Tests

- `topo.spec.ts` (server): the same seed gives the same map and answers, and different seeds differ; grid
  references fall inside the extract and match their grid squares; heights match the contours; the checker
  writes the facts; every Geography paper gets the kit.
- `render/topo.spec.ts` (app): twenty different maps draw with their grid and key.
- All 204 tests pass.

## Next

- Area questions (count squares) and cross-section drawing in the marking key.
- More land-use symbols (plantations, forest, swamps, power lines).
- Tidier Geography landform drawings.
- Sketch maps of Africa and the world for Paper 2.
- Each map takes about half a second to draw; it could be made faster.
