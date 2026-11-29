# Food and Nutrition and Hospitality diagrams

13 new drawings ("scenes") the app can draw in notes, lesson material and
tests for Food and Nutrition and Hospitality Management. As with every
scene, the AI only describes the figure; the app draws it and the server
writes the answers ("A = soup spoon") into the marking key.

ECZ Food and Nutrition papers rarely print figures, so these mostly serve
learner notes and lessons; the AI is told that most F&N questions should
still work in words.

## The drawings

| Scene | Kinds | Subject | Used for |
|---|---|---|---|
| table-cover | lunch, breakfast, a-la-carte | both | Table setting, food and beverage service |
| heat-transfer | | both | Conduction, convection, radiation in cooking |
| wheat-grain | | F&N | Cereals: bran, aleurone layer, endosperm, germ |
| hen-egg | | both | Egg structure |
| kitchen-layout | l-shape, u-shape, galley, single-line, island | both | Types of kitchens, the work triangle |
| refrigerator | | both | Food storage: where each food goes |
| pressure-cooker | | both | Equipment, fuel saving, methods of cooking |
| food-pyramid | levels come from the AI ("items") | F&N | Food groups, balanced diet |
| glassware | | both | Beverages, bar and restaurant service |
| face-shape | oval, round, square, heart, oblong, diamond | Hospitality | Face mapping, make-up |
| hair-shaft | | Hospitality | Hair care, colouring (cuticle, cortex, medulla, melanin) |
| nail | top, section | Hospitality | Nail care |
| care-symbols | | Hospitality | Laundry: 12 care-label symbols to identify |

Food and Nutrition also gets three Biology drawings (digestive system,
villus, food tests) for Digestion and Absorption; Hospitality gets the skin
section for facial skin care.

## Where the files are

| File | What it does |
|---|---|
| `client/components/ai/figures/render/scenes/homeec.ts` | Draws the table covers, heat transfer, wheat grain, egg, kitchens, fridge, pressure cooker, food pyramid |
| `client/components/ai/figures/render/scenes/hospitality.ts` | Draws the glassware, face shapes, hair, nail, care symbols. Glassware and care symbols write their own labels under each object |
| `client/components/ai/figures/render/scene.ts` | `DRAWERS`: scene name → drawing function |
| `client/.../sceneCatalog.ts` and `ai-server/.../figures/sceneCatalog.ts` | Scene list and part names (keep identical) |
| `ai-server/src/services/generation/figures.ts` | New "food" and "hospitality" families: `FOOD_SCENES`, `HOSPITALITY_SCENES` and `HOME_FIGURES` (how to ask with them). No other subject sees these scenes |
| `ai-server/src/services/figures/check.ts` | Food pyramid fix: a lettered level's answer is the food group at that level (it was being marked as "producer / consumer" like a food chain) |

See DESIGN_TECH_DIAGRAMS.md for how to add another drawing.
