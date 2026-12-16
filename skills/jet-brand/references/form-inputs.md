# jet-brand: Form inputs

> Part of the `jet-brand` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Forms (input fields)

```css
/* Height is stated, never derived. An input takes its height from padding plus
   line-height and a flex select collapses to its min-height, so side by side
   they land a few pixels apart and the toolbar reads as assembled rather than
   designed. A textarea is the one control that grows: see the override below. */
.form-input {
  width: 100%;
  height: var(--tap);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  font-size: var(--fs-base);
  font-family: var(--font-body);
  color: var(--color-text);
  background: var(--color-white);
  transition: border-color var(--dur-fast);
}

.form-input:focus-visible {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(var(--color-primary-rgb), 0.25);
}

/* Placeholder is text and carries the same 4.5:1 floor as body copy. The
   light gray that reads as "elegant" is the most common contrast failure. */
/* A textarea is the only control that grows. Height becomes a floor, and the
   native resize handle is off because dragging it breaks the layout. */
textarea.form-input { height: auto; min-height: calc(var(--tap) * 2); resize: none; }

/* Hover is required on every interactive element, not only focus. A control
   that does not answer the pointer reads as inert. */
.form-input:hover:not(:disabled) { border-color: var(--color-text-muted); }

.form-input::placeholder { color: var(--color-placeholder); }

.form-input:disabled { background: var(--color-surface); cursor: not-allowed; opacity: 0.7; }
.form-input[aria-invalid="true"] { border-color: var(--color-danger); }
.form-input[aria-invalid="true"]:focus-visible {
  box-shadow: 0 0 0 3px rgba(var(--color-danger-rgb), 0.25);
}

.form-label {
  display: block;
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  color: var(--color-text-muted);
  margin-bottom: var(--space-1);
}

.form-label .req { color: var(--color-danger); margin-left: 2px; }

/* Select. `appearance: base-select` styles the closed box AND lets the browser
   draw the option list in the top layer, so it keeps keyboard support,
   type-ahead, and screen readers, and it cannot be clipped inside a scrolling
   modal. `appearance: none` styles only the closed box and leaves an OS-drawn
   list that looks foreign. See /jet-ui-quality for when a hand-built listbox is
   still the right call. */
select.form-input {
  -webkit-appearance: none;
  appearance: none;
  padding-right: 32px;
  /* Round caps and joins, because this chevron sits beside Material Symbols
     Rounded. A squared arrow inside a rounded icon set is the tell that the
     control was styled separately from everything around it. */
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236E7380' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
}

@supports (appearance: base-select) {
  /* BOTH halves opt in. Set on the select alone this styles the closed box and
     leaves an OS-drawn option list, which looks like the CSS silently failed. */
  select.form-input, select.form-input::picker(select) { appearance: base-select; }
  select.form-input {
    background-image: none;
    padding-right: var(--space-3);
  }
  /* Chrome applies the `border` shorthand here but ignores a later
     `border-color` longhand. Use the shorthand for hover and open states. */
  select.form-input:hover { border: 1px solid var(--color-primary); }
  /* The picker icon is REPLACED, not merely positioned. Untouched it renders the
     browser's own disclosure triangle in the body font: a sharp arrow inside a
     rounded icon set, and the background-image fallback cannot help because
     base-select turns it off. */
  select.form-input::picker-icon {
    content: 'expand_more';
    font-family: 'Material Symbols Rounded'; font-size: 20px;
    font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20;
    color: var(--color-placeholder);
    display: block;
    align-self: center;
    flex: none;              /* without this the icon stretches to the line box */
    margin-left: auto;
    transition: rotate var(--dur-fast);
  }
  select.form-input:open::picker-icon { rotate: 180deg; }

  /* Opting the picker in is only half the job. Left unstyled it renders the
     browser's base appearance: square corners, a hard border, and a checkmark
     in the body font. The closed control then looks designed and the open list
     looks like a different product, which is the complaint people report as
     "the dropdown is still the browser default". */
  /* The list must line up with the control it belongs to, in both directions.
     Horizontally: the option's text sits inside TWO boxes, the picker's padding
     and the option's own, so those two plus the picker border have to add up to
     the control's padding plus its border, or every label is a few pixels right
     of the closed value. Here 1 + 4 + 12 matches the control's 1 + 16.
     Width: `anchor-size` stops the list being NARROWER than the control, but a
     list still grows past a control too small for its own longest option, and
     that overhang is what reads as misaligned. Size the control to its longest
     option and the two edges meet. */
  select.form-input::picker(select) {
    min-width: anchor-size(width);
    box-sizing: border-box;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg);
    background: var(--color-white);
    padding: var(--space-1);
    margin-top: var(--space-1);
    font-family: var(--font-body);
    font-size: var(--fs-base);
    color: var(--color-text);
  }
  select.form-input option {
    display: flex; align-items: center; gap: var(--space-2);
    min-height: 36px; padding: 0 var(--space-3);
    border-radius: var(--radius-sm);
    color: var(--color-text); background: transparent;
  }
  select.form-input option:hover,
  select.form-input option:focus { background: var(--color-surface); }
  select.form-input option:checked {
    background: rgba(var(--color-primary-rgb), .12);
    color: var(--color-primary-dark);
    font-weight: var(--fw-semibold);
  }
  /* The default tick is a text glyph. Replace it so it matches the icon set,
     and reserve its space on every row so the labels do not shift. */
  select.form-input option::checkmark {
    content: 'check';
    font-family: 'Material Symbols Rounded'; font-size: 16px;
    font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20;
    order: 1; margin-left: auto; color: var(--color-primary);
  }
  select.form-input option:not(:checked)::checkmark { visibility: hidden; }
}
```
