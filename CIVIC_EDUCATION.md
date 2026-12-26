# Civic Education round

## What I read
- **26 past papers** (2016–2026): 18 Paper 1, 7 Paper 2, and the 2022 GCE paper, 914 questions in all.
  - Newer papers (from 2020/2023): Section A short answers or multiple choice, Section B structured questions on a stimulus, Section C 20-mark essays split [2]+[18], [10]+[10], [12]+[8].
  - Stimuli: short Zambian scenarios (52), lettered data tables, maps of Zambia and Africa, concept diagrams with lettered blanks (the International Bill of Rights, human-rights instruments by year, factors of poverty, components of the environment, types of elections), and pictures.
  - Topics, most asked first: economy and development, the legal system, gender and children, governance, corruption, culture, human rights, peace and conflict, citizenship, the constitution, elections.
- **A real Civic Education test** the system made on 26 December (Form 2, 50 marks).

## What was wrong in the real test
1. It added up to 57 marks, not 50: Section C carried 27 marks where 20 were asked, and Section B had 10 questions where 5 were asked.
2. The answer was in the question: "the council plans to spend K92 million" sat above "(b) Calculate the total planned spending".
3. The marking key's 4-mark parts said "brief explanation of why this matters ✓ (1)" instead of the explanation.
4. Multiple-choice options gave the answer away ("It changes every week", "School election", "Car / Food / Television / Jewellery").
5. The ten short answers were all "State two / Name two" (Knowledge level only).

## What changed
| File | Change |
|---|---|
| `generation/marksCheck.ts` | A section's closing "[Total: n marks]" line is read as the section's total, not the last question's. Before, this made the check report false errors, so the AI's repair could never count as an improvement. |
| `routes/teacher.ts` | When the marks still don't add up after the AI's repair, it tries once more on the best version (your finance changes kept). |
| `figures/giveaways.ts`, `figures/process.ts` | New `hideTextLeaks`. Once the server has worked out a figure's answers, a value the question asks learners to calculate (a total, balance, share, percentage, turnout, margin, profit) is taken out of the question's own words and replaced by "the amount shown in Figure n". The key is unchanged. |
| `generation/keyTasks.ts` | A new kind of key gap, for every subject: a marking point that names its development ("brief explanation of …") instead of giving it is rewritten with the explanation itself. |
| `generation/civicEducationGuide.ts` | New test rules: four REAL options of the same kind; ECZ-style short answers (short Zambian cases; at most a third of them "State two"); keep the teacher's sections and marks exactly; never write a value learners must work out; write key points in full. |
| `generation/figureBank/humanities.ts` | 13 new Civic Education kits, listed below. Each is filtered by its own topic words. |
| `generation/civicRound.spec.ts` (new) | Tests for all of the above. |

**The 13 new kits:**
- **Timelines with lettered blanks:** constitution making in Zambia (Chona 1972, Mvunga 1990, Mwanakatwe 1993, the 1996 amendment, Mung'omba 2003, the NCC 2007, the Silungwe Technical Committee 2011, the 2016 amendment), and international human-rights instruments (UDHR 1948, CERD 1965, the 1966 Covenants, CEDAW 1979, CAT 1984, CRC 1989, ICMW 1990, CRPD 2006).
- **Diagrams with lettered blanks:**
  - the International Bill of Rights;
  - categories of human rights;
  - components of the environment;
  - levels of biodiversity;
  - types of elections;
  - electoral systems (First Past the Post, 50% plus one, Proportional Representation, Mixed Member Proportional);
  - sources of law;
  - ways of acquiring Zambian citizenship (Articles 35–38);
  - forms of corruption;
  - factors of poverty;
  - institutions and their roles (ACC, HRC, ECZ, DEC, Public Protector, Legal Aid Board, VSU, ZRA, BoZ, CCPC, TI-Z, ZCTU).

## Checks
- On the real test, the marks check now reports exactly the four real problems, and the leak check fixes Q21 without touching the key.
- Each new kit passed the checker 50 times out of 50.
- All 27 test files (260 tests) pass. Server TypeScript is clean, merged with the finance changes made on your computer.

## To push
Run `push-civic-education-2.bat`, or `push-all-changes.bat`. Then restart the AI server.
