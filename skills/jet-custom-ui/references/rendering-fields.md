# jet-custom-ui: Rendering the form's own fields

> Part of the `jet-custom-ui` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Rendering the form's fields

Inside `custom_UI` there is no JET-rendered input. Every field on the form is
markup you write, so every JET field type has to become a control you built.
None of them ship as a browser default.

Full mapping: [`/jet-ui-quality`](../../jet-ui-quality/SKILL.md). The short version of what each type
becomes:

| `field_type` | Renders as |
|---|---|
| `text`, `email`, `url`, `barcode` | Styled text input with all eight states. `barcode` adds a scan trigger |
| `phone` | Styled text input with `inputmode="tel"` |
| `textarea` | Styled textarea, auto-growing, native resize handle removed |
| `numeric`, `currency` | Text input with `inputmode`, custom stepper. Never `<input type="number">`, whose spinner cannot be styled |
| `date`, `datetime`, `time` | Custom calendar and clock popovers. Never `<input type="date">`, `type="datetime-local">` or `type="time">` |
| `dropdownprepopulated` | `<select>` over `dropdowndata`, styled with `appearance: base-select` |
| `dropdown` | Custom combobox that also accepts a new value |
| `checkbox` | `appearance: none` plus a drawn mark. Store `X` or `O`, not `on` |
| `gps` | Read-only pair with a "use my location" action |
| `file`, `videoUpload` | Custom drop zone. Never a bare `<input type="file">` |
| `signature`, `freeDrawing` | Pointer-driven canvas, sent as a PNG file part (`canvas.toBlob`) |
| `camera-low`, `camera`, `camera-hight` | Capture trigger plus preview and retake |
| `videourl` | URL input with a thumbnail preview |
| `resource` | Multi-file list bound to the record's resource room |
| System / auto (13, and `id_row`) | Never rendered as inputs. Display only, or omit |

Two JET-specific traps when wiring these to the API:

- **`checkbox` stores `X` or `O`**, not the browser's `on`. Read
  `el.checked ? 'X' : 'O'` before sending.
- **`date` expects `YYYY/MM/DD` and `time` expects `HH:MM`.** A custom control
  gives you the formatting for free, which is part of why the native ones are a
  poor fit: their value format is locale-dependent and browser-dependent.
