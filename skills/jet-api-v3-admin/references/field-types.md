# jet-api-v3-admin: Field types

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Field types — quick reference

Use as `field_type` value in `createFieldMapping`. See [`/jet-api-v3`](../../jet-api-v3/SKILL.md) for read/write formats.

### User input (18)

| Type | Internal name | Validation (V3) |
|------|---------------|-----------------|
| Text | `text` | None |
| Textarea | `textarea` | None |
| Numeric (validated) | `numeric` | Yes — numeric format |
| Currency | `currency` | Yes — numeric |
| Email | `email` | Yes — RFC pattern |
| Date | `date` | Yes — `YYYY/MM/DD` |
| Time | `time` | Yes — `HH:MM` |
| DateTime | `datetime` | Yes — `YYYY/MM/DD HH:MM` |
| URL | `url` | Yes — must include protocol |
| GPS | `gps` | Yes — `lat,lng` format |
| Checkbox | `checkbox` | Yes — `X`/`O`/`1`/`0`/`true`/`false` |
| Dropdown (dynamic) | `dropdown` | None — users add freely |
| Dropdown (static) | `dropdownprepopulated` | Validated against `dropdowndata` if set |
| Barcode | `barcode` | None |
| Phone | `phone` | Yes — rejects free text |
| List | `list` (Link to a record) | Yes. The value is the `id_row` of a record of the linked form (`id_listbox`). Gen7 from engine extension 1.172.0 refuses a number that no record of that form has now |
| Memo | `memo` | None. Pairs with the `onMemoChange` trigger event |
| Textbox | `textbox` | None |

### Display-only (1)

Carries no data. The JET UI renders it; the API returns nothing for it. You will meet these
in `getFieldMappings` when you build a custom UI for an existing form, and the only thing to
do with them is **not render an input**.

| Type | Internal name |
|------|---------------|
| Section header | `textheader` — a visual divider between groups of fields |

Other UI-rendered field types exist that behave the same way: the JET UI draws something from
the record, and the API returns an empty value. Build the equivalent yourself in a custom UI
rather than reading the field.

### Media (12)

| Type | Internal name |
|------|---------------|
| Signature | `signature` |
| Free Drawing | `freeDrawing` |
| Camera (low) | `camera-low` |
| Camera (standard) | `camera` |
| Camera (high) | `camera-hight` (note: typo intentional, NOT `camera-high`) |
| File | `file` |
| Resource Room | `resource` (auto-generates `resource-XXXXXXXXXXXX` room ID on createRecord; populate the room via `uploadResourceFile` — see `/jet-api-v3 → Resource rooms`) |
| Video Upload | `videoUpload` |
| Video URL | `videourl` (storage: plain URL string; UI wraps in `<iframe>` for display only) |
| Document Room | `document` — a second room type on the **same API as `resource`**. Auto-generates a `document-XXXXXXXXXXXX` id on `createRecord`, and `getResourceRooms(id_form)` lists it alongside resource rooms with `field_type: "document"`. Use the resource methods (`uploadResourceFile`, `getResourceFiles`, …) against that id. Differs from `resource` in how the JET UI presents it, not in how you call it |
| Discussion Room | `discussion-room` — auto-generates a `room-XXXXXXXXXXXX` id on `createRecord`, listed by `getDiscussionRooms(id_form)` under `discussions[].id_discussion`. Message lifecycle via the discussion methods (`createDiscussionMessage`, `getDiscussionMessages`, …) — see `/jet-api-v3` |
| Chat Room | `chatroom` |

> **The three camera tiers apply to in-app photo capture, not to API uploads.** `camera-low`,
> `camera` and `camera-hight` set the quality the JET mobile app captures at, which is a client-side
> decision made at the moment the photo is taken. On the API path there is no capture step: an image
> uploaded through `createRecord` or `updateRecord` is stored **byte-for-byte**, identical across all
> three types — same bytes, same dimensions, same stored HTML. Choosing `camera-hight` does not
> improve a file you upload, and `camera-low` does not shrink one. Size and quality are yours to
> control before you send: resize or recompress client-side, and pick the tier for how the field
> should behave in the mobile app.

### System / auto (13) — add manually

These don't auto-create with `createForm`. Add via `createFieldMapping`. **Use `field_name` (friendly), `field_type` (JET internal type), and `field_label` (display) — three different values per field, not interchangeable.**

> **Do NOT add `id_row` via `createFieldMapping`.** `id_row` is the server-generated primary key written on record create — it has no `field_type` and no field mapping, and it already appears in every `getRecord` / `getRecords` response. You never need to add it, and the attempt costs you.
>
> The trap is that it looks like it works. `createFieldMapping` accepts the name and returns success, and the natural type to reach for is `autoincrement` — which numbers from 2, not from 1. You end up with a column named for the row id that is **one higher than the row id on every record**, and nothing reports an error. If you want the row id on screen, read `id_row` from the record you already fetched.
>
> The fields below are different: they DO need explicit `createFieldMapping` calls.

**Recommended (4)** — add to every form for the audit trail:

| `field_name` | `field_type` | `field_label` | Auto-populated? |
|--------------|--------------|---------------|-----------------|
| `Created_By` | `userInsert` | `Created By` | Yes (V3, "FirstName LastName" from session) |
| `Last_Updated_by` | `userUpdate` | `Last Updated by` | Yes (V3) |
| `Time_Created_Server` | `timestampserver` | `Time Created Server` | Yes |
| `Time_Updated_Server` | `lastupdatedserver` | `Time Updated Server` | Yes (on update) |

**Optional (9)** — add when needed:

| `field_name` | `field_type` | `field_label` | When to use |
|--------------|--------------|---------------|-------------|
| `owner` | `dropdownowneruser` | `Owner` | Pairs with `access_level=owner_access`. Auto-populated by V3 as `"FirstName LastName"` from session on `createRecord` / `updateRecord`. |
| `owner` | `dropdownownergroup` | `Owner` | Pairs with `access_level=owner_access_group`. Stores a permission group name (e.g. `"Role 1"`). **Not auto-populated** — caller must pass `owner=<GroupName>` on every write. Validated against existing permission groups; group IDs as numbers are rejected. |
| `Time_Created_Client` | `timestamp` | `Time Created Client` | Need client-side timestamp |
| `Time_Updated_Client` | `lastupdated` | `Time Updated Client` | Need client-side update time |
| `GPS_Created` | `gps-insert` | `GPS_Created` | GPS at creation |
| `GPS_Updated` | `gps-update` | `GPS_Updated` | GPS at update |
| `IP_Created` | `ipInsert` | `IP Created` | IP audit |
| `IP_Updated` | `ipUpdate` | `IP Updated` | IP audit on update |
| any name | `autoincrement` | e.g. `Ticket No` | Sequential per-form counter, populated by the server on `createRecord`. **Numbering starts at 2, not 1** — the first record in a form gets `2`. Do not send a value; the server supplies it |

For multi-file storage on a form, use the `resource` field type from the **Media** section above — see `/jet-api-v3 → Resource rooms` for the full lifecycle.
