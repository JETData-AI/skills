# jet-api-v3-admin: Fields

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Field mapping (4 + 2 helpers)

### `createFieldMapping`

Add a field to a form.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createFieldMapping" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "field_name=Email" \
  -F "field_label=Email Address" \
  -F "field_type=email" \
  -F "is_required=1" \
  -F "field_order=2"
```

**Response:**
```json
{ "status": "success", "message": "Field mapping created successfully", "id_field": 100 }
```

**Params:**

| Param | Required | Notes |
|-------|----------|-------|
| `id_form` | Yes | Form to add field to |
| `field_name` | Yes | Unique identifier (column name). **No spaces and no dots** — see the rule below. **Choose it deliberately — it is the exact string every integration will send, record writes match it case-sensitively, and it is not editable from the JET UI.** Renaming it later (via `updateFieldMapping`) is a breaking change for every caller writing to that field, and their writes will keep reporting success while storing nothing. Rename the `field_label` instead when only the display text should change. |
| `field_type` | No | Default `text`. Match one of the values from the **Field Types reference** below — **exactly**. A `field_type` outside that list is stored verbatim and the field behaves as untyped: no format validation, every value accepted. System-managed types (`userInsert`, `ipInsert`, `gps-insert`, `timestampserver`, `dropdownowneruser`, etc.) additionally stop auto-populating. Note that `getFieldMappings` echoes back whatever was sent, so reading the type back does **not** confirm the field is typed — to verify, write a deliberately invalid value and check it is rejected. Pre-validate the name against the reference before sending. |
| `field_label` | No | Display label. Defaults to empty `""` if omitted (no fallback to field_name) |
| `is_required` | No | `0` or `1`. Treat as UI hint — validate required fields client-side before submitting. |
| `is_readonly` | No | `0` or `1` |
| `dropdowndata` | No | Comma-separated options for `dropdownprepopulated` (NOT pipe `|`) |
| `id_listbox` | No | Linked form ID for relationship dropdowns |
| `listbox_show_field` | No | Display field for linked dropdown |
| `min_length` | No | Min input length. **Stored as configuration; record writes through the API do not check it** — enforce in your app |
| `max_length` | No | Max input length. **Stored as configuration; record writes through the API do not check it** — enforce in your app |
| `field_order` | No | Display order (default 0) |

**Note:** Use `dropdowndata` to supply the option list. Other names (e.g. `field_options`) are not read.

> **`field_name` must not contain a space or a dot.** Unlike `form_name`, `group_name` and
> `field_label` — which are display text and take spaces freely — `field_name` is sent as a **request
> key** on every record write. Spaces and dots do not survive that round trip, so a field named
> `Cam Low` or `Item.Qty` can never receive a value: `createRecord` and `updateRecord` return
> `"Record added successfully"` / `"Record updated successfully"` and store nothing, and
> `Search_Cam Low` is rejected as no filter at all. `createFieldMapping` accepts the name and
> `getFieldMappings` reads it back, so nothing warns you.
>
> Use `Cam_Low` or `CamLow` and put `Cam Low` in `field_label` — that is what the UI displays anyway.
> Underscores, hyphens, plus signs and camelCase are all safe; only space and dot are lost.
>
> ```bash
> # Wrong — the field is created, then silently unwritable forever
> -F "field_name=Cam Low"     -F "field_label=Cam Low"
> # Right
> -F "field_name=Cam_Low"     -F "field_label=Cam Low"
> ```
>
> Inheriting a project that already has such a field? `getRecords` still returns it, and
> `createRecordsBatch` can still write it (its JSON body preserves the key) — but rename it when you
> can, treating the rename as a breaking change for anything already writing to that form.

> **Field constraints are configuration, not server-side rules — enforce them in your app.**
> `is_unique`, `max_length`, `min_length` and `is_required` are all stored and read back by
> `getFieldMappings` exactly as you set them, but **record writes through the API do not apply any of
> them**: a field marked unique accepts the same value twice, a `max_length=10` field accepts 50
> characters, and a required field can be omitted. Treat them as declarations of intent for your own
> validation layer and for the JET UI, and do the checking before you write. This matters most for
> `is_unique`, which is often the thing that makes a retry safe after a timeout — check the value with
> `searchRecords` before writing, and note that this is not atomic, so it narrows the window rather
> than closing it. Format validation is different: `email`, `numeric`, `currency`, `date`, `time`,
> `datetime`, `gps`, `url` and `dropdownprepopulated` **are** checked server-side and return
> field-specific errors.

**Extended field-config attributes.** These attributes are wired up by `createFieldMapping` — pass them on the create call and they take effect. They're part of the 26-attribute `getFieldMappings` response shape:

| Param | Controls |
|-------|----------|
| `is_unique` | Marks the field as unique. **The API's record writes do not check it** — see the note below |
| `unique_allow_samevalue` | Companion to `is_unique`: permit an existing row to keep its own value |
| `allow_multiselect` | Allow multiple selections in the UI. **API writes refuse a multi-value** (every separator tried); a single value is accepted |
| `allow_multiedit` | Allow multi-record editing (a UI setting; `updateRecords` on newer builds ignores it) |
| `alphanumeric_sort` | Sort the choices A to Z in the UI. Stored and read back; `getRecords` ordering is unaffected |
| `load_list_parent_data` | On a `list` field: copy the chosen record's same-named fields into this record (UI behaviour) |
| `user_groups` | Restrict the field to permission groups (comma-separated ids). **Enforced by the engine on reads**: absent from every read for non-members, admins included. Never on the owner field |
| `field_masked` | On `text`: an input mask (`9` digit, `a` letter, `*` either, anything else literal). **Applied by the UIs only**; API writes store anything. On `displayQR`: the id of the source field |
| `tips` | Helper text shown with the field |
| `on_change_action` | Action to run when the field value changes (stored; not run by the API) |
| `set_def_date_time` | On `date` / `datetime`: the value a new record starts with (`YYYY/MM/DD` or `YYYY/MM/DD HH:MM`). On JET 6.1 only the UIs fill it; API writes do not. On a Gen7 server from engine extension 1.171.0 it is a default value for choice, text and number fields too, and the server fills it in on every way of adding a record: see [gen7-site-admin.md](gen7-site-admin.md), "A field's default value" |

> **Configure field attributes on create or update.** `createFieldMapping` persists these attributes on a new field, and `updateFieldMapping` applies them to an existing field. Pass an attribute on either call to set it up front or change it later.

Unknown attribute names (e.g. `field_options`, or anything not on the param tables) are ignored — no error. Use the exact names above.

**Field-level `user_groups` and API reads.** `user_groups` restricts a field to specific permission groups, and the JET admin UI honors that restriction. Through the V3 API, a field carrying a `user_groups` value is omitted from `getRecords` for every caller, so enforce field-level visibility in your app rather than relying on `user_groups` — and leave `user_groups` unset (or `""`) on any field that must be readable through the API.

**Verify:** `getFieldMappings(id_form)` returns the new field. Confirm `field_type` matches what you sent, `field_label` is populated (defaults to empty string `""` if you omitted it — no fallback to `field_name`), and any extended attributes you set (e.g. `is_unique`) show your value. For `dropdownprepopulated`: `dropdowndata` should be a comma-separated string matching your input.

### `updateFieldMapping`

Updates an existing field's attributes — both the core attributes (`field_label`, `is_required`, `is_readonly`, `field_order`, `dropdowndata`, length bounds) and the extended field-config attributes (`is_unique`, `allow_multiselect`, `tips`, `field_masked`, `alphanumeric_sort`, `on_change_action`, `set_def_date_time`, etc.). Pass the attributes you want to change and they persist on the field.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updateFieldMapping" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_field=100" \
  -F "field_label=Customer Email" \
  -F "is_required=0"
```

### `deleteFieldMapping`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=deleteFieldMapping" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_field=100"
```

### `getFieldMappings`

List all field mappings for a form.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getFieldMappings" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42"
```

**Response (each field has 26 attributes):**
```json
{
  "status": "success",
  "fields": [
    {
      "id_field": "100",
      "id_form": "42",
      "field_name": "Email",
      "field_label": "Customer Email",
      "field_type": "email",
      "is_required": "0",
      "is_readonly": "0",
      "dropdowndata": "",
      "field_order": "2",
      "is_active": "1",
      "is_unique": "0",
      "min_length": "0",
      "max_length": "0",
      "load_list_parent_data": "0",
      "user_groups": "",
      "field_masked": "",
      "allow_multiselect": "0",
      "allow_multiedit": "0",
      "id_listbox": "0",
      "listbox_show_field": "",
      "alphanumeric_sort": "0",
      "unique_allow_samevalue": "0",
      "tips": null,
      "create_date": "2026-04-26 10:00:00",
      "on_change_action": null,
      "set_def_date_time": null
    }
  ]
}
```

### `getFormFields`

Simplified field list (name, label, type only). Useful for trigger condition dropdowns.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getFormFields" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42"
```

**Response:**
```json
{
  "status": "success",
  "fields": [
    { "field_name": "Name", "field_label": "Customer Name", "field_type": "text" },
    { "field_name": "Email", "field_label": "Customer Email", "field_type": "email" }
  ]
}
```

### `getFormsList`

Simplified form list.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getFormsList" \
  -F "project=myproject" \
  -F "session_key=$SK"
```

**Response:**
```json
{
  "status": "success",
  "forms": [
    { "id_form": "42", "form_name": "Customers", "form_type": "form", "id_parent_form": "0", "form_id": "0" }
  ]
}
```

**Triggers & automations** — moved to [`/jet-automation`](../../jet-automation/SKILL.md), which now owns the full trigger surface (config language + create/read/update/delete API, history, event/action types, custom trigger actions).
