# jet-brand: The token CSS to copy

> Part of the `jet-brand` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Quick start: copy this CSS

Drop this `:root` block into your `<style>` to get all design tokens:

```css
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=Space+Grotesk:wght@400;500;600;700&family=Merriweather:ital,wght@0,300;0,400;0,700;1,400&display=swap');
@import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');

:root {
  /* BRAND COLOR */
  --color-primary:        #0FB0BC;   /* Teal: primary CTAs, accents, links */
  --color-primary-dark:   #0D949E;   /* Hover/pressed */
  --color-primary-light:  #E6F8FA;   /* Soft backgrounds */
  --color-primary-bright: #5DE5ED;   /* Bright cyan, for dark backgrounds */
  --color-secondary:      #194E95;   /* Navy: secondary CTAs, trust signals */
  --color-secondary-dark: #122D5F;
  --color-secondary-light:#EBF0F7;

  /* NEUTRALS */
  --color-bg:             #FFFFFF;
  --color-surface:        #F7F8FA;   /* off-white surface */
  --color-surface-2:      #EEF1F5;   /* second surface: wells, hovered rows, segmented controls */
  --color-border:         #E2E5EB;
  --color-text:           #1A1D26;
  --color-text-muted:     #4A4F5C;
  --color-placeholder:    #676C79;   /* 5.25:1 on white; 4.5:1 is the floor for placeholder text */
  --color-white:          #FFFFFF;

  /* SEMANTIC */
  --color-success:        #27AE60;
  --color-warning:        #F39C12;
  --color-danger:         #E74C3C;

  /* An icon is a non-text graphic and needs 3:1 against the tint it sits on.
     The display green and amber above are tuned for large fills and reach only
     2.61 and 1.98 there, so a badge icon uses these instead. */
  --icon-success:         #239D56;
  --icon-warning:         #C27D0E;
  --icon-danger:          #E74C3C;

  /* STATUS CHIPS. A tint plus a text colour that clears 4.5:1 on that tint,
     which the semantic colours above do not: --color-success on its own pale
     background is unreadable. Without these every app invents its own pair,
     and a rebrand misses all of them. */
  --chip-neutral-bg: #EEF1F5;  --chip-neutral-fg: #4A5568;   /* 6.64:1 */
  --chip-info-bg:    #E4F6F8;  --chip-info-fg:    #0D6E77;   /* 5.36:1 */
  --chip-good-bg:    #E3F5EC;  --chip-good-fg:    #1B7A54;   /* 4.68:1 */
  --chip-warn-bg:    #FEF3E2;  --chip-warn-fg:    #96590B;   /* 5.13:1 */
  --chip-bad-bg:     #FDECEA;  --chip-bad-fg:     #B03A2B;   /* 5.27:1 */

  --color-accent-orange:  #E67E22;   /* Workflow pillar accent */
  --color-accent-green:   #27AE60;   /* API pillar accent */

  /* RGB TRIPLETS. Required by the control library for focus rings and
     hover tints, which need the color at partial alpha. Keep these in step
     with the hex values above; they are the two lines a rebrand must change. */
  --color-primary-rgb:    15, 176, 188;
  --color-danger-rgb:     231, 76, 60;

  /* HIGH-CONTRAST ACTION SURFACE. The primary button uses the brand teal at full
     strength, which is a deliberate identity choice (see components.md, Buttons). Where a
     surface has to clear WCAG AA on its main action, swap the fill to navy:
     white on --color-secondary measures 8.19:1. */
  --color-action-aa: var(--color-secondary);

  /* A picked day or time in a picker: navy fill, white digits. Dark swaps
     both (dark-theme.md). */
  --color-selected:    var(--color-action-aa);
  --color-on-selected: var(--color-white);

  /* HERO GRADIENT */
  --hero-1: #0C1B3A;  /* deep navy */
  --hero-2: #122A56;
  --hero-3: #194E95;  /* brand navy */
  --hero-4: #0D7A83;  /* teal-navy blend */
  --hero-footer: #0C1B3A;

  /* FONTS */
  --font-heading: 'Space Grotesk', 'DM Sans', system-ui, -apple-system, sans-serif;
  --font-body:    'DM Sans', system-ui, -apple-system, sans-serif;
  --font-article: 'Merriweather', Georgia, serif;
  --font-mono:    ui-monospace, 'SF Mono', Menlo, Consolas, monospace;

  /* CHART TYPE. A chart needs text smaller than any UI size: an axis carries
     twenty tick labels and they must not compete with the data. These are the
     only sizes below --fs-xs that are allowed, and they are allowed only
     inside a plot. Without them every chart invents its own, because the UI
     scale has no room for them. */
  --fs-tick:  11px;   /* axis ticks and month labels */
  --fs-axis:  12px;   /* axis titles and legends */

  /* DISPLAY FIGURES. A summary number is not a heading, and the UI scale jumps
     from 17.85 to 21.25 to 27.2 with nothing in between, which is where the
     off-scale values tend to appear. */
  --fs-figure:    22px;   /* a stat tile */
  --fs-figure-lg: 28px;   /* the one number a screen is about */

  /* FONT SIZES (base 17px on html) */
  --fs-xs:   0.72rem;   /* eyebrow labels */
  --fs-sm:   0.82rem;   /* metadata */
  --fs-base: 0.9rem;    /* UI body, buttons */
  --fs-md:   1rem;      /* paragraph */
  --fs-lg:   1.05rem;   /* lead/subtitle */
  --fs-xl:   1.25rem;   /* card title */
  --fs-2xl:  1.6rem;    /* section title (mobile) */
  --fs-3xl:  2.4rem;    /* section title (desktop) */
  --fs-hero: 3.4rem;    /* h1 hero */

  /* WEIGHTS */
  --fw-regular:  400;
  --fw-medium:   500;
  --fw-semibold: 600;
  --fw-bold:     700;

  /* LINE HEIGHTS */
  --lh-tight:   1.15;   /* hero h1 */
  --lh-snug:    1.25;   /* card titles */
  --lh-base:    1.6;
  --lh-relaxed: 1.7;

  /* LETTER SPACING */
  --tracking-normal:  0;
  --tracking-tight:   -0.02em;
  --tracking-wide:    0.5px;     /* badges */
  --tracking-wider:   1px;       /* small caps */
  --tracking-eyebrow: 1.5px;     /* section labels */

  /* RADIUS */
  --radius-sm:   6px;    /* buttons */
  --radius:      8px;    /* default */
  --radius-md:   12px;   /* cards */
  --radius-lg:   16px;   /* feature cards */
  --radius-xl:   24px;   /* large feature cards */
  --radius-pill: 999px;

  /* SHADOWS (soft, enterprise B2B) */
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.06);
  --shadow-md: 0 4px 16px rgba(0,0,0,0.08);
  --shadow-lg: 0 12px 40px rgba(0,0,0,0.12);
  --shadow-card-hover: 0 6px 20px rgba(0,0,0,0.08);
  --shadow-glow-teal: 0 0 20px rgba(var(--color-primary-rgb), 0.25);
  --shadow-glow-teal-strong: 0 0 32px rgba(var(--color-primary-rgb), 0.4);

  /* SPACING (4px scale) */
  --space-1:  4px;
  --space-2:  8px;
  --space-3:  12px;
  --space-4:  16px;
  --space-5:  20px;
  --space-6:  24px;
  --space-8:  32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-16: 64px;
  --space-20: 80px;
  --space-24: 96px;     /* section padding top/bottom */
  --space-28: 112px;

  /* TIMINGS */
  --ease-out-soft: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-spring:   cubic-bezier(0.34, 1.56, 0.64, 1);
  --dur-fast: 0.15s;
  --dur-base: 0.3s;
  --dur-slow: 0.7s;

  /* LAYOUT */
  --container-max: 1200px;
  --nav-height: 72px;

  /* LAYERS. Named, so nothing ever reaches for 999. */
  --z-sticky:  10;
  --z-overlay: 20;
  --z-sheet:   30;
  --z-toast:   40;

  /* The touch target, and the app bar's height so a second sticky layer can
     clear it rather than hide behind it. */
  --tap:    44px;
  /* One gutter for the whole page. The bar and the content below it must use
     the same value or the title sits at a different distance from the edge
     than the data it names. */
  --gutter: 20px;
  --hdr-h: 72px;

  /* MOBILE SAFE AREA */
  --safe-bottom: env(safe-area-inset-bottom, 0px);
  --safe-top: env(safe-area-inset-top, 0px);
}

/* Border-box first. Without it, any full-width element that also carries
   padding is wider than its container: the page grows a horizontal scrollbar
   and whatever sits at the right edge, usually a summary figure, is clipped. */
*, *::before, *::after { box-sizing: border-box; }

/* JET uses 17px html base, NOT 16. Sets the rem scale. */
html { font-size: 17px; }

body {
  margin: 0;                       /* the browser default is 8px on every side */
  font-family: var(--font-body);
  color: var(--color-text);
  background: var(--color-bg);
  line-height: var(--lh-base);
  -webkit-font-smoothing: antialiased;
  font-feature-settings: "ss01", "cv01";
}
```
