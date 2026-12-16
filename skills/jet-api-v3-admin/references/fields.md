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
| `field_name` | Yes | Unique identifier (column name): a letter first, then letters, digits and underscores (see the rule below). **Choose it deliberately: it is the exact string every integration will send, record writes match it case-sensitively, and it is not editable from the JET UI.** **Do not rename it on a form that holds records:** values stay stored under the old name, so they disappear from every record until the old name is put back. Rename the `field_label` instead, or add a new field and copy the values. Some names are reserved and refused (`Description`, `Video`, `Project`, `Method`, and `Owner` unless the field is an owner field): `Description is kept for JET's own use. Choose another name.` A second field with the same name, whatever the case, is refused: `The form already has a field named Status.` |
| `field_type` | No | Default `text`. Match one of the values from the [field types reference](field-types.md) **exactly**. Any other value is refused: `Unknown field type: totally_made_up_type. Use one of the JET field types, for example ...` (compared exactly, so `Text` is refused too). |
| `field_label` | No | Display label. Defaults to empty `""` if omitted (no fallback to field_name) |
| `is_required` | No | `0` or `1`. Checked on every session-API save |
| `is_readonly` | No | `0` or `1`. Shapes the screen. To stop a change through the API, use Locked |
| `dropdowndata` | No | Comma-separated options for `dropdownprepopulated` (not the pipe character) |
| `id_listbox` | No | Linked form ID for relationship dropdowns |
| `listbox_show_field` | No | Display field for linked dropdown |
| `min_length` | No | Min input length. Checked on every session-API save (`Too short for field 'Code': 3 characters, the fewest is 5`) |
| `max_length` | No | Max input length. Checked on every session-API save |
| `field_order` | No | Display order (default 0) |

**Note:** Use `dropdowndata` to supply the option list. Other names (e.g. `field_options`) are not read.

> **`field_name` must not contain a space or a dot.** Unlike `form_name`, `group_name` and
> `field_label`, which are display text and take spaces freely, `field_name` is sent as a **request
> key** on every record write. The server refuses any other name:
> `The field name 'My Field' cannot be used. Start with a letter, then use only letters, digits and underscores.`
>
> Use `Cam_Low` or `CamLow` and put `Cam Low` in `field_label`: that is what the UI displays anyway.
>
> ```bash
> # Refused
> -F "field_name=Cam Low"     -F "field_label=Cam Low"
> # Right
> -F "field_name=Cam_Low"     -F "field_label=Cam Low"
> ```

> **Field rules are checked on every save through the session API.** `is_required`, `is_unique`,
> `max_length` and `min_length` are stored, read back by `getFieldMappings` exactly as you set them,
> and applied to every session-API save. Format validation applies as well: `email`, `numeric`,
> `currency`, `date`, `time`, `datetime`, `gps`, `url` and `dropdownprepopulated` return
> field-specific errors. `is_readonly` shapes the screen; to stop a change through
> the API, set the field to Locked or limit who may change it.

**Extended field-config attributes.** These attributes are wired up by `createFieldMapping`: pass them on the create call and they take effect. They are part of the `getFieldMappings` response shape:

| Param | Controls |
|-------|----------|
| `is_unique` | Marks the field as unique. Checked on every session-API save |
| `unique_allow_samevalue` | Companion to `is_unique`: permit an existing row to keep its own value |
| `allow_multiselect` | Allow multiple selections in the UI. Write one value per field through the API: API writes refuse a multi-value |
| `allow_multiedit` | Allow multi-record editing (a UI setting) |
| `alphanumeric_sort` | Sort the choices A to Z in the UI. Stored and read back; `getRecords` ordering is unaffected |
| `load_list_parent_data` | On a `list` field: copy the chosen record's same-named fields into this record (UI behaviour) |
| `user_groups` | Restrict the field to permission groups (comma-separated ids). Enforced on reads and saves: the field is absent from every read for anyone outside those groups, admins included, and a value they send for it is not stored. See the note below the table, and never set it on the owner field |
| `field_masked` | On `text`: an input mask (`9` digit, `a` letter, `*` either, anything else literal). On `displayQR`: the id of the source field |
| `tips` | Helper text shown with the field |
| `on_change_action` | Action to run when the field value changes (stored; not run by the API) |
| `set_def_date_time` | The field's default value (also sent as `default_value`). From engine extension 1.171.0 it applies to choice, text and number fields as well as `date` / `datetime`, and the server fills it in on every way of adding a record |
| `show_as` | On a Dropdown: `list` or `radio` (engine extension 1.101.0 or later) |
| `ai_protect` | `1` or `0`: Protect from AI (engine extension 1.173.0 or later) |

> **Configure field attributes on create or update.** `createFieldMapping` persists these attributes on a new field, and `updateFieldMapping` applies them to an existing field. Pass an attribute on either call to set it up front or change it later.

Unknown attribute names (e.g. `field_options`, or anything not on the param tables) are ignored, with no error. Use the exact names above.

**Field-level `user_groups` and the API.** A field limited with `user_groups` is returned to members of the listed groups and left out for everyone else, admins included, on saves as on reads: a value a caller outside the groups sends for it is not stored. An app that uses the API with one account reaches the field only if that account is in one of the groups. Leave `user_groups` unset (or `""`) on any field that every API caller must be able to read.

**Verify:** `getFieldMappings(id_form)` returns the new field. Confirm `field_type` matches what you sent, `field_label` is populated (defaults to empty string `""` if you omitted it: no fallback to `field_name`), and any extended attributes you set (e.g. `is_unique`) show your value. For `dropdownprepopulated`: `dropdowndata` should be a comma-separated string matching your input.

### `updateFieldMapping`

Updates an existing field's attributes: both the core attributes (`field_label`, `is_required`, `is_readonly`, `field_order`, `dropdowndata`, length bounds) and the extended field-config attributes (`is_unique`, `allow_multiselect`, `tips`, `field_masked`, `alphanumeric_sort`, `on_change_action`, `set_def_date_time`, etc.). Pass the attributes you want to change and they persist on the field.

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

**There is no Trash for a field.** It is removed at once. To take a field out of use, set `is_active=0` with `updateFieldMapping` instead: it leaves every read, and its values are back when you set `1`.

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

**Response (each field carries these attributes; newer engine extensions add `show_as`, `default_value` and `ai_protect`):**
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
      "set_def_date_time": ""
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

**Triggers & automations:** see [`/jet-automation`](../../jet-automation/SKILL.md), which now owns the full trigger surface (config language + create/read/update/delete API, history, event/action types, custom trigger actions).
