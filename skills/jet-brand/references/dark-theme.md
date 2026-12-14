# jet-brand: Dark theme

> Part of the `jet-brand` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Dark theme (the Gen7 screens' palette)

The Gen7 screens offer Light, Dark and the device's theme. Their dark palette is the one below, value for value from
the screens' own token file. Use exactly these values for a dark JET UI; do not invent a dark navy of your own (pages
built before this list drifted to `#0f1b2d`, `#e3e9f2` and `#f4f7fb`, which sit visibly off the screen around them).

Dark changes these tokens and nothing else; every other token keeps its light value (the teal, the semantic colours,
the fonts):

```css
:root[data-theme="dark"] {
  --color-bg:#0E1117; --color-surface:#161B24; --color-surface-2:#1E2430;
  --color-border:#2A313D; --color-text:#E7EAF0; --color-text-muted:#9AA3B2;
  --color-placeholder:#7A8396;
  --color-primary-light:#0C2E31;
  /* Navy is text in this system (links, ghost buttons). #194E95 reads 2.1:1 on a dark surface, so dark takes a
     lightened navy (about 8:1). The one navy FILL, with white text on it, stays brand navy. */
  --color-secondary:#8AB4E8;
  --color-action-aa:#194E95;
  --chip-neutral-bg:#222A36; --chip-neutral-fg:#C2CAD6;
  --chip-info-bg:#0E2E33;    --chip-info-fg:#5FD3DD;
  --chip-good-bg:#11301F;    --chip-good-fg:#6FD89D;
  --chip-warn-bg:#33260F;    --chip-warn-fg:#E7B861;
  --chip-bad-bg:#3A1A18;     --chip-bad-fg:#F0917F;
  --color-selected:#5FD3DD;  --color-on-selected:#0E1117;
  --shadow-sm:0 1px 3px rgba(0,0,0,.4);
  --shadow-md:0 4px 16px rgba(0,0,0,.45);
  --shadow-lg:0 12px 40px rgba(0,0,0,.55);
  --shadow-card-hover:0 6px 20px rgba(0,0,0,.5);
  color-scheme: dark;
}
```

`--color-surface-2` (`#EEF1F5` in light) is the second surface the screens use for wells, hovered rows and
segmented controls.

Rules for dark:

- **Select dark with the attribute, not the media query**, in anything that may run inside a JET screen. A custom
  page writes its dark styles under `:root[data-theme="dark"]` only; the Gen7 engine sets that attribute when the
  person's theme is dark. On JET 6.1 and in the JET mobile app nothing sets it, so the page stays light inside their
  light screens. `@media (prefers-color-scheme: dark)` would turn the page dark inside a light screen on any phone set
  to dark. (`/jet-custom-ui` → On a Gen7 server → Dark and light.)
- **A custom page on a Gen7 server can link the tokens instead of copying them:** `/JET7/css/tokens-page.css` holds
  every token above, light by default and dark only under the attribute, plus the self-hosted fonts. Never link the
  screens' own `/JET7/css/tokens.css` from a page: it follows the device by itself.
- **A styled `<button>` needs `appearance: none`.** In dark the browser paints its own button background and border
  over yours; it does not show in light, so nobody meets it until a viewer picks Dark.
- Keep `color-scheme` in step with the theme (`dark` under the attribute), so scrollbars, the native date and select
  pop-ups and autofill follow it.
- The teal fill keeps white text in both themes; status text on a tint uses the chip pairs above, never the semantic
  colours on their own.
