# UI design notes (handoff)

One page for a developer or designer picking up the FlightRewards Lab UI. Everything here is in `frontend/src/styles.css` (one plain CSS file, no library) and the components listed below. Data is fictional.

## Tokens (CSS variables in `:root`)
| Token | Value | Use |
|---|---|---|
| `--ink` | #17203a | main text, header background |
| `--muted` | #5d6880 | labels, secondary text, greyed (paused) rows |
| `--bg` / `--surface` | #f3f5fa / #ffffff | page (with a faint 32 px grid) / cards (plain white) |
| `--border` | #dfe4ee | card, input and table lines |
| `--primary` / `--primary-dark` / `--primary-soft` | #2f4fd8 / #233db0 / #e8edff | main buttons, links, business tag |
| `--gold` / `--gold-ring` / `--gold-text` | #e2b04a / #9a6a00 / #8a5a10 | F4 brand touch: header bar, logo and header focus ring (8.1:1 on the header) / focus ring on light areas (4.7:1 on white) / section labels (5.9:1 on white). Plain `--gold` on white is 2:1: never there. |
| `--mono` | built-in monospace stack | section labels (`01 · SEARCH`), nothing downloaded |
| `--danger` / `--danger-soft` | #c0392b / #fdecea | errors, delete |
| `--success` / `--success-soft` | #186b43 / #e3f5ec | "done" messages, active tag |
| `--radius` | 10px (inputs and buttons 8px) | cards, banners, tables |
| `--space` | 1rem | base gap |

Type: system font stack, body 1rem/1.5, card titles 1.25rem, labels 0.85rem 600 muted. Every text/background pair is at least 4.5:1, focus rings at least 3:1 (measured in F2, gold colours measured again in F4). Section labels are `aria-hidden`: decoration, the card's h2 names the section.

## Layout
- Content max 1100px, centred. Cards stacked with a 1.5rem gap: search → results → alerts.
- Forms: 4-column grid above 900px, 2 columns at 641–900px, 2 at phone width (the last lone field goes full width), 1 below 360px. The search button fills the 8th cell on desktop/tablet and is full width on phones.
- Tables become one card per row at ≤640px; each cell shows its column name from `data-label`.
- A table wider than its card scrolls inside the card, never the page (`main.container > * { min-width: 0 }`).

## Components and their states
| Component | States |
|---|---|
| `SearchResults` | idle (hint) · loading (5 pulsing bars, static if reduced motion) · invalid (red banner + red fields) · failed (red banner + Try again) · empty (icon + advice) · results (count, route line, pager only if >1 page, table) |
| `AlertList` row | active · paused (grey text, grey tags, blue Resume stands out) · asking "Delete?" (solid red Yes, delete + Cancel) |
| Alerts card | checking login (bar) · logged out (Login form) · loading list · list failed (+ Try again) · empty · list; green success banner after each change |
| Buttons | default (white) · `primary` (blue) · `danger` (red text) · `danger-solid` (red fill, final delete only) · `small` · disabled (55% opacity, no pointer) |
| `Field` | normal · error (red border + pale red fill + message "Label must…" under it) |

## Accessibility rules we follow
- Every input has a real `<label>`; errors are linked (`aria-invalid`, `aria-describedby`).
- Keyboard focus is moved on purpose: results heading after a page change, first invalid field after a 400, Cancel when a delete question opens (Escape = Cancel), the success message when the focused row disappeared. A ring shows only for keyboard users (`:focus-visible`).
- Screen readers get one short sentence per change (`aria-live`, `role="status"`), errors via `role="alert"`; row buttons are named with their route ("Edit MNL → SIN").
- "Skip to results" link on the first Tab.

## Critique (F3 review, 2026-12-09)
Fixed in F3:
- "Yes, delete / Cancel" wrapped onto two lines on desktop → shorter "Delete?" + no wrapping; route/date cells and headers no longer break mid-value.
- A wide alerts table made the whole page scroll sideways at 1024px → overflow kept inside the card; cell padding trimmed so it fits.
- No visible focus on the results heading after keyboard Next/Previous → ring for keyboard users only.
- One page of results still showed a pager with three disabled buttons → pager hidden.
- The search button sat alone on its own row with an empty cell beside it → it fills that cell (one row shorter).
- "Edit" briefly flashed red after cancelling a delete question → separate React keys for the two button groups.

Known, not fixed (worth a designer's eye):
- On phones the To dropdown cuts long names ("Singapore (SIN…"): the native select has little room in a 2-column row.
- Phone result cards are tall (7 lines per flight), so only ~2 flights fit on screen; a compact 2-line card would show more.
- The red "Some fields need fixing" banner in the results card stays until the next search, even after the field is corrected.
- A field error in the last search row makes that cell taller; the button aligns to its bottom, slightly below the select.
- No dark mode; no real screen reader test yet (NVDA/Narrator).
