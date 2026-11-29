/**
 * Art and Design teaching guide: what the generator needs to know to write a
 * good Art and Design lesson plan, scheme of work, homework, remedial work,
 * learner notes or test, and to set papers the way ECZ sets Art and Design.
 *
 * Built in November 2026 from:
 *   - the CDC Art and Design syllabus, O Level Forms 1–4 (2024): 47 topics,
 *     125 sub-topics, 129 competences, as the app's reader reads it;
 *   - the CDC Art and Design teaching modules, Form 1 Terms 2 and 3: how a
 *     lesson runs (learning environment set-up, activities with discussion,
 *     demonstration and experimentation, tips, assessment by criteria);
 *   - 13 ECZ Art and Design papers, 2016–2025 (subject 6010): Paper 1 theory
 *     (short answers, a picture study, structured questions) and Paper 2 the
 *     studio practical (one subject chosen from five categories), read from
 *     study-site answer sets (eskulu, ZEDPastPapers).
 *     ADDITIONAL_MATHS_HISTORY_AGRIC_STUDY.md has the details.
 *
 * Studio topics come back every Form (still life, observation, imagination,
 * figure drawing, crafts, sculpture, graphic design), each Form harder than
 * the last; their entries share one set of facts (THEMES below) and add what
 * that Form does.
 *
 * How it is used: buildUserMessage (prompts.ts) adds an "ART AND DESIGN
 * GUIDE" block to every Art and Design prompt; remedialWork.ts adds the
 * sub-topic's common mistakes to a remedial plan; eczStyle.ts holds the paper
 * style and the test layouts (theory and practical).
 *
 * To improve it: edit the wording below and restart the AI server.
 */
import { makeGuide, studyFormat, type StudyEntry } from "./guideKit.js";

interface Theme { facts: string; activity: string; mistakes: string; exam: string }

/** What the studio and craft topics share, whatever the Form. */
const THEMES = {
  stillLife: {
    facts: "Still life: an arrangement of objects that do not move (household, natural, traditional), drawn or painted from life. Arrange a group that overlaps, set slightly below eye level, lit from ONE side; choose the viewpoint; plan the composition on the sheet (the group large, not floating, cut by no edge awkwardly); block in the big shapes and proportions by measuring with the pencil; ellipses of round objects flatter as they near eye level; then tone from the lightest to the darkest value, cast shadows, highlights, texture; media: pencil, charcoal, pastel, poster or water colour.",
    activity: "Learners set up their own group of three or four local objects (a calabash, a clay pot, a cup, a mango), sketch two viewpoints as thumbnails, choose one and complete a toned drawing in 60–80 minutes; a gallery walk where each learner names one strength and one improvement.",
    mistakes: "Drawing objects as separate islands; symbols from memory instead of the real shapes; ellipses with pointed ends; no single light source so the tone is flat; a small drawing lost in the middle of the sheet.",
    exam: "Paper 2 every year offers a still life as one of five subjects (2017: a half pan of buns on a low table); marked on composition, observation and proportion, tone and light, handling of the medium, and finish.",
  },
  observation: {
    facts: "Drawing from observation: drawing exactly what is seen (natural objects such as leaves, shells, seed pods, bones; man-made objects; a scene indoors or out), not what is remembered. Look more than draw; measure angles and proportions with the pencil at arm's length; draw the negative spaces; for scenes, fix the eye level (horizon) and the vanishing points first, then foreground, middle ground and background; enlarge small objects (studies may be larger than life).",
    activity: "Outdoor drawing session: each learner chooses a view of the school (a building, a path, a tree) from a sheltered spot, marks the eye level and draws for 40 minutes, then adds tone; or a magnified study of a dry leaf or a seed pod with a hand lens.",
    mistakes: "A 'leaf shape' from memory instead of the real buckled leaf; parallel edges that do not meet at the vanishing point; everything the same size and darkness so there is no depth; detail before the big shapes are right.",
    exam: "Paper 2 every year: observation subjects indoors (2016 GCE: a cow's tooth, a dry leaf, a hand holding a stone) or out of doors (a dilapidated building in the school yard, a path to a vegetable garden, a school tuck shop); Paper 1 asks about perspective (vanishing point, aerial perspective, overlapping).",
  },
  imagination: {
    facts: "Imaginative composition: a picture made up on a GIVEN THEME (a market day, a wedding, a waiting room, a flood, climate change, a traditional ceremony). Interpret the theme clearly (the examiner must see it at once); plan with thumbnail sketches; a focal point, overlapping figures at different distances (foreground, middle ground, background), figures in action, a setting in perspective, one light source; colour chosen to suit the mood (a colour scheme).",
    activity: "Give a theme from the learners' lives (Kuomboka, a busy bus station, a football match); each learner makes three thumbnails, the class discusses which shows the theme best, then the learner develops one into a coloured composition.",
    mistakes: "Not showing the theme; figures lined up in a row all the same size; floating figures with no ground; empty background; copying a picture instead of composing.",
    exam: "Paper 2: an imaginative composition is one of the five categories (2017: 'Waiting room'); judged on interpretation of the theme, composition, drawing of figures and setting, colour and finish.",
  },
  figure: {
    facts: "Figure drawing: the human body from a living model (the 'model' or 'sitter' who poses) or from imagination. Proportion: an adult is about 7½ to 8 heads tall, the halfway point at the hips; children have bigger heads in proportion. Start with the action line (gesture) and stick figure or mannequin of simple shapes, then the masses (head, torso, limbs), then clothes and tone; foreshortening when a limb points towards the viewer; feet firmly on the ground.",
    activity: "Learners take turns to pose for two-minute gesture drawings (standing, sitting on a stool, pounding, carrying water), then one 30-minute toned drawing of a seated pose.",
    mistakes: "Heads too big and legs too short; stiff figures with no action line; floating feet; hands and feet hidden instead of drawn.",
    exam: "Paper 2: drawing from a living person (2017: a person seated on a traditional stool); Paper 1: 'What name is given to a person who poses during an art lesson?' (a model / sitter).",
  },
  pictureMaking: {
    facts: "Picture making with materials other than paint: collage (pieces of paper, fabric or found materials pasted on a surface), torn-paper collage, montage (cut photographs and printed pictures combined), photomontage, mosaic (small pieces, tesserae, of paper, seeds, stones or tiles with gaps between), frieze (a long horizontal band of pictures or pattern along a wall).",
    activity: "Learners collect old magazines, seeds, bottle tops and fabric scraps and make a collage or mosaic on a theme, planning the design first in pencil.",
    mistakes: "Pieces stuck on at random with no plan; glue marks; mosaic pieces touching with no gaps; no contrast so the picture cannot be read.",
    exam: "Paper 1 Section A: 'A picture made by pasting pieces of paper is called …' (collage), mosaic, montage definitions [1–2 marks].",
  },
  weaving: {
    facts: "Weaving: interlacing threads at right angles: the WARP (lengthwise, stretched on the loom) and the WEFT (passed across, over and under); a loom (frame, cardboard, back-strap or traditional); plain weave, twill, basket weave; plaiting (braiding three or more strands) and knotting (macramé); local materials: sisal, raffia, reeds, palm leaves, grass, bark fibre, wool, plastic strips; products: mats, baskets, fish traps, wall hangings.",
    activity: "Learners make a cardboard loom, warp it and weave a small mat in plain weave with local fibre, then try one knot or plait for the edge.",
    mistakes: "Pulling the weft too tight so the sides draw in; mixing up warp and weft; loose ends left unfinished.",
    exam: "Paper 1 Section A: define warp and weft, name local weaving materials; Section C: describe how to make a woven item [10]; Western Province is known for its basketry (Lozi baskets).",
  },
  bookCraft: {
    facts: "Book craft: making and repairing books: single-section binding (one folded section, stapled or saddle-stitched), multi-section binding (several folded sections, signatures, sewn together), perfect binding (glued spine), case binding (hard covers); tools and materials: bone folder, awl, needle and thread, glue, boards, cloth, end papers, a cutting knife and steel ruler; parts: cover, spine, end papers, sections.",
    activity: "Learners fold, pierce and stitch a single-section notebook with a decorated cover, then repair a damaged textbook.",
    mistakes: "Folding against the grain; holes that do not line up; too much glue; covers cut too small.",
    exam: "Paper 1: 'State the type of binding used to bind a school magazine' (stapling / single-section); name book-craft tools.",
  },
  papierMache: {
    facts: "Papier-mâché: 'chewed paper': strips of paper pasted in layers over a mould (balloon, bowl, clay or wire armature) with flour or starch paste, or paper pulp pressed into shape; dried thoroughly between layers, sanded, painted and varnished; items: bowls, masks, puppets, toys, figurines, animal shapes.",
    activity: "Learners make a mask or bowl over a mould with five layers of strips, dry it, then paint and varnish it in a later lesson.",
    mistakes: "Layers too wet or too thick, so the work rots or cracks; removing the mould too early; painting before it is dry.",
    exam: "Paper 1 Section A: define papier-mâché, name its materials [1–2]; Section C: describe the process [10].",
  },
  sculpture: {
    facts: "Sculpture: three-dimensional art: free-standing (in the round, seen from all sides) or relief (low/bas relief, high relief, sunken relief; seen from the front, e.g. a wall plaque or coin). Approaches: additive (modelling in clay, wax, plasticine, papier-mâché), subtractive (carving wood, soapstone, polystyrene), construction and assemblage (joining found materials), casting (pouring plaster, cement or metal into a mould). Tools: modelling tools, wire loop, chisels, gouges, mallet, rasp, file, sandpaper. Uses in Zambia: monuments (the Freedom Statue, Lusaka), decoration, souvenirs, ritual.",
    activity: "Learners model a small figure or head in clay over a simple armature, or carve a relief plaque in soap or soft wood after a demonstration of safe tool use.",
    mistakes: "No armature so the clay sags; carving towards the hand; thin parts that break; finishing one side only of a free-standing piece.",
    exam: "Paper 1: 'Under which category of visual arts does the Freedom Statue fall?' (sculpture / fine art); uses of sculpture in Zambia (2025) [2]; relief and free-standing; carving tools.",
  },
  graphicDesign: {
    facts: "Graphic design: communicating a message with words and images. Lettering: letters drawn between guidelines, upper and lower case, serif and sans serif, even spacing between letters, words and lines; calligraphy with a broad-nib pen; a poster: ONE clear message, few bold words readable from a distance, a striking illustration, strong contrast, the layout planned (thumbnail, rough, final); logos (a symbol or name standing for a company), emblems (a symbol with words enclosed, as on a school or university crest), badges, cards (single and folded), book and record covers, packaging; computer aided design (CAD) with Word, Publisher, CorelDRAW, Photoshop or Canva.",
    activity: "Learners design a poster on a cross-cutting issue (cholera, early marriage, drug abuse, climate change): three thumbnails, a rough with guidelines for the lettering, then the final in poster colour or on a computer.",
    mistakes: "Too many words; lettering without guidelines so it slopes and crowds; a weak illustration that does not carry the message; colours with no contrast.",
    exam: "Paper 2: 'design on paper' is one of the five categories (2017: a repeated pattern for wrapping paper for a kitchen party; posters, logos, cards); Paper 1: 'A special image representing a business is …' (a logo), types of cards (single, folded), 'Mr John read a public notice about cholera …' (a poster), lettering terms.",
  },
  pattern: {
    facts: "Pattern: a design made by repeating a MOTIF (a single unit of design) in a regular or random way; repeats: full drop (block), half drop (brick), mirror, rotation, border; natural patterns (leaves, animal skins, shells) and man-made (chitenge, baskets, tiles); making repeats by block printing (potato, wood, lino), stencilling, tracing a tile; colour limited to a few harmonious colours.",
    activity: "Learners design one motif from a local plant or object, cut a potato or card block and print it in two different repeats on paper.",
    mistakes: "A motif that does not join at the edges of the repeat; too many colours; uneven spacing.",
    exam: "Paper 1: 'The repeated unit of a pattern is called …' (a motif) [1]; Paper 2 design on paper: a repeated pattern for wrapping paper, show the repeat several times across the sheet.",
  },
  pottery: {
    facts: "Pottery and ceramics: clay dug, soaked, sieved and wedged (kneaded to remove air bubbles); methods: pinch, coil, slab, wheel throwing; stages: plastic, leather-hard (trim and decorate), greenware/bone dry; decoration: incising, impressing, burnishing, sgraffito, slip, appliqué, glazing; first firing is the biscuit (bisque) firing, then the glaze firing; glaze ingredients: silica (sand), alumina (clay/kaolin) and a flux (feldspar, borax); a pot that lets water through is porous (unglazed earthenware); kilns: open (pit) firing, wood, electric, gas.",
    activity: "Learners wedge clay, build a coil pot with an incised pattern, dry it slowly and fire it in a pit kiln with the class.",
    mistakes: "Air bubbles left in (the pot bursts in firing); joints not scored and slipped; drying too fast so it cracks; walls of uneven thickness.",
    exam: "Paper 1: 'If a clay pot lets water pass through it, it is …' (porous) [1], the first firing (biscuit/bisque), decorating techniques (2025: any two of incising, impressing, burnishing, glazing, slip, sgraffito) [2], factors in choosing a glaze [2], describe making a coil pot [10].",
  },
  textile: {
    facts: "Fabric decoration: batik (wax resist: draw, apply hot wax with a tjanting or brush, dye, crack, re-wax for more colours, remove the wax by ironing between newspapers); tie-dye (binding, folding, twisting, knotting, pleating, marbling, then dyeing); fabric printing (block, stencil, screen printing) of motifs for textiles; appliqué (pieces of cloth sewn onto cloth) and stitchery or embroidery (decorating fabric with needle and thread: running, chain, stem, cross stitch); tools: needles, frame (hoop), thimble, scissors.",
    activity: "Learners tie-dye a piece of cotton with two binding methods, or make a small batik with one colour, and record each step with sketches.",
    mistakes: "Wax not penetrating the cloth (dye seeps under); bindings too loose; dyeing a synthetic fabric that will not take the dye; skipping the fixing of the dye.",
    exam: "Paper 1: the tool for applying wax in batik (tjanting) [1], two techniques of tie-dye [2], 'cloth sewn onto cloth' (appliqué) [1], stitchery definition and tools (2025) [2]; the material used to resist dye (wax) [1].",
  },
  printmaking: {
    facts: "Printmaking: relief printing (the raised surface is inked: potato, wood, lino cut, leaf printing), intaglio (lines cut into a plate hold the ink: etching, engraving), planographic (flat surface: lithography, mono-printing), stencil and screen printing; an image printed in reverse, so lettering is cut backwards; prints can be repeated (editions).",
    activity: "Learners cut a simple lino or card print of a Zambian animal, print an edition of three, number and sign them.",
    mistakes: "Forgetting the print is reversed; too much ink so details fill in; uneven pressure.",
    exam: "Paper 1: define the methods of printmaking [10]; any two printing methods (2025: stencil, block, screen, mono, leaf printing) [2].",
  },
  entrepreneurship: {
    facts: "Art as a business: identifying a market, producing for it, costing (materials + labour + overheads + profit), pricing, marketing (exhibitions, galleries, craft markets, social media: Facebook, Instagram, TikTok, WhatsApp), record keeping, customer care; value addition (framing, packaging, branding, quality finishing); exhibitions in schools, galleries (Lechwe Trust, Henry Tayali Visual Arts Centre) and public spaces; reuse and recycling of materials.",
    activity: "The class plans a school art exhibition and sale: each learner costs and prices one artwork, designs a label and a social-media post for it.",
    mistakes: "Pricing only the cost of materials; no record of sales; poor photographs of work for marketing.",
    exam: "Paper 1 Section C (2025): define entrepreneurship in art [2], how an artist uses social media [3], skills of an art entrepreneur [2], how art reduces unemployment [3].",
  },
} satisfies Record<string, Theme>;

const e = (code: string, name: string, facts: string, activity: string, mistakes: string, exam: string, aliases?: string[]): StudyEntry => ({
  code, name, facts, activity, mistakes, exam, ...(aliases ? { aliases } : {}),
});
/** An entry built on a theme, with what this Form adds put first. */
const th = (code: string, name: string, theme: Theme, adds: string, aliases?: string[]): StudyEntry =>
  e(code, name, `${adds} ${theme.facts}`, theme.activity, theme.mistakes, theme.exam, aliases);

export const ART_DESIGN_ENTRIES: StudyEntry[] = [
  // ── Form 1 ─────────────────────────────────────────────────────────────
  e("1.1.1", "Art Awareness and Appreciation", "Art: human expression of ideas and feelings through skill and imagination; branches: visual arts (drawing, painting, sculpture, crafts, design), performing arts (music, dance, drama) and literary arts (poetry, stories); art appreciation: looking at, describing, analysing, interpreting and judging an artwork.", "Learners sort pictures and objects into visual, performing and literary arts, then visit the school's or a nearby gallery, market or museum and describe one work.", "Treating 'art' as drawing only; giving opinions without describing what is seen.", "Paper 1: 'What is the difference between Fine Art and Performing Art?' [10]; 'The understanding and enjoyment of the value in an artwork is …' (art appreciation) [1]."),
  e("1.1.2", "Careers in Art and Design", "Careers: art teacher, painter, sculptor, graphic designer, illustrator, cartoonist, animator, photographer, fashion and textile designer, interior designer, architect, potter, curator, art therapist, sign writer, web designer.", "Learners match careers to artworks and interview a local artist or sign writer.", "Listing careers with no link to the skills they need.", "Short items; Paper 1: careers related to poster design or illustration."),
  e("1.1.3", "Visual Arts", "Forms of visual art: fine arts (drawing, painting, sculpture; made mainly to be looked at), crafts (useful objects: pottery, weaving, basketry, carving), design (graphic, textile, product; to solve a problem or communicate); functions: income, decoration, communication, culture and history, ceremony.", "Sort photographs of Zambian artworks into fine art, craft and design, with a reason for each.", "Saying crafts are not art.", "Paper 1: 'Crafts, Design and Fine Arts are the three categories of …' (visual arts) [1]."),
  e("1.1.4", "Pioneers of Zambian Visual Arts", "Pioneer and prominent Zambian visual artists: Henry Tayali (painter, expressive figures of township life), Akwila Simpasa, Stephen Kappata (Mongu, narrative paintings of Lozi history and daily life), Gabriel Ellison (designer of national symbols and stamps), Flinto Chandia, Style Kunda, William Miko, Agness Buya Yombwe, Caleb Chisha; their themes: daily life, culture, social issues.", "Each group studies one artist from pictures and presents his or her style, themes and media.", "Confusing artists' names and works.", "Paper 1: 'Mention any two famous artists you know in Zambia' [2]."),
  e("1.1.5", "Elements of Art", "The elements of art: line, shape (2D: geometric and organic/irregular), form (3D), space (positive and negative), colour, value (tone: light and dark) and texture; lines express movement and feeling (straight, curved, zigzag, broken, thick, thin) and make contour and gesture drawings.", "A line exercise: learners fill a sheet with lines that show calm, anger, speed and growth, then do a contour drawing of their own hand.", "Mixing elements (what art is made of) with principles (how they are arranged).", "Paper 1: 'State any element of art and design' [1]; picture study: identify elements in a figure (2025: any three) [3]; the type of shape shown (an irregular, organic shape)."),
  e("1.1.6", "Principles of Art", "The principles of art: balance (symmetrical, asymmetrical, radial), contrast, emphasis (focal point), movement, rhythm, pattern and repetition, proportion, unity and variety.", "Learners make one small artwork showing a principle drawn from a hat and the class guesses which.", "Defining balance as 'equal on both sides' only (asymmetrical balance forgotten).", "Paper 1: 'What do you understand by balance in Art and Design?' [2]; '… is a type of balance in which elements radiate from a centre' (radial)."),
  e("1.1.7", "Basic Shapes", "Basic geometric shapes and forms underlie all objects: circle/sphere, square/cube, rectangle/cuboid, triangle/pyramid or cone, cylinder; drawing objects by first blocking them in as basic forms.", "Learners draw a cup, a bottle and a house first as cylinders and cuboids, then add detail.", "Drawing outlines first without the underlying form.", "Short items; underpins all Paper 2 drawing."),
  e("1.1.8", "Types of Shading", "Shading shows form with value: hatching (parallel lines), cross-hatching, stippling (dots; in painting, pointillism), blending or smudging, scumbling (small circles), contour or linear shading; a tonal scale from white to black; a light source gives the light side, the shadow side, the cast shadow and the highlight.", "A tonal scale of nine steps, then a sphere shaded four ways.", "Outlining shadows; using only two tones; smudging everything grey.", "Paper 1: 'Describe linear shading' [2]; 2025: shading on the wooden post (hatching); 'painting with dots' (pointillism) [1]."),
  e("1.1.9", "Different Textures", "Texture: how a surface feels (actual/tactile texture) or appears to feel (visual/implied texture); made in drawing with marks and in crafts with materials; rubbings (frottage) record actual textures; value is the lightness or darkness of a colour or tone.", "Rubbings of bark, walls and leaves, then a picture composed from them; learners name actual and visual textures.", "Mixing actual and visual texture.", "Paper 1: 'What is the difference between actual and visual texture?' [2]; 2025 'texture' as the answer to a definition [1]."),
  e("1.2.1", "Pre-historic Rock Art of Zambia", "Rock art painted or engraved by the earliest people (the Batwa and San, 'Bushmen') on rock shelters and cave walls: Mwela Rocks (Kasama), Nachikufu Cave (Mpika), Nsalu Cave (Serenje); naturalistic (animals, people) and schematic (geometric) styles; pigments from red ochre (iron oxide), charcoal, white kaolin, mixed with animal fat, blood or plant sap, applied with fingers, sticks and feather or hair brushes; themes: hunting, rituals; protected as national heritage.", "Learners research one site, then make their own 'rock art' with charcoal and earth pigments on a stone or rough paper.", "Naming sites in the wrong province; calling rock art writing.", "Paper 1: 'What is pre-historic art?' [2]; 'State a medium used by the San when painting on rock surfaces' [1]; 'The earliest people made drawings on cave walls' [1]."),
  e("1.2.2", "Traditional Crafts", "Zambian traditional crafts: reed and grass mats, baskets (Lozi baskets of Western Province), clay pots, carved stools, mortars and pestles, wooden spoons and plates, drums, masks (Makishi of the Luvale, Lunda, Chokwe and Luchazi; Nyau of the Chewa), beadwork; made from local materials for use, ceremony and sale.", "A display of crafts from learners' homes: each learner describes the object's material, maker, use and how it was made.", "Listing crafts without their materials or use.", "Paper 1: 'Which province in Zambia is most famous for its basketry?' (Western) [1]; identify traditional crafts."),
  e("1.2.3", "Post-independence and Contemporary Art", "Post-independence art (after 1964): national symbols, monuments (the Freedom Statue), paintings of the struggle and of national unity; contemporary Zambian art: artists working today in traditional and modern styles on local themes (poverty, environment, culture), supported by galleries and centres (Lechwe Trust Gallery, Henry Tayali Visual Arts Centre, Moto Moto Museum, Wayi Wayi Art Gallery).", "Learners compare a traditional craft and a contemporary Zambian painting in a table (purpose, materials, style, audience).", "Treating contemporary art as foreign art only.", "Short items; Paper 1 picture study of a contemporary work."),
  e("1.2.4", "Traditional Decorations", "Traditional decorations: body adornment (jewellery, beads, bangles, necklaces), body painting with clay, hand prints, decorated walls of houses (wall painting), patterns on pots, baskets and calabashes.", "Learners design and make a bead necklace or decorate a clay tile with a traditional pattern.", "Copying patterns without knowing their meaning or origin.", "Paper 1 (2025): 'body adornment (jewellery, personal ornaments)' [1]; 'tattoos, scarification, body painting, hairstyles' as traditional bodily decorations [2]."),
  e("1.2.5", "Traditional Artefacts", "Traditional artefacts made by hand: baskets, woven mats, pots, carvings, beadwork; their materials, makers, uses (domestic, ceremonial, trade) and how they are made.", "Learners make a small artefact (a coil basket, a clay pot or a beaded item) with a local craftsperson's help where possible.", "Using bought materials only when local ones are available.", "Short items and Section C descriptions of how an artefact is made."),
  e("1.3.1", "Types of Colours", "The colour wheel: primary colours (red, yellow, blue: cannot be mixed), secondary (orange, green, violet: two primaries mixed), tertiary (a primary and a neighbouring secondary: red-orange, yellow-green …); warm (reds, oranges, yellows) and cool (blues, greens, violets) colours; the spectrum of light.", "Learners mix and paint a 12-part colour wheel from the three primaries only.", "Mixing dirty colours by not cleaning the brush; calling green a primary.", "Paper 1: 'Give an example of a tertiary colour' [1]; 'Which colour is complementary to blue?' (orange) [1]; 'What is another name for colour?' (hue) [1]."),
  e("1.3.2", "Colour Schemes", "Colour schemes: monochromatic (tints and shades of one hue), analogous (neighbours on the wheel), complementary (opposites: red–green, blue–orange, yellow–violet), triadic, warm and cool schemes; a scheme gives unity and mood.", "Learners paint the same simple landscape twice, in a warm and a cool scheme, and compare the mood.", "Using every colour; no tints or shades.", "Paper 1 short items; Paper 2 marks the use of colour."),
  e("1.4.1", "Tools and Materials", "Drawing tools: pencils (H hard and light, B soft and dark; HB in between), charcoal, pastels, crayons, pens, erasers, sharpener, drawing board; painting: brushes (round, flat), palette, water pot, poster colour, water colour, powder paint, acrylic, oil paint (thinned with turpentine or paraffin); care of tools.", "Learners test each pencil grade on a tonal strip and record which suits sketching, toning and dark accents.", "Drawing with a hard pencil only; leaving brushes in water.", "Paper 1: 'List any five tools used in Art and Design and explain their use' [10]; why paraffin is preferred to turpentine for diluting oil paint [2]."),
  e("1.4.2", "Types of Drawing and Painting", "Realistic (representational, shows things as they look) and abstract (simplified or non-representational shapes, colours and lines) drawing and painting; painting types: water colour, poster colour, oil, acrylic, tempera.", "Learners draw an object realistically, then make an abstract version of it.", "Calling any unfinished work 'abstract'.", "Paper 1: 'Abstract artwork as opposed to realistic artwork contains …' [1]."),
  e("1.4.3", "Forms of Drawing", "Forms of drawing: sketch (a quick, rough drawing to record an idea), study (a careful drawing to understand a subject), finished drawing; also outline, gesture and contour drawing.", "A five-minute sketch and a twenty-minute study of the same object, compared.", "Treating a sketch as a finished drawing.", "Paper 1: 'Define a sketch in drawing' [1]."),
  th("1.5.1", "Lettering", THEMES.graphicDesign, "Form 1: the alphabet in block (sans serif) and serif letters between guidelines; letter, word and line spacing; calligraphy as beautiful handwriting with a broad nib."),
  th("1.5.2", "Poster making", THEMES.graphicDesign, "Form 1: posters on cross-cutting issues (cholera, HIV, littering) with one message and a slogan.", ["Poster Making", "Posters"]),
  th("1.5.3", "Computer Aided Design CAD", THEMES.graphicDesign, "Form 1: designing cards (e-cards, animated cards, invitation cards) on a computer; careers in CAD (architectural, product, graphic designer).", ["Computer Aided Design", "CAD"]),
  th("1.6.1", "Patterns", THEMES.pattern, "Form 1: natural and artificial patterns; motif types; random and regular repeats with potato block printing and stencils.", ["Pattern and Design"]),
  th("1.7.1", "Imaginative Compositions", THEMES.imagination, "Form 1: themes from home and community (my family, village scene, market, environment)."),
  th("1.8.1", "Drawing or Painting from Natural or Man-made objects", THEMES.observation, "Form 1: single objects (trees, flowers, leaves, a bottle, a shoe) drawn from life."),
  th("1.9.1", "Still Life Drawing and or Painting", THEMES.stillLife, "Form 1: two or three household objects in pencil, then in colour.", ["Still Life"]),
  th("1.10.1", "Stick-Figure Drawing", THEMES.figure, "Form 1: stick figures and simple mannequins of persons in action (running, carrying, dancing).", ["Stick Figures"]),
  th("1.11.1", "Picture Making", THEMES.pictureMaking, "Form 1: experimenting with materials, then a collage, mosaic or montage."),
  th("1.11.2", "Weaving", THEMES.weaving, "Form 1: a decorative wall mat or small mat on a simple loom."),
  th("1.12.1", "Book Crafts", THEMES.bookCraft, "Form 1: making a notebook and repairing books.", ["Book Craft"]),
  th("1.12.2", "Papier-mâché Craft", THEMES.papierMache, "Form 1: toys, plates and animal shapes; decorating them.", ["Papier-mache"]),
  e("1.12.3", "General Crafts", "Crafts from found and recycled materials: egg-shell decoration, bead work, bottle-top and wire toys, plastic-bag weaving, twig decorations; reuse, reduce, recycle.", "Learners collect clean waste materials and each make one useful or decorative item.", "Dirty or unsafe materials; weak joins.", "Short items; links to entrepreneurship and climate change."),
  th("1.13.1", "Introduction to Sculpture", THEMES.sculpture, "Form 1: free-standing and relief sculpture; local materials (clay, wood, soapstone, wax); the additive and subtractive approaches."),
  th("1.13.2", "Construction and Assemblage", THEMES.sculpture, "Form 1: constructing and assembling sculptures from found materials (wire, cans, wood offcuts, bottle tops)."),
  th("1.13.3", "Carving", THEMES.sculpture, "Form 1: the subtractive method; relief and free-standing carving; cutting, scraping, smoothing; soap and soft wood."),
  th("1.14.1", "Entrepreneurship in Art", THEMES.entrepreneurship, "Form 1: what entrepreneurship is; using art as a business."),
  // ── Form 2 ─────────────────────────────────────────────────────────────
  e("2.1.1", "Art Organizations", "Organisations that support Zambian art: the National Arts Council of Zambia (NAC, government body for all the arts), the Visual Arts Council of Zambia (VAC), the Lechwe Trust, the Henry Tayali Visual Arts Centre (Lusaka Showgrounds), museums (Lusaka National Museum, Livingstone Museum, Moto Moto Museum in Mbala); their roles: exhibitions, training, funding, promotion, protecting artists.", "Learners research one organisation and present its role and how a young artist can join.", "Confusing the NAC and VAC.", "Short items in Paper 1."),
  e("2.1.2", "Pioneer Zambian Visual Artists", "The styles and works of Henry Tayali, Stephen Kappata, Akwila Simpasa, Gabriel Ellison, Flinto Chandia, Style Kunda, William Miko and others; critiquing an artwork in four steps: describe (what is seen), analyse (elements and principles), interpret (meaning and mood), judge (with reasons).", "Learners study two artists' works from pictures and write a critique in the four steps.", "Judging without describing; mixing up the artists' styles.", "Paper 1: 'Mention any two famous artists you know in Zambia' [2]; a critique of a picture."),
  e("2.1.3", "Forms of Zambian Traditional Art", "Forms of traditional art: sculpture (masks, figures, stools), crafts (pottery, basketry, weaving), body art (scarification, tattoos, body painting, hairstyles, jewellery), wall decoration; uses: ritual, initiation, ceremonies, status, identity.", "Learners make a traditional bodily ornament (a bead bracelet or headband) and explain its meaning.", "Describing body art without respect for its cultural meaning.", "Paper 1 (2025): traditional bodily decorations (tattoos, scarification, body painting, hairstyles, teeth filing, piercing) [2]."),
  e("2.1.4", "Secular, Religious and Functional Craft items", "Secular items (for everyday and social life: stools, mats, decorations), religious items (for worship and ritual: masks, shrine figures, drums), functional items (useful: pots, baskets, spoons, mortars); one object can be more than one.", "Learners classify a set of crafts and justify each.", "Calling all masks religious.", "Short items and comparisons."),
  th("2.1.5", "Pottery", THEMES.pottery, "Form 2: the history of pottery in Zambia, local and modern pottery, sources of clay in the locality, the pinch and coil methods."),
  th("2.1.6", "Weaving", THEMES.weaving, "Form 2: local tools and materials (loom, knife, threading hook; sisal, reeds); baskets, fish traps, mats."),
  e("2.2.1", "Colour Properties Colour Pigments", "Properties of colour: hue (the name of the colour), value (tint: + white; shade: + black; tone: + grey) and intensity or chroma (brightness or dullness); pigments (coloured powders from earth, plants, minerals or chemicals) mixed with a binder or vehicle: gum arabic (water colour), linseed oil (oil paint), egg (tempera), acrylic polymer; solvents and thinners: water, turpentine, paraffin.", "Learners make a tint and shade chart of one hue, then make paint from earth pigment and a binder.", "Confusing a tint with a shade.", "Paper 1: 'Define the term tint' [1]; differences between oil paints and water colours [2]."),
  e("2.2.2", "Colour Use", "Optical colour (the colour an object really appears under light) and arbitrary colour (chosen for expression or design); colour symbolism; the use of colour by Zambian painters (e.g. Henry Tayali); painting with a chosen scheme.", "Learners paint one subject in optical colour and again in arbitrary colour.", "Using colour without a scheme.", "Paper 2 marks colour; Paper 1 short items."),
  e("2.3.1", "Painting", "Painting techniques and processes: brush strokes (wash, dry brush, impasto, stippling), spraying, splattering, sponging, glazing; types of view: bird's-eye, normal (eye level), frog's-eye and worm's-eye views; painting from a given theme.", "Learners make a sample board of six techniques, then paint a small picture using two of them.", "Overworking wet paint into mud; one flat colour everywhere.", "Paper 2 practical; Paper 1 terms."),
  e("2.4.1", "Types of Perspectives", "Perspective: the illusion of depth on a flat surface. Linear perspective: one-point (one vanishing point; looking straight down a road), two-point (two vanishing points; a building seen from a corner), three-point; the horizon line is the eye level, parallel lines meet at the vanishing point; aerial (atmospheric) perspective: distant things paler, bluer and less detailed; overlapping; diminishing size; position on the picture plane.", "Learners draw the corridor or road in one-point perspective and a box-shaped building in two-point perspective, marking the vanishing points.", "Vanishing points not on the eye level; lines that do not converge.", "Paper 1 (2025 picture study): overlapping perspective, define vanishing point and aerial perspective [2 each]; 'The ways of using art elements to show depth and distance is …' (perspective) [1]; two-point perspective."),
  th("2.5.1", "Imaginative composition", THEMES.imagination, "Form 2: themes on cross-cutting issues (climate change, gender, health, road safety)."),
  th("2.6.1", "Natural or man-made objects", THEMES.observation, "Form 2: pictures from nature (tree trunks, logs, twigs, a landscape)."),
  th("2.7.1", "Natural, Man made and Traditional Objects", THEMES.stillLife, "Form 2: household, natural and traditional objects together, in colour."),
  th("2.8.1", "Human Figure Drawing", THEMES.figure, "Form 2: studies of body parts (head, bust, torso, hands, feet) and proportion."),
  th("2.9.1", "Picture Making", THEMES.pictureMaking, "Form 2: frieze, montage, collage and mosaic."),
  th("2.9.2", "Appliqué and Stitchery", THEMES.textile, "Form 2: appliqué and stitchery on table cloths, cushions, wall hangings.", ["Applique", "Stitchery"]),
  th("2.9.3", "Weaving, Plaiting and Knotting", THEMES.weaving, "Form 2: weaving, plaiting and knotting with a variety of materials."),
  th("2.9.4", "Book Craft", THEMES.bookCraft, "Form 2: single-section binding and stapling."),
  th("2.9.5", "Pottery and Ceramics", THEMES.pottery, "Form 2: bisque, glaze and decoration; materials and tools; types of firing and kilns (traditional and modern)."),
  th("2.9.6", "Papier-mâché", THEMES.papierMache, "Form 2: toys, figurines, decorated bowls."),
  e("2.9.7", "General Crafts", "Making crafts from local and found materials: twig decorations, necklaces, bead work, bottle-top crafts, wire toys; finishing and presentation.", "Learners make one craft item for the school's craft corner and label its materials.", "Unsafe sharp edges; poor finishing.", "Short items."),
  th("2.10.1", "Computer Aided Design – CAD", THEMES.graphicDesign, "Form 2: lettering, logos, emblems and cards designed on a computer; qualities of computer designs.", ["Computer Aided Design", "CAD"]),
  th("2.10.2", "Lettering", THEMES.graphicDesign, "Form 2: different font types; calligraphy writing."),
  th("2.10.3", "Poster Design", THEMES.graphicDesign, "Form 2: posters on given themes (drug abuse, gender-based violence, environment); careers in poster design.", ["Posters"]),
  e("2.10.4", "Illustrations", "Illustration: a picture that explains or decorates a text: book and magazine illustration, editorial illustration, caricature (exaggerated features for humour), cartoon and comic strips, storyboards, technical illustration; careers: illustrator, cartoonist, comic artist.", "Learners illustrate a short Zambian folk tale in a four-frame comic strip.", "Illustrations that do not match the text.", "Paper 1 short items on types of illustration."),
  e("2.10.5", "Cover Designing", "Cover design for books, magazines and records: title lettering, author or artist's name, an image that shows the content, layout, colour, the spine and back cover; elements and principles applied.", "Learners design a cover for a book they have read in English or a Zambian language.", "Lettering that is hard to read over the picture.", "Paper 2 design on paper option; Paper 1 short items."),
  th("2.11.1", "Modelling", THEMES.sculpture, "Form 2: modelling free-standing sculptures (a human figure, a head, an animal) in clay."),
  th("2.11.2", "Relief Sculpture", THEMES.sculpture, "Form 2: relief sculptures (wall plaques, coins, medals)."),
  th("2.11.3", "Construction", THEMES.sculpture, "Form 2: constructing toy cars and sculptures from assorted materials."),
  th("2.11.4", "Carving", THEMES.sculpture, "Form 2: woodcarving techniques; stools, toys, spoons."),
  th("2.12.1", "Art Appreciation", THEMES.entrepreneurship, "Form 2: appreciating art through field projects, study tours and annual exhibitions in galleries, studios and schools."),
  // ── Form 3 ─────────────────────────────────────────────────────────────
  e("3.1.1", "Types of African Art", "African art: rock painting and engraving, sculpture (wood, bronze, terracotta, stone), masks, textiles (kente of Ghana, mud cloth of Mali, Zambian chitenge), pottery, body art, architecture; styles differ by region (West, Central, East, Southern Africa); functions: ritual, ceremony, status, everyday use.", "A map of Africa with one art form placed on each region, with its function.", "Treating African art as one style.", "Paper 1 short items and Section C comparisons."),
  e("3.1.2", "Sculpture materials", "Sculpture materials: stone (soapstone, granite, marble), wood (hard and soft), metal (bronze, iron, copper, brass), clay and terracotta, ivory (no longer used), found materials; qualities and tools for each.", "Learners test small samples of soapstone, soft wood and clay and record how each can be worked.", "Choosing materials that are protected or unsafe.", "Paper 1: 'Mention any one material used for sculpture' [1]."),
  e("3.1.3", "Crafts", "African crafts: beadwork, bangles, metal ingots and copper crosses, basketry, weaving, leather work, jewellery.", "Learners make an African-style craft (a bangle or beaded item) after studying examples.", "Copying a craft without knowing its origin.", "Short items."),
  e("3.1.4", "Traditional Sculptures from Africa", "Traditional African sculpture: Benin bronzes and Ife heads (Nigeria), Nok terracottas, Makonde carvings (Tanzania, Mozambique), Shona stone sculpture (Zimbabwe), Chokwe and Makishi masks; features: simplified, exaggerated forms, symbolism.", "Learners construct a small sculpture in the style of one tradition and explain its features.", "Making a realistic portrait and calling it traditional style.", "Paper 1 short items and Section C."),
  th("3.2.1", "Composition in colour", THEMES.imagination, "Form 3: compositions in colour on themes such as festivals, traditional dances and cross-cutting issues."),
  th("3.3.1", "Drawing or painting natural objects", THEMES.observation, "Form 3: showing the structure of natural objects (shells, bones, seed pods, plants)."),
  th("3.3.2", "Drawing or painting man-made objects", THEMES.observation, "Form 3: man-made objects (shoes, tools, machines) drawn to show their construction."),
  th("3.3.3", "Drawing or painting Rural / Urban setting", THEMES.observation, "Form 3: rural and urban settings in perspective (a village, a market, a street)."),
  th("3.4.1", "Drawing or painting natural objects", THEMES.stillLife, "Form 3: still life of natural objects (bones, gourds, fruit, vegetables)."),
  th("3.4.2", "Drawing or painting Man-Made objects", THEMES.stillLife, "Form 3: still life of man-made objects (parts of simple machines, bottles, tools)."),
  th("3.4.3", "Drawing /painting Traditional objects", THEMES.stillLife, "Form 3: still life of traditional objects (baskets, pots, stools, drums)."),
  th("3.5.1", "Human Figure", THEMES.figure, "Form 3: complete figures, seated and standing, in a setting."),
  th("3.6.1", "Textile Design", THEMES.textile, "Form 3: fabric printing (block, stencil, screen) of motifs for textile production."),
  th("3.6.2", "Picture making", THEMES.pictureMaking, "Form 3: modern and local forms of collage."),
  th("3.6.3", "Papier-mâché", THEMES.papierMache, "Form 3: puppets and masks."),
  th("3.6.4", "Fabric work", THEMES.textile, "Form 3: batik works for different uses.", ["Batik"]),
  th("3.6.5", "Weaving", THEMES.weaving, "Form 3: traditional and modern woven works (mats, curtains, carpets, dresses)."),
  th("3.6.6", "Book Craft", THEMES.bookCraft, "Form 3: multi-section binding by stitching."),
  e("3.6.7", "Ornaments", "Jewellery and ornaments: necklaces, bangles, earrings, brooches, beads; materials: bone, metal (copper wire), paper beads, seeds, clay, plastic, glass beads; techniques: threading, wire bending and twisting, rolling paper beads, moulding.", "Learners make paper beads and design a necklace, costing it for sale.", "Weak fastenings; colours chosen at random.", "Short items; entrepreneurship links."),
  e("3.6.8", "Leather work", "Leather work: traditional uses (drums, shields, bags, clothing) and modern (shoes, belts, wallets, bags); tools: knife, punch, awl, needle, mallet, stamping tools; techniques: cutting, punching, stitching, tooling, dyeing.", "Learners make a small leather or leather-substitute item (a key holder) after a safety demonstration.", "Cutting without a template; unsafe knife use.", "Short items."),
  e("3.6.9", "Basketry", "Basketry: making baskets by coiling (Lozi baskets), twining, plaiting and wickerwork; local materials: grass, reeds, palm leaves, bark, sisal, makenge roots (dye); traditional and modern forms and uses; Western Province is famous for basketry.", "Learners make a small coiled basket with natural fibre and a dyed pattern.", "Uneven coils; loose stitching.", "Paper 1: 'Which province is most famous for its basketry?' (Western) [1]."),
  th("3.7.1", "Logo Design", THEMES.graphicDesign, "Form 3: kinds of logos (symbol, wordmark, combination); their purpose; the design process from brief to final."),
  th("3.7.2", "Emblem", THEMES.graphicDesign, "Form 3: emblems and their functions (identity of schools, clubs, institutions)."),
  th("3.7.3", "Cards", THEMES.graphicDesign, "Form 3: cards for occasions (birthday, Valentine's, wedding, condolence); single and folded cards."),
  th("3.7.4", "Posters", THEMES.graphicDesign, "Form 3: posters on different themes (adverts, campaigns, events); the design process."),
  e("3.7.5", "Mural designs", "Murals: large paintings or designs on walls (indoor and outdoor); the design process: theme, scaled design on paper, grid enlargement onto the wall, preparation of the surface, painting; careers in mural design and sign writing.", "The class designs a mural for a school wall in groups, enlarging the design with a grid.", "Not scaling the design; paint unsuited to outdoor walls.", "Short items; Paper 2 design option."),
  e("3.7.6", "Package design", "Packaging: protects, contains, informs and sells a product; parts: the net (development) of the box, the brand name, logo, product picture, information (contents, mass, ingredients, maker), colour; the design process.", "Learners design and make a box for a local product (honey, groundnuts, a craft) from a drawn net.", "Nets that do not fold into a box; missing product information.", "Short items; Paper 2 design option."),
  e("3.7.7", "Product model design", "Product model design: designing objects (toys, cars, tools, furniture) to solve a problem, then making a scale model from card, wood or clay; qualities: function, form, materials, cost, safety.", "Learners identify a problem at school and design and model a product that solves it.", "A model with no stated problem or user.", "Short items."),
  e("3.8.1", "Photography", "Photography: kinds (portrait, landscape, still life, street, documentary, lifestyle, posed and traditional); composition (rule of thirds, framing, viewpoint, leading lines), lighting, focus; photomontage; with a camera or phone.", "Learners take three photographs of the school on a theme using the rule of thirds and choose the best for a class display.", "Subject always in the centre; photographing against the light.", "Short items."),
  e("3.8.2", "Filming", "Filming (motion pictures): the history of film, kinds (documentary, drama, nature, social scenes, creative filming), storyboard, shots (wide, medium, close-up), camera movement, editing, sound.", "Groups plan a one-minute film on a school issue with a storyboard and film it on a phone.", "Shooting with no storyboard; shaky footage.", "Short items."),
  th("3.9.1", "Sculptures", THEMES.sculpture, "Form 3: sculpture techniques and African working styles (North, East, South, Central); sculptures in wood, metal, plaster of Paris and cement."),
  th("3.10.1", "Creative Art projects", THEMES.entrepreneurship, "Form 3: creative projects from reused and recycled materials; marketing skills (negotiation, advertising); organising an annual exhibition."),
  // ── Form 4 ─────────────────────────────────────────────────────────────
  e("4.1.1", "Careers in Art", "Careers in art (art teacher, art administrator, curator, designer, illustrator, animator, architect, photographer, potter); a portfolio: a collection of the artist's best work samples and models, organised and presented to apply for college, a job or a commission.", "Each learner assembles a portfolio of eight best pieces with a short statement on each.", "Including unfinished or damaged work; no labels or dates.", "School-based assessment (portfolio)."),
  e("4.1.2", "Importance of Visual Arts", "The importance of visual arts to the economy and society: jobs and income, tourism, cultural identity, communication and education, decoration, recording history; exhibiting work in schools, galleries and exhibitions.", "Learners prepare a class exhibition with labels explaining each work's importance.", "Listing importance without examples.", "Paper 1 Section C: how art reduces unemployment (2025) [3]."),
  e("4.2.1", "Famous movements", "Movements in Western art: Gothic (about 1150–1500: cathedrals with pointed arches, ribbed vaults, flying buttresses, tall spires, stained-glass windows; Giotto), the Renaissance ('rebirth', 14th–16th centuries: realism, linear perspective, anatomy; Leonardo da Vinci, Michelangelo, Raphael, Botticelli), Impressionism (late 19th century: light and colour outdoors; Monet, Renoir, Degas), Post-Impressionism (Van Gogh, Cézanne, Gauguin; Seurat's pointillism), Cubism (Picasso, Braque), Surrealism (Dalí), Pop Art (Warhol).", "Groups make a timeline poster of the movements with one feature and one artist each.", "Mixing up the periods and their artists.", "Paper 1: 'Which period has a French name meaning re-birth?' (the Renaissance) [1]; 'the movement that came after Impressionism' (Post-Impressionism) [1]; 2025: pointed arches and the Gothic period [1 each]."),
  e("4.2.2", "Conceptual Art", "Conceptual art: the idea matters more than the finished object; it may use found objects, text, performance or instructions; examples: Marcel Duchamp's 'Fountain' (1917), Yoko Ono's instruction pieces, Joseph Kosuth's 'One and Three Chairs'.", "Learners plan a conceptual artwork on an issue and present the idea in a short statement and sketch.", "Thinking conceptual art needs no planning.", "Short items."),
  th("4.3.1", "Imaginative Composition", THEMES.imagination, "Form 4: imaginative pictures on different themes, to examination standard."),
  th("4.4.1", "Natural Objects", THEMES.observation, "Form 4: natural objects (flowers, plants, animals) drawn and painted to examination standard."),
  th("4.4.2", "Urban Settings", THEMES.observation, "Form 4: urban settings (buildings, streets, markets) in two-point perspective."),
  th("4.4.3", "Rural Settings", THEMES.observation, "Form 4: rural settings (chickens, huts, granaries, fields)."),
  th("4.5.1", "Natural Objects", THEMES.stillLife, "Form 4: natural objects (vegetables, fruit, gourds) to examination standard."),
  th("4.5.2", "Man-Made Objects", THEMES.stillLife, "Form 4: man-made objects (utensils, tools, containers)."),
  th("4.5.3", "Traditional Objects", THEMES.stillLife, "Form 4: traditional objects (stools, pots, baskets, drums)."),
  th("4.6.1", "Human figures", THEMES.figure, "Form 4: human figures in action using different techniques and media."),
  th("4.7.1", "Print making", THEMES.printmaking, "Form 4: relief, intaglio, planographic and stencil methods.", ["Printmaking"]),
  e("4.7.2", "Masks", "Masks: worn or displayed for ceremonies, initiation, entertainment and protection (Makishi of North-Western Province, recognised by UNESCO; Nyau of the Chewa); made from wood, papier-mâché, bark, cloth, plastic, metal and found materials; features exaggerated for expression.", "Learners design and make a mask from papier-mâché or found materials and explain its meaning.", "Copying a sacred mask without respect for its meaning; weak attachment for wearing.", "Short items; Section C descriptions."),
  e("4.7.3", "Mobiles and stabiles", "A mobile: a hanging sculpture of balanced parts that move in the air (Alexander Calder); a stabile: a standing, stationary abstract sculpture; materials: wire, card, wood, found objects; balance is the key.", "Learners build a mobile from wire and card shapes of a theme and balance it.", "Parts that do not balance; shapes too heavy.", "Paper 1: 'Define a mobile in Art and Design' [1]."),
  th("4.7.4", "Ceramics", THEMES.pottery, "Form 4: techniques in pottery and ceramics; ingredients of glaze; job opportunities in ceramics."),
  th("4.8.1", "Calligraphy", THEMES.graphicDesign, "Form 4: calligraphy tools (calligraphy pen, reed, brush, ink) and fonts."),
  th("4.8.2", "Logo Designing", THEMES.graphicDesign, "Form 4: logos for associations and companies, by hand and on the computer."),
  th("4.8.3", "Emblem", THEMES.graphicDesign, "Form 4: emblems for universities, colleges, clubs."),
  th("4.8.4", "Badges", THEMES.graphicDesign, "Form 4: school and association badges."),
  th("4.8.5", "Cards", THEMES.graphicDesign, "Form 4: post cards and business cards."),
  th("4.8.6", "Posters", THEMES.graphicDesign, "Form 4: informative, advertising and campaign posters to examination standard."),
  e("4.9.1", "Introduction to Animation", "Animation: the illusion of movement from a sequence of still pictures (frames) shown quickly (about 12–24 frames a second); kinds: traditional hand-drawn, flip book, stop-motion (clay or objects photographed in small moves), 2D and 3D computer animation; the storyboard plans it.", "Learners make a 12-page flip book of a simple action, then a short stop-motion clip on a phone.", "Moves between frames too big, so the action jerks.", "Short items."),
  th("4.10.1", "Sculpture in the round", THEMES.sculpture, "Form 4: free-standing sculptures (human figure, head, animal) in clay, cement and recycled materials."),
  e("4.10.2", "Installation and Casting", "Installation art: a work arranged in a space that the viewer moves through or around; casting: making a mould (clay, plaster, rubber) and pouring in plaster of Paris, cement, resin or metal (the lost-wax method for bronze), then removing and finishing the cast.", "Learners cast a hand or a small object in plaster of Paris from a clay mould.", "No release agent so the cast sticks; air bubbles.", "Short items."),
  th("4.11.1", "Value Addition", THEMES.entrepreneurship, "Form 4: costing artworks, marketing, and adding value (framing, packaging, branding, finishing)."),
];

/** How ECZ sets Art and Design, from 13 papers 2016–2025. */
export const HOW_ECZ_SETS_ART = `HOW ECZ SETS ART AND DESIGN (from 13 papers, 2016–2025; subject 6010):
- Paper 1 (theory, written): Section A: 15 to 20 short questions [1–2 marks each]: definitions ("Define collage"), names ("the tool for applying wax in batik"), completions ("A special image representing a business is known as …"), "Give two …" lists, from every area: elements and principles, colour, shading, perspective, crafts, pottery, textiles, graphic design and CAD, Zambian and world art history, careers. Section B: a PICTURE STUDY: a printed drawing or picture (e.g. a landscape with pots, a post and hills) with parts lettered A–E, then 5 or 6 parts: name the perspective or shading shown, identify foreground and background by letter, name elements of art seen, define terms. Section C (or in older papers Section B): longer structured questions [10 each], usually with a choice: "Write the characteristics of …", "Briefly define the following methods of printmaking", "Describe how to make a coil pot", entrepreneurship in art.
- Paper 2 (practical, studio): ONE subject chosen from five categories: still life (2017: a half pan of buns on a low table), drawing from observation (indoors: a cow's tooth, a dry leaf, a hand holding a stone; out of doors: a dilapidated building, a path to a garden, a tuck shop), drawing from a living person (a person seated on a traditional stool), imaginative composition ("Waiting room"), design on paper (a repeated pattern for wrapping paper for a kitchen party; posters, logos, cards). The candidate works on one side of the sheet (A2 or A3), in any suitable medium, in the time given; work may be larger than life size.
- Paper 2 is marked by CRITERIA, not answers: composition and use of the sheet, observation and accuracy of drawing (proportion, perspective), tone and light, use of colour, handling of the medium, interpretation of the theme or brief (design: the repeat, the message, the lettering), and finish.`;

const RULES: Record<string, string> = {
  lessonPlan: `HOW TO PLAN AN ART AND DESIGN LESSON (follow these inside the lesson plan layout; the CDC teaching modules work this way):
- Learning environment set-up: say where the lesson happens (the art room, outdoors for observation, a local craftsperson's workshop) and what is laid out (objects, materials, examples of artworks or pictures of them).
- Introduction: show and discuss real examples (Zambian works and crafts first), or a problem to solve.
- Lesson Development: a DEMONSTRATION by the teacher of the technique, step by step (the facts in the entry's KNOW line), then the learners EXPERIMENT and then MAKE; tips for the teacher at each stage; tool safety (knives, chisels, hot wax, kilns, dyes).
- At least one Activity row is the entry's ACTIVITY, with what each learner produces.
- Teaching and Learning Materials: the actual tools and materials (pencils of different grades, paper sizes, paints, clay, fibres, found materials), and examples.
- Assessment: by CRITERIA, as the modules do: technical skill, creativity and originality, communication of the theme, use of elements and principles, overall visual impact; a short gallery walk or critique.
- Practical lessons need time: plan double periods and say what is finished in a later lesson (drying, firing, dyeing).`,
  homework: `ART AND DESIGN HOMEWORK (the ## Homework section of the lesson plan):
- A practical task (a sketchbook study, collecting materials, a design worked up from the lesson) with what to bring and the criteria it will be marked by, OR three to five Paper 1 style short questions with marks.
- End with "**Answers / criteria (for the teacher):**".`,
  schemeOfWork: `ART AND DESIGN SCHEME OF WORK:
- Keep the syllabus order, but give drawing and painting topics (still life, observation, imagination, figure) regular practice every term, since Paper 2 tests one of them; crafts that need drying or firing are planned over several weeks.
- Use local materials and local craftspeople; plan one exhibition a year (the syllabus asks for it) and build each learner's portfolio for school-based assessment.`,
  assessment: `ART AND DESIGN TESTS:
- A THEORY test follows Paper 1 (short answers, a picture study, longer structured questions). A PRACTICAL test follows Paper 2 (a choice of subjects, one to be done, marked by criteria). Follow the layout in the ECZ style.
- Every short answer must have one clear right answer (and acceptable alternatives) in the key; a picture study shows a figure that really contains what the questions ask about.
- A practical paper's key is a MARKING GRID: criteria with marks that add up to the total, each with mark bands (excellent, good, fair, weak) describing what earns the marks.`,
  learnerNotes: `ART AND DESIGN LEARNER NOTES:
- Explain each technique step by step, with the tools and materials, safety, and a labelled diagram or sketch where it helps (a colour wheel table, a tonal scale, a perspective diagram).
- Name Zambian examples (artists, crafts, places) beside world ones.
- A "Try it" box (the entry's ACTIVITY), a "Watch out" box (its MISTAKES) and an "In the exam" box (its EXAM line).`,
  recordOfWork: "",
};

export const isArtDesign = (subject?: string) => /\bart\b|art\s*(?:and|&)\s*design|fine\s*art/i.test(subject ?? "") && !/musical|language|martial/i.test(subject ?? "");

export const ART_DESIGN_GUIDE = makeGuide<StudyEntry>({
  label: "ART AND DESIGN",
  forWhat: "O Level Art and Design",
  entries: ART_DESIGN_ENTRIES,
  is: isArtDesign,
  papers: HOW_ECZ_SETS_ART,
  rules: RULES,
  ...studyFormat,
});
