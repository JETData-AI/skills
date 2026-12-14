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
| `form_type` | One of `form`, `subform`, `custom` — see examples below |
| `form_order` | Display order in the JET UI |
| `group_name` | Category the form belongs to (e.g. `"Workspace"`, `"Test"`, `""` for ungrouped). Same value for every user who can see the form — this is the form's category, not the user's role group. |

Top-level `count` is the number of forms in the response (after role-based filtering).

**Sample per `form_type`:**

```json
// form_type=form — standard form, edit/list views provided by JET UI
{ "id_form": "39", "form_name": "Form PermTest ReadOnly", "form_type": "form",
  "form_order": "10", "group_name": "Permission Tests" }

// form_type=subform — linked to an owning form, populated via createSubformRecord
{ "id_form": "51", "form_name": "Transaction_Lines", "form_type": "subform",
  "form_order": "2", "group_name": "" }

// form_type=custom — has custom_UI HTML stored; rendered as a full custom page in JET
{ "id_form": "52", "form_name": "Vehicle_Master", "form_type": "custom",
  "form_order": "1", "group_name": "" }
```

What changes per `form_type`:

| `form_type` | What it means | Notable behaviors |
|-------------|---------------|-------------------|
| `form` | Standard form. | All record CRUD methods apply. Visible in the JET UI's regular forms list. |
| `subform` | Subform linked to an owning form. | Populate via `createSubformRecord` for owner-linked rows, or via `createRecord` on this `id_form` for orphan rows. See `Sub-records` section. |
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

**`order` sets direction only — there is no sort-by-field.** Records come back in insertion order (`id_row`), and `order=asc|desc` reverses that. Nothing sorts by a field server-side: `order_by`, `sort`, `sort_field`, `sort_by`, `orderby`, `order_field`, `order_column`, `sort_order`, `orderBy` and `order=<fieldname>` are all accepted and silently ignored, so a request that looks sorted returns `status: success` in the wrong order with no indication. The field attribute `alphanumeric_sort` doesn't apply here either — it stores and reads back, but doesn't change what `getRecords` returns.

**On `searchRecords`, `order` does nothing at all** — `asc` and `desc` return the same rows in the same sequence. Filtered reads always come back in insertion order.

To present records in a field order, sort client-side after fetching. That only orders what you actually fetched, so for a full-form ordering you need the full form — and reads get materially slower on forms past a few hundred rows, regardless of `limit`. Where ordering matters on a large form, prefer narrowing with `Search_` filters over paging through everything, or keep a client-side copy you refresh rather than re-sorting on every view.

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
- Hard cap is **1000**. Passing `limit=5000` returns 1000 rows with `truncated: true` — page through the rest via `offset`.
- Provide a valid `limit`: a negative, zero, or non-numeric value (like `"abc"`) returns an error (`"Invalid limit. Provide a positive integer (max 1000)."`) rather than an empty success.
- `offset` defaults to 0, 0-indexed.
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

**Field names must match exactly — a key that doesn't match is dropped and the call still reports success.**
Matching is **case-sensitive** (`title` does not reach a field named `Title`) and a **trailing space breaks
it** (`"Title "` does not match; a leading space is tolerated). A key that matches nothing is discarded
silently: the record is created, the response is `"Record added successfully"`, and nothing names the key
that went nowhere. The same applies to `updateRecord` — an update addressed only to unmatched keys returns
`"Record updated successfully"` having changed nothing.

Two habits make this a non-issue:

- **Take field names from `getFieldMappings`, never from memory or from a UI label.** The `field_name` it
  returns is the exact string to send; `field_label` is the display text and is not accepted.
- **Read the record back after the first write of any new integration** and compare the values against
  what you sent — the response alone cannot tell you a field landed. This matters most when *adding* a
  field to an integration that already works: the other fields keep saving normally, so a wrong capital on
  the new one looks like everything succeeded.

One case those habits can't fix: a `field_name` containing a **space or a dot** can't be written here at
all, because the name travels as the request key and those two characters don't survive the trip. Sending
the field's exact name still stores nothing. `createRecordsBatch` can write such a field (its JSON body
keeps the key intact), but the real answer is to not create one — see `/jet-api-v3-admin →
createFieldMapping` for the naming rule.

**Notes:**
- System fields (Created_By, timestamps, owner) are auto-populated by the server — don't send these manually; the server sets them from the session.
- File uploads via multipart work — append `-F "file_field=@/path/to/file.pdf"`. **Send file as binary, NEVER base64-encoded.** Even from a browser, use `formData.append('field', blob)` with the raw `File` or `Blob` — don't pre-encode. JET stores actual file in `uploads/` folder. (Base64 is used elsewhere in JET only for `<script src="data:application/javascript;base64,...">` JS code delivery in `custom_UI`, NOT for files.)
- Validated field types (email, currency, date, time, datetime, gps, url, checkbox, numeric, dropdownprepopulated) reject invalid format with error.

**What the engine checks on an API write, and what it does not** (verified on 6.1.5 with one throwaway
field per type and attribute, the value written, then read back):

| Field setting | API write |
|---|---|
| `dropdownprepopulated` options | **Enforced**: a value outside `dropdowndata` is refused (`Validation failed`) |
| `allow_multiselect` | **Two values are refused in every format tried** (`A|B`, `A,B`, `A;B`, newline, JSON array, `A###B`). Write one value, or treat multi-select as a UI-only setting |
| `is_required` | Not checked: an empty required field is accepted |
| `min_length` / `max_length` | Not checked |
| `field_masked` (input mask) | Not checked |
| `is_unique` | Not checked: a duplicate is accepted |
| `user_groups` (field limited to groups) | Enforced on **reads**: the field is absent from every read for anyone outside those groups, admins included, and present for members; see `/jet-api-v3-admin` |

So an integration that needs required, length, mask or unique rules has to apply them itself before
writing, or write through a UI that does (the JET mobile app and JET7 apply all of them).

**Verify:** Read it back with `getRecord(id_row=<response.id_row>)` and confirm field values match what you sent. System fields (`Created_By`, `Time_Created_Server`, `owner`) should auto-populate — if blank, your session may be unauthenticated.

### `createRecordsBatch`

Bulk insert of an array of records (objects of field name → value). Send `session_key` in the body of the POST, never in the address.

On a Gen7 server, send every parameter in the body as for any other method, with `records` as a form field holding the JSON array (`--form-string` so curl reads the value as it stands):

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createRecordsBatch" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  --form-string 'records=[{ "Name": "Acme Corp", "Status": "Active" }, { "Name": "Example Inc", "Status": "Pending" }]'
```

On a JET 6.1 server, `createRecordsBatch` reads `records` only from a raw JSON body (`{ "records": [...] }`, sent with `Content-Type: application/json`; a bare array returns `"No records data provided"`). That leaves only the address for `method`, `project`, `session_key` and `id_form`. Where a key in a log matters, call `createRecord` once per record instead. A Gen7 server still accepts the address form, but answers it with a warning.

**Response:**
```json
{
  "status": "success",
  "summary": { "total_attempts": 2, "successful": 2, "failed": 0 },
  "created": [{ "id_row": 4 }, { "id_row": 5 }],
  "errors": []
}
```

**Verify:** Loop each `id_row` in `created` array through `getRecord` to confirm content. Check `summary.failed` is 0 — partial failures are reported in `errors[]`, not in top-level `status`.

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

**Verify:** `getRecord(id_row)` should now return an error/empty response, and `searchRecords` shouldn't include the row.

### `searchRecords`

LIKE/partial match search. Case-sensitive. Real field names only with `Search_` prefix.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=searchRecords" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "Search_Name=Acme" \
  -F "Search_Status=Active"
```

**Response:**
```json
{
  "status": "success",
  "data": [{ "id_row": "1", "Name": "Acme Corp", "Status": "Active" }],
  "count": 1
}
```

**Notes:**
- `searchRecords` supports `limit`, `offset`, and `page`, and returns `total` (full match count) plus `truncated` (`true` when the page doesn't cover the whole match set). Page with `offset` (0-indexed) or `page`, and use `total`/`truncated` to know when to stop. A broad filter on a large form can match tens of thousands of rows — narrow filters or page through them rather than pulling everything at once.
- `Search_Name=John` matches "John Doe", "Johnny" (LIKE match) — but also matches everything *containing* the string. A numeric filter like `Search_Code=5` matches `"5"` AND `"15"` AND `"25"` etc. — narrow with longer values or post-filter client-side when exact match matters.
- Provide at least one `Search_` filter. A call with no filter returns an error (`"No search filters provided. Use Search_ prefix for search fields"`); a wildcard `Search_Text=%` still matches broadly, so use a real value to scope the result.
- `Search_` only works with user-defined field names. For ID lookup use `getRecord` with `id_row`.
- **Check a search that uses more than one `Search_` filter.** On the servers checked (a 6.1.5 core in October 2026, a Gen7 server on 9 Nov 2026) a call with two filters answered `count: 0` although a record matched both, while each filter on its own found it. Until your server is known to combine filters, run one filter and narrow the rest in your code, or on a Gen7 server use `queryRecords`, which ANDs up to 20 filters. A Gen7 server at engine extension 1.174.0 or later combines the filters of `searchRecords` too.

### `searchAndUpdateRecords`

Find by exact match, update fields. Different from `searchRecords` — uses EXACT not LIKE.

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

**Always check `records_updated`.** If 0, no records matched (silent — no error). Verify your filter is correct.

**Two or more `Search_` filters.** On JET 6.1 (read in the engine, not exercised there ○), and on a Gen7 server
before engine extension 1.174.0, they match nothing and the call answers success with `records_updated: 0`: send
one filter there and check the rest in your code. From 1.174.0 a record is updated when it matches every filter.

**Every `Search_` name must be a field you can see, spelt exactly.** On JET 6.1 a name that is not one (a typo, the
wrong case, a field hidden from you) is skipped and the update runs on the other filters, so it reaches more records
than you meant. Gen7 from engine extension 1.175.0 refuses the call and writes nothing: see [gen7-differences.md](gen7-differences.md).

**Verify:** Run `searchRecords` with the same `Search_*` filter — all matched rows should now show the new field values. Note `searchAndUpdateRecords` is exact-match while `searchRecords` is LIKE/partial — results may differ if your filter relies on partial matching.
