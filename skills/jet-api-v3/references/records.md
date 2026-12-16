# jet-api-v3: Reading and writing records

> Part of the `jet-api-v3` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Form discovery

### `getForms`

List all forms accessible to current user.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getForms" \
  -F "project=myproject" \
  -F "session_key=$SK"
```

**Response:**
```json
{
  "status": "success",
  "forms": [
    {
      "id_form": "42",
      "form_name": "Customers",
      "form_type": "form",
      "form_order": "1",
      "group_name": "Workspace"
    }
  ],
  "count": 1
}
```

**Per-form fields:**

| Field | Notes |
|-------|-------|
| `id_form` | Numeric form ID (as string) |
| `form_name` | Display name |
| `form_type` | One of `form`, `subform`, `custom`: see examples below |
| `form_order` | Display order in the JET UI |
| `group_name` | Category the form belongs to (e.g. `"Workspace"`, `"Test"`, `""` for ungrouped). Same value for every user who can see the form: this is the form's category, not the user's role group. |

Top-level `count` is the number of forms in the response (after role-based filtering).

**Sample per `form_type`:**

```json
// form_type=form: standard form, edit/list views provided by JET UI
{ "id_form": "39", "form_name": "Customer Master", "form_type": "form",
  "form_order": "10", "group_name": "Sales" }

// form_type=subform: linked to an owning form, populated via createSubformRecord
{ "id_form": "51", "form_name": "Order Lines", "form_type": "subform",
  "form_order": "2", "group_name": "" }

// form_type=custom: has custom_UI HTML stored; rendered as a full custom page in JET
{ "id_form": "52", "form_name": "Vehicle Master", "form_type": "custom",
  "form_order": "1", "group_name": "" }
```

What changes per `form_type`:

| `form_type` | What it means | Notable behaviors |
|-------------|---------------|-------------------|
| `form` | Standard form. | All record CRUD methods apply. Visible in the JET UI's regular forms list. |
| `subform` | Subform linked to an owning form. | Populate via `createSubformRecord` for owner-linked rows, or via `createRecord` on this `id_form` for orphan rows. See [subforms.md](subforms.md). |
| `custom` | Form has `custom_UI` HTML stored. | Use `getCustomForm` (admin) to read the HTML; record CRUD still works on the underlying `id_form`. See `/jet-api-v3-admin` for the Custom Form trio. |

### `getFormInfo`

Get metadata for one form including its fields.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getFormInfo" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42"
```

**Response:**
```json
{
  "status": "success",
  "form": {
    "id_form": "42",
    "form_name": "Customers",
    "access_level": "public"
  },
  "fields": [
    { "field_name": "Name", "field_label": "Full Name", "field_type": "text", "is_required": "1", "is_readonly": "0", "field_order": "1" }
  ]
}
```

Note: `getFormInfo` returns minimal form metadata (3 fields). For `form_type` and `group_name`, use `getForms` instead.

## Records CRUD

### `getRecords`

List records with pagination.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getRecords" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "limit=20" \
  -F "offset=0" \
  -F "order=desc"
```

**`order` sets direction only.** `getRecords` returns records in the order they were created (`id_row`), and `order=asc|desc` reverses that. It reads no sort-by-field parameter.

`searchRecords` always returns records in the order they were created.

**To sort by a field, use `queryRecords`** ([gen7-records.md](gen7-records.md)): it sorts on any field the caller may see, for the whole result and not only the page. Sorting client-side orders only what you fetched.

**Response:**
```json
{
  "status": "success",
  "data": [
    { "id_row": "1", "Name": "Acme Corp", "Status": "Active", "Email": "contact@acme.example.com" },
    { "id_row": "2", "Name": "Example Inc", "Status": "Pending", "Email": "hi@example.com" }
  ],
  "count": 2
}
```

**Pagination notes:**
- The response includes `total` (full record count for the form) and `truncated` (`true` when more rows exist beyond this page). Check `truncated` to know whether to fetch another page.
- `limit` defaults to **100** if the param is omitted. Pass `limit` explicitly when you need a known page size.
- Hard cap is **1000**. Passing `limit=5000` returns 1000 rows with `truncated: true`: page through the rest via `offset`.
- Provide a valid `limit`: a negative, zero, or non-numeric value (like `"abc"`) returns an error (`"Invalid limit. Provide a positive integer (max 1000)."`) rather than an empty success.
- `offset` defaults to 0, 0-indexed.
- `page` (1-indexed) is read too: `limit=20` with `page=3` starts where `offset=40` does, and when both are sent `page` is used.
- `count` field = number of rows in the current page (use `total` for the form-wide count).

### `getRecord`

Get single record by ID.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getRecord" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "id_row=1"
```

**Response:**
```json
{
  "status": "success",
  "data": { "id_row": "1", "Name": "Acme Corp", "Status": "Active" }
}
```

Note: `data` is single object (not array) for `getRecord`.

### `createRecord`

Create new record. Field values via no-prefix params.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createRecord" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "Name=Sample Industries" \
  -F "Status=Active" \
  -F "Email=hello@example.com"
```

**Response:**
```json
{
  "status": "success",
  "message": "Record added successfully",
  "id_row": 3
}
```

**Field names must match exactly.** Matching is **case-sensitive** (`title` does not reach a field named
`Title`) and a **trailing space breaks it** (`"Title "` does not match; a leading space is tolerated). A key
that matches no field you can change is not stored: the record is still created, and the answer names the
key under `warnings` (`"what": "ignored: not a field you can change on this form"`). The same applies to
`updateRecord`: an update addressed only to unmatched keys is refused with `No field values provided`, with
`warnings`.

Three habits keep every value where you meant it:

- **Take field names from `getFieldsForView` (or `getFieldMappings` with an admin session), never from
  memory or from a UI label.** The `field_name` it returns is the exact string to send; `field_label` is
  the display text and is not accepted.
- **Read `warnings` on every save.** A save with `warnings` is "saved, but read this".
- **Read the record back after the first write of any new integration** and compare the values against
  what you sent. This matters most when *adding* a field to an integration that already works: the other
  fields keep saving normally, so a wrong capital on the new one is easy to miss.

A `field_name` cannot contain a **space or a dot**: the name travels as the request key, and the server
refuses such a name when the field is created. Start with a letter, then use letters, digits and
underscores: see `/jet-api-v3-admin` →
`createFieldMapping` for the naming rule.

**Notes:**
- System fields (Created_By, timestamps) are auto-populated by the server from the session; don't send them. A new record without an owner belongs to its creator (see [field-types.md](field-types.md)).
- File uploads via multipart work: append `-F "file_field=@/path/to/file.pdf"`. **Send the file as binary, never base64-encoded.** Even from a browser, use `formData.append('field', blob)` with the raw `File` or `Blob`; don't pre-encode. JET stores the file in the `uploads/` folder. (Base64 is used elsewhere in JET only for `<script src="data:application/javascript;base64,...">` JS code delivery in `custom_UI`, not for files.) A refused file fails the whole save with `refused_files`.
- Validated field types (email, currency, date, time, datetime, gps, url, checkbox, numeric, dropdownprepopulated) reject invalid format with error.

**What a save checks.** A refused save answers `{"status":"error","message":"Validation failed","errors":[...]}`,
each error naming the field.

| Field setting | API write |
|---|---|
| `dropdownprepopulated` options | **Enforced**: a value outside `dropdowndata` is refused (`Validation failed`) |
| `allow_multiselect` | **Two values are refused in every format** (`A\|B`, `A,B`, `A;B`, newline, JSON array, `A###B`). Write one value, or treat multi-select as a UI-only setting |
| `is_required` (Required) | **Enforced**: a new record without it, or an update that sends it blank, is refused. An update may leave it out |
| `max_length` (Maximum length) | **Enforced** |
| `is_unique` (No duplicates) | **Enforced** |
| `min_length` | Checked on save: `Too short for field 'Code': 2 characters, the fewest is 5` |
| `field_masked` (input mask) | **Enforced**: a value that does not fit the mask is refused with `Validation failed` |
| `is_readonly` | Shapes the screen only. To stop a change through the API, set the field to Locked or limit who may change it: the server then refuses with `Locked: this value cannot be set or changed for field 'Code'` (`can_change` 0 in `getFieldsForView`) |

**Verify:** Read it back with `getRecord(id_row=<response.id_row>)` and confirm field values match what you sent. System fields (`Created_By`, `Time_Created_Server`, `owner`) should auto-populate; if blank, your session may be unauthenticated.

### `createRecordsBatch`

Bulk insert of an array of records (objects of field name → value). Send every parameter in the body as for any other method, with `records` as a form field holding the JSON array (`--form-string` so curl reads the value as it stands). `session_key` goes in the body of the POST, never in the address.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createRecordsBatch" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  --form-string 'records=[{ "Name": "Acme Corp", "Status": "Active" }, { "Name": "Example Inc", "Status": "Pending" }]'
```

Send `records` as this form field, with `session_key` in the body.

**Response:**
```json
{
  "status": "success",
  "summary": { "total_attempts": 2, "successful": 2, "failed": 0 },
  "created": [{ "id_row": 4 }, { "id_row": 5 }],
  "errors": []
}
```

**Verify:** Loop each `id_row` in `created` array through `getRecord` to confirm content. Check the top-level `status`: `partial` when some rows failed, `error` when all did, with the reasons in `errors[]` and the counts in `summary`. A row a field rule refuses is named there, and the others save.

### `updateRecord`

Update specific fields by ID. Omitted fields unchanged.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updateRecord" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "id_row=1" \
  -F "Status=Closed"
```

**Response:**
```json
{ "status": "success", "message": "Record updated successfully" }
```

**Verify:** `getRecord(id_row)` and confirm the updated field shows the new value. Other fields should be unchanged. `Time_Updated_Server` and `Last_Updated_by` should refresh.

### `deleteRecord`

Delete single record by ID.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=deleteRecord" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "id_row=1"
```

**Response:**
```json
{ "status": "success", "message": "Record deleted successfully" }
```

From engine extension 1.132.0 `deleteRecord` moves the record, with its subform rows, to Deleted records: `getRecordTrash` lists it and `restoreRecords` puts it back, subform rows included ([gen7-records.md](gen7-records.md)). On an earlier engine a delete with this method is permanent: use `deleteRecords` there.

**Verify:** `getRecord(id_row)` should now return an error/empty response, and `searchRecords` shouldn't include the row.

### `searchRecords`

LIKE/partial match search. Case-sensitive. Real field names only with `Search_` prefix.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=searchRecords" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "Search_Name=Acme"
```

**Response:**
```json
{
  "status": "success",
  "data": [{ "id_row": "1", "Name": "Acme Corp", "Status": "Active" }],
  "count": 1, "total": 1, "truncated": false
}
```

**Notes:**
- `searchRecords` supports `limit`, `offset`, and `page`, and returns `total` (full match count) plus `truncated` (`true` when the page doesn't cover the whole match set). Page with `offset` (0-indexed) or `page`, and use `total`/`truncated` to know when to stop. A broad filter on a large form can match tens of thousands of rows: narrow the filters or page through them rather than pulling everything at once.
- `Search_Name=John` matches "John Doe", "Johnny" (LIKE match), and so everything *containing* the string. A numeric filter like `Search_Code=5` matches `"5"`, `"15"`, `"25"` and so on. When the match must be exact, use `queryRecords` with `op: eq`, or post-filter client-side.
- Provide at least one `Search_` filter. A call with no filter returns an error (`"No search filters provided. Use Search_ prefix for search fields"`); a wildcard `Search_Text=%` still matches broadly, so use a real value to scope the result.
- `Search_` only works with user-defined field names. For ID lookup use `getRecord` with `id_row`.
- **More than one `Search_` filter needs engine extension 1.174.0 or later**, where a record must match all of them. On an earlier engine send one filter and narrow the rest in your code, or use `queryRecords`, which ANDs up to 20 filters.

### `searchAndUpdateRecords`

Find by exact match, update fields. Different from `searchRecords`: it uses an exact match, not LIKE.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=searchAndUpdateRecords" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "Search_Status=Pending" \
  -F "Status=Active"
```

**Response:**
```json
{ "status": "success", "message": "Records updated", "records_updated": 5 }
```

**Always check `records_updated`.** If 0, no records matched; that is not an error. Verify your filter is correct. The count says how many records matched, so check the names of the fields you write and read one record back.

**Two or more `Search_` filters.** From engine extension 1.174.0 a record is updated when it matches every filter.
On an earlier engine send one filter and check the rest in your code.

**Every `Search_` name must be a field you can see, spelt exactly.** From engine extension 1.175.0 a name that is
not one (a typo, the wrong case, a field hidden from you) refuses the call and nothing is written. On an earlier engine, check every name against the form's fields before
the call.

**Verify:** Run `searchRecords` with the same `Search_*` filter: all matched rows should now show the new field values. `searchAndUpdateRecords` is exact-match while `searchRecords` is LIKE/partial, so results may differ if your filter relies on partial matching.
