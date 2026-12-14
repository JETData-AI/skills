# jet-brand: Icons, page header, buttons, cards, hero

> Part of the `jet-brand` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Iconography

**Material Symbols Rounded, filled, one weight, three sizes.** Rounded because
every radius in this system is rounded, and a squared icon set inside rounded
chrome is the half-measure that makes a screen look assembled from parts. No
emoji.

```html
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200" rel="stylesheet">

<span class="material-symbols-rounded">database</span>
```

```css
.material-symbols-rounded{
  font-family: 'Material Symbols Rounded'; font-weight: normal; font-style: normal;
  font-size: 20px; line-height: 1; vertical-align: middle; color: inherit; flex: none;
  font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20;
}

/* inline with text */
.badge .material-symbols-rounded, .card-meta .material-symbols-rounded{
  font-size: 16px; font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20;
}

/* empty states, capture zones */
.state .material-symbols-rounded{
  font-size: 40px; font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 40;
}
```

Four things carry most of the quality, and each has a failure mode worth knowing.

**`opsz` must track the rendered size.** The axis changes the glyph's internal
proportions, so a symbol drawn for 48px and shown at 16px comes out thin and
spindly. That, not the weight axis, is the usual reason icons look weaker than
the text beside them. Omit `font-variation-settings` and every icon runs at the
default `opsz` 48.

**The axis floor is 20.** A 16px icon takes `opsz` 20, the nearest servable
value. Asking for less is not clamped: the font request returns **HTTP 400**, no
font is served, and every icon renders its ligature text instead. If a screen
suddenly shows the words `search` and `close`, check the font URL before
anything else.

**`FILL` is 1 everywhere.** Mixing filled and outlined glyphs in one interface
reads as an accident rather than a distinction.

**Colour inherits.** Only a semantic badge or a placeholder affordance overrides
it, and then from the `--icon-*` tokens, never the display colours: those are
tuned for large fills and go muddy at 16px.

Anything else that draws a stroke joins the same system. A chevron drawn as an
inline SVG needs `stroke-linecap="round"` and `stroke-linejoin="round"`; a
checkbox tick is better as the `check` glyph than as a rotated CSS border. A
squared mark inside a rounded icon set is the same half-measure as a squared
icon family.

### Common icon mappings

| Use case | Material Symbol |
|----------|-----------------|
| Database / records | `database` |
| Workflow / automation | `workflow` or `account_tree` |
| API | `api` |
| User / profile | `account_circle` or `person` |
| Settings | `settings` |
| Search | `search` |
| Add | `add` |
| Edit | `edit` |
| Delete | `delete` |
| Save | `save` |
| Refresh | `refresh` |
| Close | `close` |
| Back | `arrow_back` |
| Forward | `arrow_forward` |
| Up | `arrow_upward` / `expand_less` |
| Down | `arrow_downward` / `expand_more` |
| Check / success | `check_circle` |
| Warning | `warning` |
| Error | `error` |
| Info | `info` |
| Calendar | `calendar_month` |
| Clock | `schedule` |
| Filter | `filter_alt` |
| Sort | `sort` |
| Camera | `photo_camera` |
| File | `description` (document) or `attach_file` |
| Upload | `upload` |
| Download | `download` |
| Share | `share` |
| Lock | `lock` |
| Verified | `verified` |
| Dashboard | `dashboard` |
| List | `list` |
| Grid | `grid_view` |
| Inventory | `inventory_2` |
| Flight | `flight_land` / `flight_takeoff` |

## Page header

**An app bar, not a hero.** One row: back, the mark, the title, the actions. It
is sticky, because a custom UI has no shell chrome of its own, so this bar *is*
the navigation and has to stay reachable while a long list scrolls under it.

```css
:root{ --hdr-h: 72px; }   /* so anything else that sticks can clear it */

.hdr{
  position: sticky; top: 0; z-index: calc(var(--z-sticky) + 1);
  background: linear-gradient(120deg, var(--hero-1) 0%, var(--hero-3) 55%, var(--hero-4) 100%);
  color: var(--color-white); padding-top: var(--safe-top);
}
.hdr-bar{
  display: flex; align-items: center; gap: var(--space-3);
  padding-top: var(--space-3); padding-bottom: var(--space-3);
  min-height: var(--hdr-h);
}
.hdr-mark{
  width: 40px; height: 40px; flex: none; border-radius: var(--radius-md);
  background: rgba(255,255,255,.16);
  display: flex; align-items: center; justify-content: center;
}
/* When that slot holds a BUTTON (back, menu) it is 40px of drawn box against a
   44px rule. Grow the target, not the box, so the button still lines up with
   the mark it replaces and the title does not shift between views. */
button.hdr-mark{ position: relative; border: 0; cursor: pointer; }
button.hdr-mark::after{ content: ''; position: absolute; inset: -2px; }
.hdr h1{
  font-family: var(--font-heading); font-size: 1.35rem; font-weight: var(--fw-bold);
  letter-spacing: var(--tracking-tight); line-height: 1.15; margin: 0;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.hdr-actions{ display: flex; align-items: center; gap: var(--space-2); margin-left: auto; }
```

The brand is carried by the gradient and the 40px mark, **not by height**. A
header that also holds a subtitle and a row of figures measures around 250px,
which is a landing-page proportion on a screen someone works in: a quarter of the
viewport spent before the first row of content. Keep the bar near 72px and let
the page start.

**The bar shares the page container.** Full-bleed chrome over a centred column
puts the title at the screen edge and the content it names ninety pixels inward,
and the eye reads that as two pages stacked.

`.wrap` is the page frame and `/jet-ui-quality` owns its width, breakpoints
included, because how wide an app runs is not a brand decision. This skill only
makes the bar join that same frame:

```css
.hdr-bar{
  max-width: var(--page-w, 1440px); margin: 0 auto;
  padding-left: var(--gutter); padding-right: var(--gutter);
}
```

A single-column app, a public form or a wizard, sets `--page-w` once and both
narrow together:

```css
/* OPT-IN EXAMPLE. Do not paste this into a normal app: it overrides every
   breakpoint at once and produces a narrow ribbon on a wide screen. Add it only
   for a genuinely single-column surface, such as a public form or a wizard. */
:root{ --page-w: 660px; }   /* the whole page, chrome included */
```

`--page-w` is deliberately **not** declared in the token block. Left unset, the
frame follows the breakpoints above; declared, it overrides all of them at once.
That is the only token in this system meant to be absent by default.

**A timestamp in the bar is usually noise.** "Updated 17:17" beside a refresh
control repeats what the control already communicates while it runs, and a bare
clock time with no date is ambiguous the next morning. If freshness genuinely
matters, write it relative ("2 minutes ago") and only while it is worth knowing,
which is when the data is stale rather than always. A version string in the bar
is the same mistake with less excuse.

**Summary figures do not go in the bar.** The bar carries navigation, the title
and the actions for the screen you are on. Numbers are data, and data belongs in
the content area: Material's top app bar is specified for navigation and
screen-level actions, and dashboard research puts the primary figures at the top
of the content, where the F-shaped scan begins, not in the chrome above it.

Put them in the first band of the content area, as a designed group rather than
three numbers loose on the background:

- **Three to seven, never more.** Past that the eye has nowhere to land first.
- **Quieter than the rows they summarise.** Page title, then the data, then the
  summary: three visible steps apart. A summary supports; it never competes.
- **Anything secondary goes lower or behind a drill-down**, where it stays
  available without taking attention from the figure that matters.
- **Only for the view on screen.** A count that describes a list is wrong on a
  detail screen, and moving it into the bar is what hides that mistake.

## Buttons

**The primary button carries the brand teal at full strength, and that is a
stated choice with a stated cost.** White on `--color-primary` measures 2.64:1,
under the 4.5:1 floor that `/jet-ui-quality` sets for text. JETData accepts that on
its own surfaces: the teal at full saturation is the identity, and a darkened
fill reads as a different, duller product.

Where a surface must meet WCAG AA on its main action — a public-sector client, a
regulated industry, an accessibility commitment in the contract — switch the
fill to `var(--color-action-aa)`, which is the brand navy and measures 8.19:1
under white. Same button, same shape, one token different.

Everything else on the page holds the 4.5:1 floor. This exception is the primary
action fill only, and it is not a licence to tint body text with the brand.

```css
.btn {
  background: var(--color-primary);
  color: var(--color-white);
  border: none;
  /* Stated, like every other single-line control. Derived from padding it drifts
     the moment the button carries a badge or an icon, and a toolbar whose two
     buttons differ by two pixels reads as assembled rather than designed. */
  height: var(--tap);
  padding: 0 var(--space-5);
  border-radius: var(--radius-sm);
  font-family: var(--font-body);
  font-size: var(--fs-base);
  font-weight: var(--fw-semibold);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  transition: background var(--dur-fast), box-shadow var(--dur-fast);
  min-height: 44px;       /* touch target */
}

.btn:hover  { background: var(--color-primary-dark); }
.btn:active { transform: scale(0.97); }

/* Keyboard focus. :focus-visible, not :focus, so a mouse click does not ring. */
.btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(var(--color-primary-rgb), 0.45);
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; }

/* Loading: the label stays in place so the button does not resize mid-action. */
.btn[aria-busy="true"] { pointer-events: none; opacity: 0.7; }

.btn-secondary {
  background: transparent;
  color: var(--color-text-muted);
  border: 1px solid var(--color-border);
}
.btn-secondary:hover { border-color: var(--color-primary); color: var(--color-primary); }

.btn-danger { background: var(--color-danger); }
.btn-danger:hover { background: color-mix(in srgb, var(--color-danger) 80%, #000); }
.btn-danger:focus-visible { box-shadow: 0 0 0 3px rgba(var(--color-danger-rgb), 0.45); }

/* WCAG AA variant of the primary action: navy fill, 8.19:1 under white. */
.btn-aa { background: var(--color-action-aa); }
.btn-aa:hover { background: var(--color-secondary-dark); }

.btn-ghost {
  background: transparent;
  color: var(--color-secondary);   /* teal on white is 2.64:1; navy is 8.19:1 */
  padding: var(--space-2) var(--space-3);
}
```

## Cards

```css
.card {
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
  box-shadow: var(--shadow-sm);
  transition: box-shadow var(--dur-base);
}
.card:hover { box-shadow: var(--shadow-card-hover); }

/* Pillar card: for feature highlights (3 across) */
.pillar-card {
  background: var(--color-surface);
  border-radius: var(--radius-xl);
  padding: var(--space-8);
  text-align: center;
}
.pillar-card .icon-wrap {
  width: 64px;
  height: 64px;
  margin: 0 auto var(--space-4);
  background: var(--color-primary-light);
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
}
.pillar-card .icon-wrap .material-symbols-rounded {
  font-size: 32px;
  color: var(--color-primary);
}

/* Glass card: translucent over dark hero */
.glass-card {
  background: rgba(255,255,255,0.08);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
}
```

## Hero gradient (dark sections)

```css
.hero {
  background: linear-gradient(155deg,
    var(--hero-1) 0%,
    var(--hero-2) 30%,
    var(--hero-3) 60%,
    var(--hero-4) 100%);
  color: var(--color-white);
  padding: var(--space-24) var(--space-6);
  position: relative;
  overflow: hidden;
}

.hero h1 {
  background: linear-gradient(90deg, #FFFFFF 0%, var(--color-primary-bright) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
```
