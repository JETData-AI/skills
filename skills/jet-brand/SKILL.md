---
name: jet-brand
description: 'Apply JETData.AI brand consistently to UI, prototypes, custom forms, marketing pages, dashboards, and any JET app. Includes color palette (Teal #0FB0BC primary, Navy #194E95 secondary), typography (Space Grotesk heading + DM Sans body), Material Symbols icon system, and voice rules (confident/technical/no-hype). Load whenever building UI, even when nobody mentions branding, because every JET app UI is expected to follow these rules. Also the dark palette of the Gen7 screens, value for value. [v1.11.2 · Gen7]'
metadata:
  version: "1.11.2"
  package: "jetdata"
  package_version: "3.6.0"
  released: "2026-12-22"
  jet_api: "none"
  jet_verified: "Gen7"
  version_check: "jet-start"
---

# JET Brand: color, type, icons, components

> **Skill version 1.11.2** · released 2026-12-22. The dark theme follows the token file of the Gen7 screens. No API calls depend on this skill.

Brand assets and rules for JETData.AI app UIs. Apply these tokens whenever you build HTML/CSS, custom forms, marketing pages, dashboards, or any visual artifact for a JET app.

> **Voice:** confident, technical, no hype.
> **Visual core:** Space Grotesk heading + DM Sans body. Teal #0FB0BC primary. Navy #194E95 secondary. Material Symbols icons. No emoji.

## When to load this skill

Load when:
- Building HTML for `custom_UI` form (combine with [`/jet-custom-ui`](../jet-custom-ui/SKILL.md))
- Building marketing page or portal
- Generating mocks/prototypes for internal tools
- Any UI work, even if the user doesn't explicitly say "use JET branding"

JET apps typically expect visual consistency. Load this skill by default for any UI work to apply tokens automatically.

## Building for a client's brand instead

This skill is the **brand layer, and it is meant to be swappable.** When an app
carries a client's identity rather than JETData's, replace the values here and
keep everything else.

Redefine the `:root` block in [tokens-css.md](references/tokens-css.md) with the client's palette, typefaces and
radii, keeping **the same variable names**. That is the whole change. The
control library in [`/jet-ui-quality`](../jet-ui-quality/SKILL.md) reads those variables and never
a literal color, so every button, listbox, calendar, focus ring and error
state re-skins with no code edits. Two details make the difference between a
clean swap and a half-swapped UI:

- **Update `--color-primary-rgb` and `--color-danger-rgb` alongside their hex
  tokens.** Focus rings and hover tints need the color at partial alpha and
  read the triplet, so leaving them behind keeps JET teal glowing around a
  client-branded control.
- **Brand assets do not swap automatically.** The logo, hero gradient and
  voice rules are JETData's. Replace or drop them deliberately.

What never changes with the brand: sentence case, layout stability, keyboard
support and the eight control states. Those live in
[`/jet-ui-quality`](../jet-ui-quality/SKILL.md) and hold for every client.

## Reference files: open the one the task needs

The detail lives in these files, so that it is read only when it is needed. Each is self-contained. Open the one whose row matches the task before making the call.

| File | Read it when |
|---|---|
| [tokens-css.md](references/tokens-css.md) | **At the start of any new page.** The complete block of colour, type, spacing and radius tokens to paste in |
| [dark-theme.md](references/dark-theme.md) | The page must work in dark as well as light: the dark palette and how to switch |
| [components.md](references/components.md) | You are building one of these: the markup and CSS for each |
| [form-inputs.md](references/form-inputs.md) | The page has inputs: text fields, selects, checkboxes, validation and focus states |

## Typography hierarchy

Use semantic CSS classes (or apply directly to `h1`/`h2`/etc.):

```css
/* Hero: the big one (h1) */
.t-hero, h1.hero {
  font-family: var(--font-heading);
  font-size: clamp(2.2rem, 5vw, var(--fs-hero));
  font-weight: var(--fw-bold);
  line-height: var(--lh-tight);
  letter-spacing: var(--tracking-tight);
}

/* Hero tagline: smaller teal line under h1 */
.t-hero-tagline {
  font-family: var(--font-heading);
  font-size: clamp(1rem, 2vw, 1.3rem);
  font-weight: var(--fw-medium);
  color: var(--color-primary);
  letter-spacing: var(--tracking-wider);
}

/* Section title (h2) */
.t-section-title, h2 {
  font-family: var(--font-heading);
  font-size: clamp(var(--fs-2xl), 3vw, var(--fs-3xl));
  font-weight: var(--fw-bold);
  line-height: 1.2;
}

/* Section label: small caps eyebrow above h2 */
.t-section-label {
  font-size: 0.75rem;
  font-weight: var(--fw-bold);
  letter-spacing: var(--tracking-eyebrow);
  text-transform: uppercase;
  color: var(--color-primary);
}

/* Card / block title (h3) */
.t-card-title, h3 {
  font-family: var(--font-heading);
  font-size: var(--fs-xl);
  font-weight: var(--fw-bold);
  line-height: var(--lh-snug);
  color: var(--color-text);
}

/* Footer column / small heading (h4). Sentence case: a heading is not a badge,
   and ALL CAPS on headings is banned by /jet-ui-quality. For an eyebrow or a tag of
   four words or fewer, use .t-section-label instead. */
.t-h4, h4 {
  font-family: var(--font-heading);
  font-weight: var(--fw-bold);
  font-size: 0.85rem;
  letter-spacing: var(--tracking-wide);
}

/* Subtitle / lead paragraph */
.t-subtitle {
  font-size: var(--fs-md);
  color: var(--color-text-muted);
  line-height: var(--lh-relaxed);
  max-width: 560px;
}

/* Body paragraph */
.t-body, p {
  font-size: var(--fs-md);
  line-height: var(--lh-relaxed);
  color: var(--color-text);
}

/* Muted body: card descriptions */
.t-body-muted {
  font-size: var(--fs-base);
  color: var(--color-text-muted);
  line-height: 1.65;
}

/* Badge: pill with dot */
.t-badge {
  font-size: 0.78rem;
  font-weight: var(--fw-semibold);
  letter-spacing: var(--tracking-wide);
}

/* Article body (blog long-form): Merriweather serif */
.t-article {
  font-family: var(--font-article);
  font-size: 1.05rem;
  line-height: 1.8;
  color: var(--color-text);
}

/* Button text */
.t-button {
  font-family: var(--font-body);
  font-size: var(--fs-base);
  font-weight: var(--fw-semibold);
}

/* Big number (solution steps 01 02 03): oversized, low-opacity brand */
.t-big-num {
  font-family: var(--font-heading);
  font-size: 2rem;
  font-weight: var(--fw-bold);
  line-height: 1;
  color: rgba(var(--color-primary-rgb), 0.2);
}
```

## Voice rules

JET voice is **confident, technical, no hype**. Apply to every text element you generate.

### What TO write

- **Short declarative sentences:** "Database. Workflow. API. One platform."
- **Three-word punch sentences for energy:** "Describe. Build. Ship."
- **Section titles problem-framed or command-framed:** "Why AI projects fail before they start" / "Describe it. Build it. Ship it."
- **Card bodies: benefit-first, present tense:** "When AI triggers an action, workflows move data where it needs to go."
- **Subtitles: plain English gloss of title, < 20 words.**
- **Real customer quotes in quote marks**, role-titled.

### What NOT to write

- ❌ Marketing-speak adjectives ("revolutionary", "game-changing", "world-class", "innovative")
- ❌ Exclamation points
- ❌ Emoji (use Material Symbols instead)
- ❌ "We" overuse: let the company name do the work
- ❌ Hype hedging ("possibly", "might revolutionize")
- ❌ Buzzwords without substance ("synergy", "leverage", "ecosystem")

### Voice examples: before/after

| ❌ Bad | ✅ Good |
|--------|---------|
| "Revolutionary AI-powered platform that transforms your business!" | "The managed data platform that keeps your data secure." |
| "We're so excited to help you build amazing apps! 🚀" | "Build internal tools faster." |
| "Leverage our cutting-edge synergies" | "User-aware APIs in one backend." |
| "Get started in seconds!" | "Describe. Build. Ship." |

## Colour budget

The tokens hand you a palette. This section is the limit on spending it,
and it is the difference between a screen that is correct and one that looks
professional. Every rule here is a **cap**, not a permission.

Two kinds of colour, budgeted separately, because conflating them produces a
number nobody can hit:

**Chrome and actions.** Buttons, links, focus, selection, the brand itself.

| Surface | Allowed |
|---|---|
| A toolbar | **1**, the primary action |
| A list row or a card | **1** |
| A stat or summary figure | **0**, unless the number is an alarm, then **1** |
| A whole screen | **2** |

**Data encodings.** Status, category, series: colour that carries meaning rather
than emphasis.

| Surface | Allowed |
|---|---|
| One chart | **one per series**, four series maximum |
| A status or category set | **4**, then group the tail |
| Visible inside one row or card | **1** |

A row may show one chrome colour and one encoding. A card carrying a coloured
priority, a coloured date, a coloured avatar and a tinted tag has spent four
encodings in one row and leads with none.

**There is no single number for a whole screen, and inventing one is a mistake.**
A dashboard with 14 non-neutral colours can read better than one with 9, when
each extra colour buys a real distinction (a funnel stage, a quarter's category
split, a margin band), while another with 13 is simply cluttered. The count is
not what separates them.

What separates them is this, and it is the rule to check:

> **One colour means one thing across the whole page.** Count the *meanings*, not
> the colours. If teal is "Hardware" in the donut, it is Hardware in the stacked
> bar and in the heatmap, and it is not also the primary button. A page with six
> encodings, each used consistently, reads clean. A page with three, where one
> hue means category here and status there, reads confused.

So: chrome stays at **2**, and encodings are governed by the per-chart caps
already stated (one per series, four series, four categories then group the
tail). If a screen needs eight encodings because it genuinely shows eight
different things, that is the screen being informative, not overspent.

Neutral means the greys and the ink: `--color-text`, `--color-text-muted`,
`--color-border`, `--color-surface`, `--color-bg`, `--color-white`. Those are
free. Everything else is charged.

**Default to monochrome and buy your way out.** A card with a coloured priority
pill, a coloured due date, a coloured avatar and a tinted tag has spent four and
leads with none: five distinct hues inside one card means nothing in it draws
the eye first. Pick the one thing that decides what the
user does next, colour that, and let the rest be grey.

**Status is usually shape or weight, not hue.** A small dot, bold text, or a
position in a list carries a state at zero cost. Spend hue on the exception:
overdue, failed, blocked. If every state is coloured then colour has stopped
meaning anything.

**Count before shipping.** Open one component and count the distinct non-neutral
colours a user can see in it. Over the number in the table is a defect, not a
preference, and it is measurable from the rendered page rather than the source.

## Mobile-first patterns

When building JET app UIs (especially custom forms), mobile-first by default.

**`.form-col` is a single-column reading measure, not the page frame.** It caps
at 700px because a stack of form fields is read like prose. The page frame is
`.wrap`, which grows with the viewport. Putting a table, a card grid or a
dashboard inside `.form-col` is what makes an app look like a narrow ribbon on
a wide screen, so use one or the other deliberately:

| Region | Class | Width |
|---|---|---|
| The page frame: header, toolbar, tables, grids | `.wrap` | grows to 1440, then 1680 |
| A single column of form fields | `.form-col` | 600 on a phone, 700 above it |

```css
/* Mobile (default, no media query) */
.form-col {
  padding: var(--space-4);
  max-width: 600px;
  margin: 0 auto;
  padding-bottom: calc(var(--space-10) + var(--safe-bottom));
}

/* Tablet/desktop */
@media (min-width: 768px) {
  .form-col { max-width: 700px; padding: var(--space-6); }
}

/* Narrow phones */
@media (max-width: 360px) {
  .form-col { padding: var(--space-3); }
}

/* Galaxy Fold folded (~280px) */
@media (max-width: 300px) {
  .form-col { padding: var(--space-2); }
}
```

UI patterns beyond layout (touch targets, modals, FAB, pull-to-refresh, etc.) are your choice; [`/jet-ui-quality`](../jet-ui-quality/SKILL.md) sets the build rules for them. The brand tokens in [tokens-css.md](references/tokens-css.md) (spacing, radii, shadows, type scale) plug into any pattern you adopt.

## Brand assets

The logo files (color logo, white-on-dark logo, Open Graph image) come from JETData.AI, not from this skill. On dark backgrounds use the white-on-dark logo.

## Brand boundaries (DO NOT)

- ❌ Don't use emoji in JET app UIs (Material Symbols only)
- ❌ Don't use marketing hype language (see Voice rules)
- ❌ Don't use rounded corners > 24px (max `--radius-xl`)
- ❌ Don't use bright/saturated colors outside palette (no neon, no deep red/purple)
- ❌ Don't mix Roboto/Helvetica/Arial: JET uses Space Grotesk + DM Sans
- ❌ Don't use 16px html base (JET is 17px, which sets the rem scale)
- ❌ Don't use heavy/extrabold weights: max `--fw-bold` (700)
- ❌ Don't use !important hacks: work with the token system

## Cross-references

- [`/jet-ui-quality`](../jet-ui-quality/SKILL.md): build quality for the same interface: label casing, layout stability, custom controls to replace native ones, and UX copy. This skill decides how it looks; jet-ui-quality decides whether it is built well enough to ship. Load both
- [`/jet-custom-ui`](../jet-custom-ui/SKILL.md): custom page mechanics (the Gen7 frame, auto-injected globals, render rules) for embedding HTML/JS apps in JET forms
- [`/jet-start`](../jet-start/SKILL.md): when building UI, also load relevant API skill
- [`/jet-setup`](../jet-setup/SKILL.md): first-time setup
