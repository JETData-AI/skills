# jet-ui-quality: Layout and density

> Part of the `jet-ui-quality` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Stated, not emergent

Five defects with one shape: a value left to be derived came out different in two
places. Say it once, explicitly, and the class disappears.

**Every single-line control is `height: var(--tap)`.** An input takes its height
from padding plus line-height; a flex select collapses to its `min-height`. Side
by side they land a few pixels apart, and a toolbar whose two controls disagree
reads as assembled rather than designed. Only a textarea grows.

**Hover is required on every interactive element**, not optional. A focus ring is
not a hover state. A control that does not answer the pointer reads as inert.

**A context flip restates every property its light-mode twin sets.** An
`.on-dark` rule carrying only `background` lets the light rule's near-black label
leak through, and hover produces a dark glyph on a pale wash. If the container
flips the context, it flips all of it.

**Declare `[hidden]{ display: none !important; }` once.** Any rule that sets
`display` outranks the user agent's `[hidden]`, so an element the code believes
it hid keeps rendering. A filter badge reading `0` when no filter is set is that
bug, and no static check will find it.

**`aria-modal="true"` is a claim, and the code has to make it true.** The
attribute tells a screen reader the rest of the page is gone. Writing it on a
`div` changes nothing else: focus stays on the opener, Tab walks straight back
out into the page behind, and the reader is now being told something false. Set
`inert` on the app shell, move focus to the first control inside, and restore it
to whatever opened the overlay, which is not always the same control.

```js
function open(el) {
  opener = document.activeElement;          // not a fixed id: it can be opened from more than one place
  shell.inert = true;
  el.hidden = false;
  el.querySelector('button, input, select, textarea')?.focus();
}
function close(el) {
  shell.inert = false;
  el.hidden = true;
  (opener && document.contains(opener) ? opener : fallback).focus();
}
```

`inert` and not a keydown handler: it stops the pointer and the caret too, which
a key handler never sees.

**Two `position: sticky` layers must not share `top: 0`.** They do not stack,
they cover each other. The second clears the first:

```css
.hdr{ position: sticky; top: 0; z-index: calc(var(--z-sticky) + 1); }
.bar{ position: sticky; top: calc(var(--hdr-h) + var(--safe-top)); z-index: var(--z-sticky); }
```

## Density: how much screen one thing may cost

An interface with no density target drifts loose, because nothing pushes back on
adding a line. These are the numbers.

| Thing | Height | Notes |
|---|---|---|
| A list or table row | **44 to 52px** | One line of content. `--tap` is the floor |
| A card in a grid or column | **at most 3 lines**, under 96px | Title, one meta row, nothing else |
| A card's meta row | **one line that never wraps** | If it wraps, it holds too much |
| A stat or summary tile | **one line** | Figure and label side by side, not stacked |
| A chart card | **220 to 320px** including its title | Below 180px a trend is unreadable |
| Rows visible at 900px tall | **at least 8** | Fewer means the list is not a list |

Measured on a real board before these numbers existed: cards ran 77 to 129px,
one card cost 14% of the viewport, and the meta row wrapped. It was correct and
it read as unfinished.

**Where these numbers came from.** Row height and card lines are taken from what
a scannable list needs and match the common product convention, and they held up:
a dashboard built to them measured 48px rows and read well. The type-size count
is still a starting point. Calibrate against the reference you named in Step 0
and adjust with a note saying what you measured. A budget nobody can hit gets
ignored, which is worse than having none, so these are meant to be argued with
using measurements rather than opinions.

**One that was wrong and is now removed:** a single cap on colours per screen.
Two dashboards measured 9 and 14, and the richer one was better. The count was
never the thing that mattered; consistency of meaning was. See the colour budget
in `jet-brand`.

**A card is a summary, not a record.** Everything that does not help the user
choose which one to open belongs in the detail, not on the card. Three lines is
not a style choice, it is what keeps a column scannable.

## A table on a phone is not a table with a scrollbar

The board rule above has a table-shaped twin, and it is easier to miss because
nothing looks broken. Give a table `min-width: 760px` inside a wrapper with
`overflow-x: auto` and every check passes: the page does not scroll sideways, no
element overflows, no target shrinks. On a 320px phone that is a list two and a
half screens wide, and the reader has to scroll right to read a row and left to
find out which row it was.

**Horizontal scroll is only acceptable when the identifying column stays put.**
Scrolling away the one cell that says which record you are looking at is what
turns a wide table from dense into unusable. So a table wider than its viewport
takes one of three treatments, and which one follows from the task:

| Reader is | Treatment |
|---|---|
| Scanning for one record | One card per row: the identifier as the card title, the two or three fields that decide, the rest on the record |
| Comparing records | Freeze the identifying column, scroll the rest |
| Reading a few known fields | Drop columns by priority and say which were dropped |

Never the fourth option, which is a bare scrolling table on a phone.

Decide the priority order when you build the table, not when it breaks: mark
each column primary, secondary or detail, and let the breakpoint read that order.
A column with no rank is a detail column.

```css
/* The wrapper still scrolls, for the tablet range where a table is right and
   merely wide. Below the phone breakpoint the rows become cards instead. */
@media (max-width: 599px) {
  .tbl thead { display: none; }
  .tbl, .tbl tbody, .tbl tr, .tbl td { display: block; width: auto; }
  .tbl tr { border: 1px solid var(--color-border); border-radius: var(--radius-md);
            margin-bottom: var(--space-3); padding: var(--space-3); }
  .tbl td { border: 0; padding: var(--space-1) 0; }
  /* The header text moves onto each cell, so a value is never unlabelled. */
  .tbl td::before { content: attr(data-label) ': '; color: var(--color-text-muted); }
  .tbl td.detail { display: none; }
}
```

`data-label` on every cell is what makes this cheap: it is the same string as the
column header, written once when the row is generated.

## Nothing overflowed, and the text is one character wide

The section above is content forced wider than the viewport. This one is the same
mechanism read backwards, content crushed narrower than it can render, and it is
the harder of the two to catch because **it passes every check written for the
first one**. `document.body.scrollWidth` equals the viewport exactly, nothing
overflows, the page does not scroll sideways, and no target shrinks. A check that
looks for horizontal scroll reports the screen clean while a column of single
characters runs a few hundred pixels down the right edge.

**The mechanism.** Flex and grid children default to `min-width: auto`, which
floors a child at its min-content width rather than at zero. When a sibling
refuses to shrink, either because it carries `flex: none` or because it holds a
long unbreakable string, the child next to it is squeezed down to its own
min-content width. For a machine-generated string with no break opportunities in
it, that width is one character, so the text stops wrapping and starts stacking
vertically. Measured on a phone at 360px: a status tag, a label set to
`flex: none`, and a detail string on one row left the detail column about **20px**
wide, and its text ran down the edge one character per line.

Three rules prevent it, and all three apply to grid items as well as flex items:

1. **Every flex or grid child that holds text carries `min-width: 0`.** That one
   line is what lets a text box shrink past its longest word and wrap normally.
2. **A label-and-value row wraps.** `flex-wrap: wrap`, with the value set to take
   a full line, gives the value its own row on a narrow screen instead of a strip
   beside a label that will not yield.
3. **Machine-generated strings carry `overflow-wrap: anywhere`.** Browser
   identifiers, URLs, record ids, file paths and raw error text hold no spaces or
   hyphens to break at, so a break has to be allowed mid-string or it cannot
   happen at all.

```css
/* Before: the label never yields, so the value renders one character per line. */
.row { display: flex; gap: 9px; }
.row .label { flex: none; }
.row .value { flex: 1; }

/* After: both children may shrink, and the value takes a line of its own. */
.row { display: flex; flex-wrap: wrap; gap: 5px 9px; }
.row .label { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; }
.row .value { flex: 1 1 100%; min-width: 0; overflow-wrap: anywhere; }
```

`flex: 1 1 100%` puts the value on its own line at every width, which is the right
default for a detail row. Scope it to a breakpoint only when the pair genuinely
reads better side by side on a wide screen.

**The number: at a 360px viewport, no box holding text is narrower than about
8em.** Below that a line cannot hold two short words, which means the text has
stopped wrapping and started stacking. Measure the rendered boxes rather than the
source, because every width that fails here is a computed one.

## A board drops columns before it squeezes them

A column has a minimum width below which the cards inside it stop being
scannable, and four columns will happily render at any width the grid is given.
Measured at 768px, which is exactly the tablet breakpoint and therefore the worst
case: four columns at **168px**, cards **150 to 228px** against a 96px budget,
and titles wrapping to four lines. Nothing overflowed and no rule fired.

**A board column is at least 240px.** Below that, halve the column count rather
than the width:

| Viewport | Columns |
|---|---|
| 1024 and up | 4 |
| 768 to 1023 | 2, the board still reads as lanes |
| under 768 | 1, with a stage switcher carrying the counts |

The general form of this, which applies to any grid: **decide the breakpoint from
the minimum width the content needs, not from a device.** A breakpoint at 767px
means 768px gets the desktop layout in tablet space, which is the one width where
everything is at its worst.

## Cards, width, and hierarchy

**A card row shares one height, and the slack goes to the foot.** Pinning the
meta row to the bottom with `margin-top: auto` aligns it neatly across the row
and opens a hole in the middle of every short card, which reads as content that
failed to load. Extra room under the last line reads as room. An empty meta row
gets a sentence, not reserved space: "On the shelf, ready to take" answers the
question that blank space leaves open.

**The 50 to 75 character rule governs prose, not layout.** Applying one
`max-width` to the whole frame holds card grids and data tables to a paragraph's
measure, which is what makes an app feel like a narrow ribbon on a wide screen.
The frame grows with the viewport; anything read as sentences carries its own cap.

`width: 100%` is not redundant. `margin: 0 auto` sets both cross-axis margins to
`auto`, and an auto cross-axis margin cancels `align-items: stretch`, so a
`.wrap` dropped straight into a `flex-direction: column` parent collapses to
max-content and centres itself. The header keeps its full width, the table under
it shrinks to fit, and the page reads as a narrow column with wide chrome.

```css
.wrap{
  width: 100%; max-width: var(--page-w, 1200px); margin: 0 auto;
  padding-left: var(--gutter); padding-right: var(--gutter);
}
@media (min-width: 1200px){ .wrap{ max-width: var(--page-w, 1440px); } }
@media (min-width: 1500px){ .wrap{ max-width: var(--page-w, 1680px); } }
.prose{ max-width: 65ch; }
```

**Hierarchy is three measurable steps: page title, then the data, then any
summary of it.** Measured on a real screen once: the h1 was 21.25px, a summary
figure 22.95px, and a card title 22.95px, all at weight 700. The page title was
the smallest of the three and the summary tied with the rows it summarised, so
nothing told the eye what the screen was about. A summary supports; it never
competes.

**A small control grows its hit area, not its box.** A sort control in a table
header is about 18px tall, and making it 44px would push every header out of
shape. Extend the target with a pseudo-element instead, so the 44px rule is met
without changing the layout:

```css
.th-btn{ position: relative; }
.th-btn::after{ content: ''; position: absolute; inset: -13px -8px; }
/* Growing the target does not give the control a focus ring, and a control with
   no rule of its own falls back to the browser's, which is a thin 1px auto line
   sitting next to every designed 2px and 3px ring on the same screen. Ring the
   box the reader can see, not the invisible target. */
.th-btn:focus-visible{ outline: 2px solid var(--color-primary); outline-offset: 3px; }
```

The same applies to any control you build by extending a hit area rather than
resizing a box: **the ring is a separate decision from the target, and neither
one implies the other.**

**A numeric column's header sits over its digits.** A left-aligned header above
right-aligned figures pulls the label away from the column it names, which is the
fastest way a wide table stops being readable.

**Content starts above the fold.** Chrome means the app bar plus the toolbar,
and it should cost under a quarter of the viewport. A summary band is **not**
chrome, it is the first band of content, and `jet-brand` explains why it belongs
there rather than in the bar. It still has to earn its height: three to seven
figures, quieter than the rows below, and the first data row visible without
scrolling on a laptop.

## Controls in a row share one baseline

Measured on a real dashboard: a segmented control sat at top 95 and the selects
beside it at top 106. Both were 44px tall. The **11px** offset came from the
selects carrying a label above them and the segmented control carrying none, so
one was centred in the row while the others hung below their labels. Every
control was individually correct and the row looked thrown together.

- **Label all of them, or none of them.** A mixed row cannot be aligned, because
  the labelled controls start lower by exactly the label's height.
- **Align on the control boxes, not the group tops.** If a control genuinely has
  no label, give it an invisible one that reserves the same height rather than
  nudging it with a margin, which drifts the moment the type scale changes.
- **One height for every control in the row**, which is already the rule: they
  are all `--tap` tall.

Check it by measuring, not by looking: read the `top` of each control in the row
and require the same number. A few pixels out is invisible in a screenshot and
obvious on the screen.

## Filters on a phone

Below the tablet breakpoint, filters collapse behind one trigger and open as a
sheet. A row of selects eats the width search needs, and filtering that reacts to
every tap makes the list jump under the thumb.

- One trigger, sticky with the toolbar, carrying the **count of active filters**
  so the state is legible before it is opened.
- The sheet applies on a **deliberate press**, and that button names the result:
  `Show 4 assets`, updating as choices change.
- Active filters also show as removable chips, which on a wide screen are the
  only sign the list is filtered at all.
- Above the breakpoint the same controls sit inline, where there is room and no
  thumb to work around.

**Search does not share a row with the actions.** Search, the filter trigger and
the primary button are three controls competing for 390px: search collapses to a
few characters and the button wraps mid-word. Give search the full first row and
let the filter trigger and the primary action split the second.

```css
@media (max-width: 767px){
  .bar-in{ display: grid; grid-template-columns: 1fr auto; gap: var(--space-2); }
  .bar-in .search-wrap{ grid-column: 1 / -1; max-width: none; }
  .bar-in .btn{ white-space: nowrap; }
}
```
