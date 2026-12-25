# Physics and Chemistry drawings: audit and fixes (round 9)

I rendered fresh figures of every Physics and Chemistry type and checked them by eye:
- **Physics:** circuits, converging lens (including the magnifying-glass case), glass blocks, CRO, micrometer, vernier, transverse wave, lever, transformer, logic gates with truth table, motor, solenoid field, pulley systems.
- **Chemistry:** coded Periodic Table, shell diagrams, dot-and-cross, energy profile, chromatogram, displayed formulae (isomers and an ester reaction), particle boxes.

They read like textbook figures. Two faults were found and fixed:

| Figure | Fault | Fix (file) |
|---|---|---|
| Circuit voltmeters | The voltmeter's name ("V1") was printed on its own wire when the voltmeter spans a short part such as the battery. | The name now goes under the meter, or over it when the voltmeter is above the circuit, centred and clear of the wires (`client/components/ai/figures/render/circuit.ts`). |
| Pulley system | The effort arrow ran down beside the load box and ended on it, so the effort looked attached to the load. | The arrow ends above the load, with "effort … N" to its left. The drawing moved right to make room (`client/components/ai/figures/render/machine.ts`). |

See `physics drawing fixes.png` for both, with pulleys of 1 to 4 strands.

## Checks
All 26 test files (255 tests) pass. Client TypeScript is clean.

## To push
Run `push-physics-drawings.bat`, or `push-all-changes.bat`.
