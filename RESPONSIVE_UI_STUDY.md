# Responsive UI study: the AI Tools pages on phones

November 2026. What the big design systems (Google Material 3, Apple's Human
Interface Guidelines, GitHub Primer, eBay Playbook, Chrome's web guidance and
W3C WCAG 2.2) do to make screens fit small devices, what the AI Tools pages
already did, and what was changed. Each technique says **where** in the code
it lives, so it can be reused on other pages.

## How the pages were checked

A test page (not part of the app) rendered the real AI Tools screens with
made-up data: the tools list, the Scheme of Work form, a generated English
scheme (9 columns, one row per lesson), a lesson plan, the eFile and the
"How did the lesson go?" dialog. A headless Chrome took screenshots and
measured them at 320, 360 and 390 px (phones), 780 × 360 (a phone held
sideways), 768 px (tablet) and 1280 px (laptop), and listed:

- anything wider than the screen (none: the pages were already good here);
- every button or link smaller than 40 px on a touch screen.

## What was already done well (kept)

| Technique | Where |
|---|---|
| `100dvh` instead of `100vh`, so the address bar never hides the bottom of the page | `components/DashboardLayout.tsx` |
| Form boxes with 16 px text on phones, so iPhones don't zoom in when a box is tapped | `components/ai/ui.tsx` (`control`) |
| Dialogs no taller than `92dvh` and scrolling inside | the AI dialogs |
| `overscroll-behavior: contain` on the page area, so scrolling doesn't drag the whole app | `DashboardLayout.tsx` (`main`) |
| Animations switched off for people who ask for less motion (`prefers-reduced-motion`) | `GenerationStage.tsx`, `figures/drawAnimation.ts` |
| Mobile-first layout: one column on phones, two from `lg` | the AI pages |

## The techniques, and where they are applied now

### 1. Container queries: follow the space the component has, not the screen

*Chrome's modern web guidance; all major browsers since 2023.* A media query
asks "how wide is the screen?". A container query asks "how wide is the box
I am in?". The document sheet beside the menu on a tablet is narrow even
though the screen is not.

- `.doc-paper` is a size container (`container: doc / inline-size`), and the
  table rules below use `@container doc (max-width: 599px)`.
- Proof it matters: a phone held sideways is 780 px wide, but beside the menu
  the sheet is only about 396 px wide. A media query would have shown the
  squashed 9-column table; the container query shows cards.
- Where: `DOC_CSS` in `components/ai/DocumentPaper.tsx` (the `@media screen` block).

### 2. Wide tables become cards (the "stacked rows" pattern)

*Chrome's responsive-table guide; Nielsen Norman and Morningstar's design
system describe the same choice.* A 9-column scheme of work on a 300 px sheet
showed three columns, rows about 230 px tall, and no hint that six more
columns were off to the right.

- On a narrow sheet, every table with 4 or more columns shows each row as a
  card. Each cell is labelled with its column heading, which comes from a
  `data-label` attribute (`Markdown.tsx`) shown by CSS
  (`td::before { content: attr(data-label) }`).
- The first cell (Week, or Stage in a lesson plan) is the card's heading.
  Empty cells are hidden, so an assessment week is a short card.
- Screen only: printing, PDF and Word always get the real table (checked:
  in print, a row is still `table-row`).
- Where: `components/ai/Markdown.tsx` (labels), `DOC_CSS` (cards).

### 3. "Table as printed", with the first column pinned and scroll shadows

*NN/g's first recommendation for comparison tables; Bootstrap and Morningstar
use the same pinned column.* Sometimes a teacher wants to see the real layout.

- A **Cards / Table as printed** switch above the sheet (`TableViewSwitch`).
  It shows only while the sheet is narrow (also a container query, on
  `.doc-view-wrap`) and only when the document has a wide table
  (`hasWideTable`).
- In table view the Week column stays pinned (`position: sticky; left: 0`).
  Shadows at the edges show there is more to scroll: the "scroll shadow"
  backgrounds with `background-attachment: local`. Tables of 7 or more columns
  get 1400 px of width, so rows stay short.
- Where: `components/ai/DocumentPaper.tsx`.

### 4. Touch targets of 44 px, sized for the finger, not for the screen width

*Apple HIG: 44 pt. Material: 48 dp. WCAG 2.2: 24 px minimum (2.5.8), 44 px
enhanced (2.5.5).* Many buttons were 36 px (`h-9`) or 32 px (`h-8`), and text
links were 20 px tall.

- New Tailwind variant **`touch:`** = `@media (pointer: coarse)`: the main
  pointer is a finger. Big-tech systems size by input type, so a touchscreen
  laptop gets big targets and a desktop with a mouse keeps compact ones.
  `tailwind.config.ts` (the plugin at the bottom).
- Buttons: `h-9 touch:h-11` (36 → 44 px) on the Print / Word / Copy / PDF
  buttons, the class and subject chips (`ChipGroup`), the number steppers,
  tabs, eFile entry buttons, the menu buttons and the dialogs' close (×).
- Text links (Back to …, AI Tools, Open eFile) keep their look but get an
  invisible bigger tap area: an `::after` box 12 px bigger above and below
  (`touch:after:-inset-y-3`). Native apps call this "hit slop".
- Result: on a phone, small targets per page went from 6–8 to none that
  matter (the measurement still shows the text links at 20 px because their
  larger area is the invisible `::after`).

### 5. Toolbars that fit one row on a phone, and wrap instead of spilling

The pinned PDF / Print / Word / Copy bar was `shrink-0`, so it could not wrap:
the Copy button stuck out of the bar by 9 px at 360 px (by more at 320 px).

- The group may now wrap (`min-w-0 flex-wrap`). On phones the buttons share
  the row (`max-sm:flex-1`) with slightly less padding, so all four fit on
  one row at 360 and 390 px; at 320 px Copy moves neatly to a second row.
- Where: `pages/teacher/ai/EFileDocument.tsx`, `pages/teacher/ai/AiFeature.tsx`,
  `DocumentActions` in `DocumentPaper.tsx`.

### 6. Short screens (phone held sideways): don't pin toolbars

*Material 3 window size classes classify height separately: under 480 dp is
"compact height", where pinned bars take too much of the screen.*

- New Tailwind variant **`short:`** = `@media (max-height: 500px)`. The pinned
  document toolbars and the pinned form use `short:static`, so they scroll
  away instead of covering half the page.
- Where: `tailwind.config.ts`, `AiFeature.tsx`, `EFileDocument.tsx`.

### 7. Dialogs become bottom sheets on phones

*GitHub Primer: "center aligned Dialog becomes a bottom sheet on narrow
viewport"; eBay Playbook: on small screen web, dialogs are bottom-aligned;
Material: modal bottom sheets are a mobile component.*

- `BOTTOM_SHEET` in `components/ai/ui.tsx`: under 640 px a dialog is full
  width, anchored to the bottom edge (in thumb reach), with rounded top
  corners, and slides up from the bottom. From 640 px up it stays a centred
  dialog. Its close (×) gets a 44 px target on touch screens.
- Used by: the lesson evaluation, scan, figure library and eFile entry
  dialogs. The evaluation dialog's pinned footer keeps clear of the iPhone
  home bar (`env(safe-area-inset-bottom)`).
- The shared `components/ui/dialog.tsx` is unchanged, so other pages keep
  their dialogs as they were.

### 8. The right keyboard

*iOS and Android pick the on-screen keyboard from `inputmode` and the Enter
key's label from `enterkeyhint`.*

- Number boxes on the AI forms: `inputMode="numeric"` (number pad) and
  `enterKeyHint="next"`. Where: `AiFeature.tsx`, `EFile.tsx` (lessons per week).

### 9. Text that wraps well on narrow screens

*Chrome guidance: `text-wrap: balance` for headings, `pretty` for paragraphs.*

- Page and card headings: `text-balance` (no single word left alone on the
  last line). Descriptions and document paragraphs: `text-pretty`.
- Where: `components/ai/ui.tsx`, `DOC_CSS`.

### 10. More of the screen for the document

On phones the sheet's side padding went from 16 to 14 px and its top and
bottom from 24 to 20 px (`DocumentPaper.tsx`), giving the text a little more room.

## Not done, and why

- `viewport-fit=cover` in `index.html` (draw under the iPhone notch): it
  changes every page of the app, and the header would then need notch
  padding. Without it, `env(safe-area-inset-*)` is simply 0 and the browser
  keeps content clear by itself.
- The shared `dialog.tsx` and the rest of the app: only the AI Tools pages
  were in scope. Two buttons in `DashboardLayout.tsx` (the menu open and
  close buttons) were included because every AI page uses them; the close
  button also got a label for screen readers.
- Real devices: everything above was checked in Chrome's phone emulation,
  not on a physical iPhone or Android phone.

## Sources

- Chrome for Developers, Modern web guidance: [Responsive design](https://developer.chrome.com/docs/modern-web-guidance/guides/css/responsive-design), [Responsive tables](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-atoms/responsive-table), [Adapt to the form factor](https://developer.chrome.com/docs/modern-web-guidance/guides/user-experience/form-factor-adaptation)
- Android Developers (Material 3): [Window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/window-size-classes)
- W3C: [WCAG 2.2 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [Target Size (Enhanced)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced)
- GitHub Primer: [Dialog guidelines](https://primer-docs-preview.github.com/product/components/dialog/guidelines)
- eBay Playbook: [Dialog](https://playbook.ebay.com/design-system/components/dialog)
- Material Design: [Bottom sheets](https://material.io/components/sheets-bottom)
- Morningstar Design System: [Responsive data tables](https://designsystem.morningstar.com/legacy/v/2.29.0/ux-patterns/responsive-data-tables.html)
