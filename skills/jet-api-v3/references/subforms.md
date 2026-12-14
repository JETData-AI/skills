# jet-api-v3: Sub-records: a form and its subform

> Part of the `jet-api-v3` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Sub-records (form ↔ subform)

A subform has its own `id_form` and stores rows that link back to a record in its owning form. The dedicated subform methods set and traverse that linkage; for direct single-row read/update/delete on subform rows, plain Records methods (`getRecord`, `updateRecord`, `deleteRecord`) work on the subform's `id_form` like any other form.

> **Permissions:** Subforms have independent role grants. Roles on the owning form do not propagate. Deleting an owning form record cascades to its linked subform records. See [Permissions & roles](permissions.md#permissions--roles) above before designing sub-record workflows.

### `getSubformRecords`

Returns form records with their linked subform records nested under `subform_records`. Response is a RAW ARRAY (not wrapped in `{status, data}`).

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
- Top-level response is a raw array, not the `{status, data}` wrapper most reads use. Parse accordingly.
- Use `Form_<field>` to narrow which form records are returned. Use `Subform_<field>` to narrow which subform rows appear nested under each.
- For single-row lookup by id, use plain `getRecord(id_form=<id_form-of-subform>, id_row=N)` against the subform's `id_form`.

### `createSubformRecord`

Create a subform record under exactly one form record. `id_form` is the owning form, `id_subform` is the subform. The call requires you to identify the single target form record — either by `id_record` (its `id_row`) or by a `Form_<field>` filter that matches exactly one record.

```bash
# Option A — by id_record (direct, preferred when you already know the owning record's id_row)
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createSubformRecord" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=10" \
  -F "id_subform=11" \
  -F "id_record=42" \
  -F "Item=Sprocket" \
  -F "Quantity=3"

# Option B — by Form_<field> filter on a unique business field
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
- Calls without a filter are rejected: `"Form filter required: createSubformRecord must target a specific form record. Use Form_ prefix on a unique field, or pass id_record with the form record id_row."`
- Calls where the `Form_*` filter matches multiple form records are rejected: `"Filter matched N form records - refine to exactly one. createSubformRecord targets a single form record."`
- Two or more `Form_` filters find the one record that matches all of them only on a Gen7 server from engine extension 1.174.0. Before that, and on JET 6.1 ○, two filters match nothing (`"No form record matched the supplied filter"`): use one filter on a unique field, or `id_record`.
- Calls where `id_record` points to a non-existent form record return: `"No form record matched the supplied filter"`
- Use real field names with the `Form_` prefix. System columns (like `id_row`) are not searchable via `Form_` — pass `id_record` instead for id-based targeting.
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

**Critical — pre-flight before every call.** Include both `Form_<field>` (to scope to a specific form record) AND `Subform_<field>` (to scope which subform rows under that record are removed). Before calling, run `getSubformRecords` with the same `Form_*` filter to preview which rows will be affected — confirm the returned `subform_records` count matches what you intend to delete.

> **No-filter wipes everything.** Calling `searchAndDeleteSubformRecords` with only `id_form` + `id_subform` (no `Form_*` and no `Subform_*` filter) silently deletes ALL subform rows across ALL owning-form records — `status: "success"` returned, no warning. Unlike `createSubformRecord` (which rejects no-filter calls), this destructive sibling does not. Always include at minimum a `Form_<field>` filter.

**Recommended for precise per-row control — `list-then-delete`:**

```bash
# 1. List target rows
ROWS=$(curl -sX POST "{host}/api_v3/api.php" \
  -F "method=getSubformRecords" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=10" -F "id_subform=11" -F "Form_Order_Number=ORD-123")

# 2. Iterate the `subform_records` array, deleting one row at a time
# (jq snippet here, then for each id_row N:)
curl -X POST "{host}/api_v3/api.php" \
  -F "method=deleteRecord" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=11" -F "id_row=N"
```

This pattern guarantees only the rows you've enumerated are removed. Prefer it whenever the surface area is small or the data is sensitive.
