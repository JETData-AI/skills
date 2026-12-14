# jet-ui-quality: Controls

> Part of the `jet-ui-quality` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Controls: styled, and rebuilt only with a reason

Every control below is styled against the token contract above and carries all
eight states (default, hover, focus-visible, active, selected, disabled,
loading, error), plus an open or close transition where it opens.

**Styling a native control and rebuilding it are different decisions.** A JET
app is a product surface, and on a product surface the failure mode is not
plainness, it is strangeness without purpose: invented affordances for standard
tasks, form controls that behave almost like the ones the user knows. Rebuilding
a control costs keyboard support, type-ahead, screen-reader semantics, and the
browser's top-layer rendering, and you have to re-earn every one of them.

So the test is: **style it first; rebuild it only when the native control cannot
be made to do the job, and say which job.** A stated reason is the requirement.
"Native looks generic" is not one.

Three worked answers, so this is not re-decided per app:

- **Select: style it, don't rebuild it.** `appearance: base-select` inside
  `@supports` styles the closed box and still lets the browser draw the option
  list in the top layer, which keeps keyboard, type-ahead and screen readers and
  cannot be clipped inside a scrolling modal. A listbox hand-built from `div`s
  loses all four. Reach for a hand-built listbox only when the options need
  markup a native option cannot hold, such as a two-line row with an avatar.
- **Scrollbar: tint it, don't rebuild it.** `scrollbar-width` and
  `scrollbar-color`, per the baseline above.
- **Checkbox: rebuild it.** This one earns it, and the reason is narrow. It has
  exactly two visual states and no popup, so nothing is lost, while
  `accent-color` inherits the OS shape and renders gray on some platforms.

**Working, paste-ready code for every field-type control below lives in
`jet-brand/assets/preview/controls.html`.** Open it in a browser to try each
one, then copy the block you need. The chrome controls in the next table are
specified here but not yet implemented there.

| Control | Requirement |
|---|---|
| Modal, drawer | `<dialog>` or a portal. Closes on X (top right), Esc, and overlay click. Focus trapped, focus restored on close |

**Trapping focus is the half that gets skipped.** Moving focus into an overlay and
restoring it on close are both easy to remember, and a hand-built sheet passes a
casual check with neither trap nor background guard: measured on a real drawer,
focus moved in correctly, Escape closed it, focus returned to the opener, and a
keyboard user could still Tab straight out into the page behind it.

`<dialog>` opened with `showModal()` traps focus for you. Anything else needs the
background made inert, which is one attribute and also hides it from a screen
reader:

```js
function openSheet(sheet, app) {
  app.inert = true;                       // everything behind stops being reachable
  sheet.hidden = false;
  sheet.querySelector('input, button, select, textarea')?.focus();
}
function closeSheet(sheet, app, opener) {
  sheet.hidden = true;
  app.inert = false;
  opener?.focus();                        // put the user back where they were
}
```

Check it by focusing something behind the overlay and confirming focus does not
land there. A trap that is only tested by pressing Tab a few times passes by
accident.

| Toast | Custom, stacked, auto-dismiss, pause on hover |
| Tooltip | Popover API or portal. Never the `title` attribute |
| Table | Custom sort, sticky header, empty state, loading skeleton, row hover |
| Radio | `appearance: none` plus a custom mark. `accent-color` is a fallback, not the design |

### A stepper needs an increment worth guessing

A stepper is right when the range is bounded, the step is obvious, and the common
value sits near the default. A quantity of 0 to 99 stepping by 1 meets all three.

**Money meets none of them, so a currency field never gets one.** Amounts are
unbounded and share no natural step: in rupiah, 250.000 and 18.500.000 are both
ordinary values, and at a step of 50.000 the second one costs 360 taps. Every
accounting product settles this the same way, and the GOV.UK Design System states
it directly: money is a text input with the symbol as a prefix and no spinner.

Half a stepper is worse than none. A currency field that dropped its minus to make
room for a prefix, keeping a lone `+`, is a control that shipped from this very
rule being absent.

What a currency field does instead:

| | |
|---|---|
| Symbol | A prefix inside the field, not in the placeholder or the help text |
| Digits | Right-aligned, `font-variant-numeric: tabular-nums`, `inputmode="decimal"` |
| Grouping | Applied **on blur only**. Grouping while the caret is in the field moves it under the user's hands |
| What you send | The bare digits, kept on the element, never the grouped display string |
| Magnitude | Echoed below the field |

**The magnitude echo is the part that earns its place.** The real error on an
amount field is a digit-count slip, and 250.000 against 2.500.000 is invisible
when scanning. A stepper cannot catch that; a line reading `250 rb` against
`2,5 jt` catches it immediately, which is why banking apps all carry one. One
expression produces it in any locale, with no lookup table:

```js
new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })
// id-ID: 250000 -> "250 rb"   18500000 -> "18,5 jt"
// en-US: 250000 -> "250K"     18500000 -> "18.5M"
```

Working code for both controls is in `jet-brand/assets/preview/controls.html`.

### JET field types

A custom UI replaces the JET record grid, so your HTML renders every field on
the form itself. Each `field_type` becomes the control below. This table is the
contract: if a screen shows the field type, it shows that control.

| `field_type` | Control | Why not native |
|---|---|---|
| `text`, `email`, `url` | Styled text input, eight states | Native is unstyled rather than wrong |
| `barcode` | Text input plus scan trigger | No native equivalent |
| `textarea` | Auto-growing textarea, `resize: none` | The native resize handle breaks the layout |
| `numeric` | Text input with `inputmode`, plus a stepper **only when the range is bounded** | The `<input type="number">` spinner cannot be styled, and the scroll wheel changes the value by accident |
| `currency` | Prefixed text input, digits right-aligned, grouped on blur, magnitude echoed. No stepper | Same spinner problem, and money has no increment a stepper could offer |
| `date` | Custom calendar popover | `<input type="date">` renders a different widget in every browser |
| `time` | Custom time popover | `<input type="time">` cannot be styled, and its 12h/24h format follows the operating system rather than your form |
| `datetime` | Calendar plus time in one popover | Same, and `datetime-local` is inconsistent across browsers |
| `dropdownprepopulated` | `<select>` over `dropdowndata`, styled with `appearance: base-select` | Styled, not rebuilt: the picker stays in the top layer |
| `dropdown` | Combobox that also accepts a new value | No native equivalent |
| `checkbox` | `appearance: none` plus a drawn mark | Native cannot be sized or colored reliably |
| `gps` | Read-only pair plus a "use my location" action | No native equivalent |
| `file`, `videoUpload` | Drop zone with name, size, progress, remove | A bare file input shows an OS-styled button and no feedback |
| `signature`, `freeDrawing` | Pointer canvas exported to a data URL | No native equivalent |
| `camera-low`, `camera`, `camera-hight` | Capture trigger, preview, retake | No native equivalent |
| `videourl` | URL input with a thumbnail preview | No native equivalent |
| `resource` | Multi-file list bound to the record's resource room | No native equivalent |
| System / auto (12) | Never an input. Display only, or omit | Server-owned values |

Match the stored format when sending: `checkbox` is `X` or `O` (not the
browser's `on`), `date` is `YYYY/MM/DD`, `time` is `HH:MM`, `datetime` is
`YYYY/MM/DD HH:MM`, `gps` is `lat,lng`. Owning the control is what makes these
exact, which is a second reason the native ones are a poor fit: their value
format follows the browser and the OS locale.

The `select.form-input` rule in `jet-brand` is there for a quick prototype,
where a styled native select is enough to show a layout. On a screen that ships
to a user, build the listbox.

Overlays must escape clipping: `<dialog>`, the Popover API, `position: fixed`,
or a portal. Never `position: absolute` inside a container with
`overflow: hidden` or `overflow: auto`.
