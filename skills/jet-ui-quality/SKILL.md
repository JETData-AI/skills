---
name: jet-ui-quality
description: 'Build-quality rules for any JET interface: buttons, forms, dashboards, tables, modals, dropdowns, date pickers, file upload, empty states, error states, and UX copy. Load alongside jet-brand whenever you build or review UI. Covers sentence case for labels, scrollbar and layout stability, replacing native browser controls, writing error and empty states, and the Laws of UX expressed as checkable numbers. Use when a UI reads as machine generated, when button casing looks inconsistent, when the layout shifts as a scrollbar appears or a modal opens, or when native controls sit next to designed ones. NOT brand tokens (use jet-brand) and NOT the WebView pipe (use jet-custom-ui). [v1.9.0 · any JET version]'
metadata:
  version: "1.9.0"
  package: "jet-skills-standard"
  package_version: "3.3.2"
  released: "2026-12-08"
  jet_api: "none"
  jet_verified: "any"
  version_check: "jet-start"
---

# JET UI Quality — is it built well enough to ship?

> **Skill version 1.9.0** · package `jet-skills-standard` 3.3.2 · released 2026-12-08. Applies to any JET version (no API calls depend on it).

Production-grade interfaces. Every rule here is checkable. If a rule is not
checkable, it does not belong in this file.

`jet-brand` decides what the interface looks like: color, type, icons, brand.
`jet-ui-quality` decides whether it is built well enough to ship. Load both.

This skill is what you follow **while building**. To review a screen that already
exists, load [`/jet-ui-review`](../jet-ui-review/SKILL.md): it turns these rules into a
review procedure and reports findings by severity.

The two are deliberately separate because they change for different reasons.
Everything in `jet-brand` is swappable: a client brand replaces the palette,
the typeface and the logo. Nothing in `jet-ui-quality` is: sentence case, layout
stability, keyboard support and the Laws of UX hold whoever the app is for.
Build against the token contract below and a rebrand becomes a change to one
file, not a rewrite of every control.

## Token contract

Every rule and every control in this skill reads these variables and never a
literal color. `jet-brand` supplies the JETData values; a client brand
supplies its own. Implement this list and the whole control library re-skins.

| Token | Used for |
|---|---|
| `--color-primary`, `--color-primary-dark` | Primary action, selected state, focus |
| `--color-primary-rgb` | Focus rings and hover tints, which need partial alpha |
| `--color-danger`, `--color-danger-rgb` | Error state, destructive action |
| `--color-success` | Confirmed and completed state |
| `--color-bg`, `--color-surface` | Page and control backgrounds |
| `--color-border` | Control borders, dividers, scrollbar thumb |
| `--color-text`, `--color-text-muted`, `--color-white` | Text, placeholder, on-primary text |
| `--font-body`, `--font-heading`, `--font-mono` | Typefaces |
| `--fs-xs` … `--fs-3xl`, `--fw-*`, `--lh-*` | Type scale, weight, line height |
| `--space-1` … `--space-28` | Spacing rhythm |
| `--radius-sm` … `--radius-xl`, `--radius-pill` | Corner radii |
| `--shadow-sm`, `--shadow-md`, `--shadow-lg` | Elevation for popovers and overlays |
| `--dur-fast`, `--dur-base`, `--ease-out-soft`, `--ease-spring` | Motion |

The `-rgb` triplets exist because a focus ring needs the brand color at 20%
alpha, and CSS cannot derive that from a hex variable in every browser JET
runs on. Keep each triplet in step with its hex token.

## Step 0: research before a line of CSS

**Every custom UI starts by working the problem out and looking at what already
solves it, not by opening a layout.**
Skipping this is how a screen ends up shaped like whatever the builder happened
to write first, and how a rule gets invented to justify it afterwards. Work
through all four and write the answers down; they take minutes and they decide
everything after.

**1. What breaks today.** From the request itself: who is stuck, on what, how
often, and what it costs them. A screen with no answer here is decoration. If the
request names a tool but no pain, stop and load [`/jet-discovery`](../jet-discovery/SKILL.md).

**2. Name two or three real products that already solve this shape.** Not
"a dashboard" but *Linear's issue list*, *Xero's invoice editor*, *Google Tasks*.
For each, write one line on what it does well and one on what you will not copy.
A shape thousands of people already use costs the user nothing to learn: that is
Jakob's Law spent well, and it is cheaper than inventing.

**3. Take the conventions from the reference, not the decoration.** Where the
primary action sits, what the empty state says, what happens on a phone. Brand,
colour and motion stay yours.

**Then calibrate against it with numbers, because naming a product is not
learning from it.** Open the reference and count: how many non-neutral colours in
one row or card, how tall a row is, how many rows fit on one screen, how many type
sizes appear. Write those four numbers down and treat them as the target. Without
this step the reference is decoration in the plan, and the build lands wherever it
happens to land.

**4. List the screens and the states before styling anything.** Every view, and
for each: loading, empty, error, one item, many items, and the longest realistic
string. States invented later are the ones that ship broken.

**Then check the plan against the rules below before building.** Two questions
catch most of it: does anything in the chrome belong in the content, and does
every number on screen describe the view the user is actually looking at?

## Step 1: pick the register

| | Product | Brand |
|---|---|---|
| Surface | app UI, dashboard, admin screen, form, settings, JET custom form | landing page, marketing site, campaign, portfolio |
| Design serves | the task | the message |
| Jakob's Law | binds fully | binds on mechanics only |
| Freedom | tokens and layout stay conventional | free composition, motion, and texture |

Both registers load `jet-brand` for tokens. The brand register may take visual
risks that the product register may not: asymmetry, unexpected layout, and
heavy motion belong on a landing page, never on a screen someone uses every day
to finish a task.

## Reference files: open the one the task needs

The detail lives in these files, so that it is read only when it is needed. Each is self-contained. Open the one whose row matches the task before making the call.

| File | Read it when |
|---|---|
| [layout-and-density.md](references/layout-and-density.md) | **Before laying out any screen.** How much screen one thing may cost, tables and filters on a phone, cards and width, overflow, and controls on one baseline |
| [controls.md](references/controls.md) | The screen has a dropdown, date picker, checkbox, file upload or any other control: which to style, which to rebuild, and the eight states |
| [behaviour.md](references/behaviour.md) | The screen reads server data, explains itself in text, or you are deciding how it should respond |

## Hard bans

Match and rewrite. These are not preferences.

1. **Em dash (U+2014), en dash (U+2013), and double hyphen** in generated
   product output: UI copy, code, and code comments. Use a comma, colon,
   semicolon, period, or parentheses.
2. **Emoji in the interface.** Use Material Symbols or SVG. See the Iconography
   section of `jet-brand`.
3. **Unstyled native form controls.** See Controls below.
4. **Title Case or ALL CAPS** on buttons, labels, headings, menus, and tabs.
   See Casing below.
5. **Layout that shifts** when a scrollbar appears or a modal opens. See
   Baseline CSS below.

## Casing

**Sentence case everywhere**: buttons, labels, headings, menu items, tabs, table
headers, tooltips, toasts, and breadcrumbs. Capitalize the first word and proper
nouns only.

Correct: `Create form`, `Save changes`, `Delete project`, `Export to Excel`
Wrong: `Create Form`, `Save Changes`, `Delete Project`

Why: sentence case scans faster, and Title Case cannot be applied consistently
because it requires per-word grammar rules (articles, conjunctions, and
prepositions of four letters or fewer). The Microsoft Style Guide, IBM Carbon,
Material Design, and GOV.UK all specify sentence case for UI labels. Title Case
is an Apple platform convention for native macOS and iOS apps, not a web
convention.

The rule is about capitalization, not language. It holds in whatever language
the product ships in.

ALL CAPS is permitted only for a badge, tag, or eyebrow of four words or fewer,
applied with `text-transform: uppercase` plus positive letter-spacing, never
typed in caps.

## Baseline CSS (required in every build)

Uses JET tokens from `jet-brand/assets/colors_and_type.css`.

```css
html {
  scrollbar-gutter: stable;        /* reserves the gutter so content never shifts */
  scrollbar-width: thin;
  scrollbar-color: var(--color-border) transparent;
}

/* Any rule that sets display outranks the user agent's [hidden], so an element
   the code believes it hid keeps rendering. Declared once, here, it wins. */
[hidden] { display: none !important; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
```

With `scrollbar-gutter: stable` in place, locking body scroll for a modal needs
no width compensation. Never ship a modal that reflows the page behind it.

`scrollbar-width` and `scrollbar-color` are the standard properties and they
tint the browser's own scrollbar. `::-webkit-scrollbar` rebuilds the control
instead, which is the kind of reinvention this skill warns about below, so it is
deliberately absent here. Tint it; don't rebuild it.

## One default per situation

A skill that offers options gets all of them used. These have one answer, so the
decision is not re-made per screen and per developer.

| Situation | Use | Not |
|---|---|---|
| A list of records to scan or compare | **Table** | Cards |
| Records with one meaningful image each | **Cards** | Table |
| Records moving through named stages | **Board**, one column per stage | Table with a status column |
| Under 5 mutually exclusive choices | **Segmented control** or radio | Dropdown |
| 5 or more choices | **Styled select** | A row of chips |
| A single small decision | **Dialog** | A new screen |
| A record with a header and child rows | **Full screen** | Dialog |
| Detail beside a list you keep scanning | **Side panel** | Full screen |
| Filters on a phone | **One trigger, then a sheet** | Inline controls |

Deviate only with a stated reason, in a comment, naming what the default could
not do. "It looks better" is not one.

## UX writing (written during the build, not in a later pass)

`jet-brand` sets the voice for brand and marketing copy. This table governs
product copy: the words on the controls people operate.

| Element | Rule |
|---|---|
| Button | Verb plus object, says what will happen. `Save changes` beats `OK`. `Delete project` beats `Yes` |
| Label | The noun the user says out loud. Never a database column name |
| Helper text | States the constraint before the error can happen. "Max 5 MB, PDF or JPG" |
| Error | What happened, why, and how to fix it. Never a bare code. Never "Something went wrong" |
| Empty state | What this screen is, why it is empty, and one button that fills it |
| Destructive confirm | Names the object and the consequence. "Delete 3 invoices? This cannot be undone" |
| Link | Standalone meaning. `View pricing` beats `Click here` |
| Loading | Says what is loading once it exceeds 1s |

Banned copy: marketing buzzwords (streamline, empower, supercharge, leverage,
unleash, seamless, world-class, enterprise-grade, next-generation,
cutting-edge, game-changer, mission-critical). Two sentence shapes to avoid as
well: "not just a form, it's a workflow", and calling a feature theatre, as in
"compliance theatre". Both sound like a pitch, and product copy is not a pitch.

A JET field name is not a label. `Site_Name` is a field name; the label is
`Site name`. Map every field to a human label before it reaches a screen.

## Check the numbers, do not trust the prose

Every budget above was first written as prose alone, and measured afterwards on
two screens built from it: four measures improved, two got worse, and five did
not move. The rules were not wrong. Prose is simply skimmed, and a number in the
middle of a long file is the easiest thing to skim past.

So the budgets ship with something that reads them back:
**`jet-brand/scripts/check-restraint.js`**. Paste it into the browser console on
the finished screen, at each width you support. It returns `pass: true` or a list
of measures with their numbers.

Treat a failure as a defect, not an opinion. A count cannot be argued with the
way "it feels busy" can, which is the entire reason it exists.

## The subtraction pass

Run this after the screen works and before calling it done. It is the step that
separates a correct interface from a professional one, and it is the one most
often skipped because everything on screen can be individually justified.

1. **Count the colours** in one row, one card, one chart, and the screen at rest.
   Over the budget in `jet-brand` is a defect.
2. **Remove one element** from the busiest component. Does the user still finish
   the task? Then it stays removed. Repeat until removing one more breaks it.
3. **Name the one thing** each screen exists to make easy. Anything competing
   with it gets quieter or leaves.
4. **Read every label out loud.** A word nobody says in the job is jargon, and a
   label that repeats what the column header already said is noise.
5. **Delete every state that never happens.** A filter for a field with three
   possible values does not need a search box.

A screen that survives this with nothing removed was almost certainly not built
loose enough to need it, which is rare. Expect to remove something.

## Definition of done

Do not report the work as finished until every line is checked:

- [ ] **Step 0 done and written down**: what breaks today, two or three real
      products referenced, and the screens and states listed, before any CSS
- [ ] **Subtraction pass run**, and at least one thing removed
- [ ] Colour budget met: counted on the rendered page, not read from the source
- [ ] Density targets met: row height, card lines, rows visible at 900px
- [ ] Every control in a toolbar row measured to the same `top`
- [ ] Every explanatory sentence either changes how a number is read, or is gone
- [ ] Nothing in the chrome that belongs in the content, and every figure on
      screen describes the view being shown
- [ ] Zero em dash, en dash, double hyphen, or emoji in generated code and copy
- [ ] Every button, label, heading, and tab in sentence case
- [ ] `scrollbar-gutter: stable` present, scrollbar styled, no shift when a modal opens
- [ ] Zero unstyled native select, date, time, datetime, number, file input, checkbox, or radio
- [ ] Eight states present on every interactive element
- [ ] Every error, empty state, and destructive confirm has written copy
- [ ] Every field name mapped to a human-readable label
- [ ] Body text and placeholder text at 4.5:1 contrast minimum. One surface is
      allowed below it: the primary action fill, which `jet-brand` documents as
      a stated brand choice with a WCAG AA variant. Any other shortfall is a bug
- [ ] `prefers-reduced-motion` alternative present for every animation
- [ ] Every numeric constraint in the Laws table verified against the build
- [ ] Every interactive element answers hover, not only focus
- [ ] Every single-line control is exactly `--tap` tall
- [ ] No two sticky layers share the same offset
- [ ] At 360px, no box holding text measures under about 8em, and every flex or
      grid child that holds text carries `min-width: 0`. Absence of horizontal
      overflow does not cover this
- [ ] One icon family, axes stated, sizes drawn from the scale
- [ ] Content starts above the fold
- [ ] **Rendered and looked at**, at a desktop width and at 390px. A static read
      of the source cannot see a hole in a card, a squared arrow, or an icon
      that fell back to its ligature text
- [ ] **`jet-brand/scripts/check-restraint.js` run on the rendered page and
      returning `pass: true`.** Paste it into the console at each width. It
      measures what the screen actually spent: colours per component and whether
      a hue carries one meaning, area fill opacity, row height, type sizes
      against the declared scale, controls sharing a baseline, explanatory
      paragraphs, and targets under 44px. The numbers in this file are only
      budgets if something reads them back

## Red flags

Any of these means stop and fix before continuing:

| Thought | Reality |
|---|---|
| "I'll add the empty state later" | Later never arrives. It is part of the component |
| "The native select is fine for now" | It will ship. Build the custom one |
| "Title Case looks more polished here" | It looks like a different product. Sentence case, no exceptions |
| "This dash reads better" | It reads as machine generated. Use a comma or a colon |
| "The layout only shifts a little" | One line of CSS fixes it. Add it |
| "Nothing overflows, so the narrow layout is fine" | Content is crushed as easily as it is forced wide, and the crushed case scrolls nowhere. Measure the boxes |
| "It's just a prototype" | Prototypes get demoed to clients and become production |
| "The user did not ask for error states" | An interface without them is unfinished, not minimal |

## Cross-references

| Need | Skill |
|---|---|
| Reviewing a screen that is already built | `jet-ui-review` |
| Color, typography, icons, brand components | `jet-brand` |
| Ready-to-paste custom controls | `jet-brand/assets/preview/controls.html` |
| Embedding an HTML app inside a JET form | `jet-custom-ui` |
| Which form and fields the app needs | `jet-new-app` |
| Reading and writing records behind the UI | `jet-api-v3`, `jet-api-v2` |
