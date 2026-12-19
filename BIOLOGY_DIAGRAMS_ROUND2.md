# Biology diagrams, round 2 (Dec 2026)

All 42 Biology drawings were rendered and judged against how ECZ draws them, weighted by how often ECZ
papers and our teachers use each one. This round fixes the weakest of the most-used drawings and adds the
two figures ECZ uses that the app could not draw at all.

| Drawing | File | What changed |
|---|---|---|
| Half flower (insect-pollinated) | `render/scenes/plants.ts` | Redrawn: a cup of curved petals with veins, back petals behind, nectaries at the petal bases, two-lobed anthers on curving filaments, the carpel cut to show ovules on the placenta, a lobed stigma, small curled sepals, and a bract on the stalk. Every part's pointer lands on the part. |
| Endocrine glands | `render/scenes/human2.ts` | Redrawn: a clean body outline, with the brain, windpipe, kidneys, stomach and uterus drawn faintly for position. The glands are solid: the pituitary under the brain, the thyroid's two lobes across the windpipe, adrenal caps on the kidneys, the lobed pancreas under the stomach, ovaries beside the uterus or testes in the scrotum. |
| Alimentary canal | `render/scenes/human1.ts` | Redrawn as ECZ shows it: the liver over the stomach, the gall bladder and bile duct, the duodenum curling round the head of the pancreas, the small intestine coiled inside the large-intestine frame, the appendix off the caecum, then the rectum and anus. A simple face at the top shows the mouth and salivary glands. Stippled organs have a white base, so nothing shows through. |
| Neurone (motor and sensory) | `render/scenes/human2.ts` | Redrawn larger: a cell body with a nucleus and nucleolus, branching dendrites, and myelin (Schwann cells with nuclei) broken by nodes of Ranvier. The motor version ends in motor end plates on a striated muscle fibre; the sensory version has the cell body on a side branch. |
| **New: Rhizopus** | `render/scenes/fungi.ts` (new) | Bread mould on bread: sporangia full of spores round a domed columella on sporangiophores, stolons arching between nodes, and branched rhizoids in the bread. Variant `burst` shows spores scattering. |
| **New: jaws and teeth** | `render/scenes/fungi.ts` (new) | Side view of the skull and mandible (body, ramus, jaw joint) closed on a bite line. Variant `herbivore`: incisors biting on a horny pad, the diastema, ridged grinding cheek teeth. Variant `carnivore`: long canines, sharp premolars, the two-cusped carnassial. |

Also changed:

- Both `sceneCatalog.ts` copies (client and server, still identical): `rhizopus` and `mammal-teeth` with
  their parts, and the answers the marking key gives.
- `render/scene.ts`: the two new drawers, and Rhizopus added to the diagrams that may be mirrored.
- `ai-server/src/services/generation/figures.ts`: the two scenes are offered to Biology papers, with when
  ECZ uses them.
- The heart and microscope from round 1 are unchanged.

Checks: the six redrawn or new drawings are the only ones whose output changed. Both projects type-check,
and all 199 server tests pass.

## Next

- Biology: the synovial joint, vertebra and root-hair cell are the next weakest. Still to add: fish gills,
  a spinal cord in section, a grass (wind-pollinated) flower in detail, the stages from fertilisation to
  foetus, and an arthropod limb.
- Then the Geography maps, then Mathematics.
