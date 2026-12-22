# jet-api-v3: Sub-records: a form and its subform

> Part of the `jet-api-v3` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Sub-records (form ↔ subform)

A subform has its own `id_form` and stores rows that link back to a record in its owning form. The dedicated subform methods set and traverse that linkage; for direct single-row read/update/delete on subform rows, plain Records methods (`getRecord`, `updateRecord`, `deleteRecord`) work on the subform's `id_form` like any other form.

> **Permissions:** Subforms have independent role grants. Roles on the owning form do not propagate. Deleting an owning form record cascades to its linked subform records. See [Permissions & roles](permissions.md#permissions--roles) before designing sub-record workflows.

### `getSubformRecords`

Returns form records with their linked subform records nested under `subform_records`. The answer is a bare JSON array, not wrapped in `{status, data}`, unless you ask for `with_total=1` (below). Without `limit` it holds the first 100 owning records.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getSubformRecords" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=10" \
  -F "id_subform=11" \
  -F "Form_Order_Number=ORD-123"
```

**Response (raw array):**
```json
[
  {
    "id_row": "1",
    "Order_Number": "ORD-123",
    "Customer": "Acme Corp",
    "subform_records": [
      { "id_row": "101", "Item": "Widget", "Quantity": "5" },
      { "id_row": "102", "Item": "Gadget", "Quantity": "2" }
    ]
  }
]
```

**Notes:**
- The top level is a bare array, not the `{status, data}` wrapper most reads use, and `[]` when no owning record matches. An owning record whose rows a `Subform_` filter all leaves out still comes back, with an empty `subform_records`. An object is an error, such as `{"status":"error","message":"No access to subform"}`, or the answer to `with_total=1`. Check for an array before reading it.
- **Paging counts the owning records, never the rows.** One call answers at most `limit` owning records, by `id_row`: 100 by default, at most 1000 (a larger limit is read as 1000). Each comes with all its subform rows. Read on with `offset` (0, 100, 200 ...) or, from engine extension 1.197.0, `page` (1, 2, 3 ...; `page` wins over `offset`). An earlier engine does not read `page`: `page=2` answers the first records again.
- **Know when the list is cut (engine extension 1.197.0 or later).** `with_total=1` answers an object like `getRecords`: `{"status":"success","data":[...],"count":100,"total":131,"limit":100,"offset":0,"truncated":true,"next_offset":100}`. `next_offset` is `null` on the last page, and `warning` is there when the limit was read as 1000. `total` counts only the owning records you may see, with the same `Form_` filters. With or without `with_total`, the response headers say the same: `X-JET-Total`, `X-JET-Truncated` (`true` / `false`) and `X-JET-Next-Offset` (only when cut). On an earlier engine nothing says so: pass `limit=1000` and read on with `offset` until a page comes back shorter than the limit.
- Use `Form_<field>` to narrow which form records are returned. Use `Subform_<field>` to narrow which subform rows appear nested under each. Two or more of these filters combine (a record must match all of them) from engine extension 1.174.0; a name that is not a field you can see is refused from 1.175.0.
- For single-row lookup by id, use plain `getRecord(id_form=<id_form-of-subform>, id_row=N)` against the subform's `id_form`.

The second page, with the total (engine extension 1.197.0 or later):

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getSubformRecords" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=10" -F "id_subform=11" -F "with_total=1" -F "limit=100" -F "page=2"
```

### `createSubformRecord`

Create a subform record under exactly one form record. `id_form` is the owning form, `id_subform` is the subform. The call requires you to identify the single target form record: either by `id_record` (its `id_row`) or by a `Form_<field>` filter that matches exactly one record.

```bash
# Option A: by id_record (direct, preferred when you already know the owning record's id_row)
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createSubformRecord" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=10" \
  -F "id_subform=11" \
  -F "id_record=42" \
  -F "Item=Sprocket" \
  -F "Quantity=3"

# Option B: by Form_<field> filter on a unique business field
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createSubformRecord" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=10" \
  -F "id_subform=11" \
  -F "Form_Order_Number=ORD-123" \
  -F "Item=Sprocket" \
  -F "Quantity=3"
```

**Response:**
```json
{ "status": "success", "id_row": 103 }
```

**Targeting rules (server-enforced):**
- Always send `id_subform`. On a form with several subforms a call without it writes to the first one.
- Calls without a filter are rejected: `"Form filter required: createSubformRecord must target a specific form record. Use Form_ prefix on a unique field, or pass id_record with the form record id_row."`
- Calls where the `Form_*` filter matches multiple form records are rejected: `"Filter matched N form records - refine to exactly one. createSubformRecord targets a single form record."`
- Two or more `Form_` filters find the one record that matches all of them from engine extension 1.174.0. On an earlier engine use one filter on a unique field, or `id_record`.
- Calls where `id_record` points to a non-existent form record return: `"No form record matched the supplied filter"`
- Use real field names with the `Form_` prefix. System columns (like `id_row`) are not searchable via `Form_`: pass `id_record` instead for id-based targeting.
- To create a subform row without linking it to a form record (orphan), use plain `createRecord(id_form=<id_form-of-subform>)` on the subform's own `id_form`. Orphans exist in the subform table but are not returned by `getSubformRecords`.

### `searchAndDeleteSubformRecords`

Bulk-delete subform rows under matching form records.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=searchAndDeleteSubformRecords" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=10" \
  -F "id_subform=11" \
  -F "Form_Order_Number=ORD-123" \
  -F "Subform_Status=Cancelled"
```

**Response:**
```json
{ "status": "success", "records_deleted": 2 }
```

From engine extension 1.132.0 the rows go to the subform's Deleted records, as with `deleteRecord`: `getRecordTrash` on the subform's `id_form` lists them and `restoreRecords` puts them back ([gen7-records.md](gen7-records.md)). On an earlier engine this delete is permanent.

**Pre-flight before every call.** Include both `Form_<field>` (to scope to a specific form record) and `Subform_<field>` (to scope which subform rows under that record are removed). Before calling, run `getSubformRecords` with the same `Form_*` filter to preview which rows will be affected, and confirm the returned `subform_records` count matches what you intend to delete.

> **A filter is required.** A call with only `id_form` + `id_subform` (no `Form_*`, no `Subform_*` filter and no `id_record`) is refused, and so is a filter that names no field. A filter that is valid but broad still deletes every row it matches, so scope it with a `Form_<field>` filter on a unique field.

**Recommended for precise per-row control, `list-then-delete`:**

```bash
# 1. List target rows
ROWS=$(curl -sX POST "{host}/api_v3/api.php" \
  -F "method=getSubformRecords" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=10" -F "id_subform=11" -F "Form_Order_Number=ORD-123")

# 2. Read the rows in `subform_records`, confirm them, then delete one row at a time
for ID in $(echo "$ROWS" | jq -r '.[].subform_records[].id_row'); do
  curl -X POST "{host}/api_v3/api.php" \
    -F "method=deleteRecord" -F "project=myproject" -F "session_key=$SK" \
    -F "id_form=11" -F "id_row=$ID"
done
```

This pattern guarantees only the rows you've enumerated are removed. Prefer it whenever the surface area is small or the data is sensitive.
