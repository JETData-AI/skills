# jet-start: Conventions that hold across every JET skill

> Part of the `jet-start` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Cross-cutting conventions (read first)

### Human-readable names for human-readable fields

`form_name` and `group_name` are display strings shown in the JET UI. Write them as natural English, not API identifiers:

- ✓ `form_name=Customer Master`, `group_name=Sales Ops`
- ✗ `form_name=Customer_Master`, `group_name=Sales_Ops`

The underscore form is technically accepted, but you and your end users see these values verbatim in sidebars, headers, and reports. Spaces, mixed case, and apostrophes are all fine. Reserve snake_case for `field_name` (where it's the canonical column-identifier convention) and for code identifiers, not for human display text.

### Referring to forms in conversation

When you talk to the user about a form (status update, asking for confirmation, summarizing a write), always include **both** the `id_form` AND the `form_name`. Default inline format:

```text
form {id_form} "{form_name}"
```

Examples:

- ✓ `Created form 42 "Customer Master" with 5 system fields.`
- ✓ `Grant CRUD on form 21 "Inspections" to the Field Tech role?`
- ✓ `Copying 312 records from form 5 "Legacy Customers" to form 42 "Customer Master"…`
- ✗ `Created form 42 with 5 system fields.` (which form?)
- ✗ `Created the Customer Master form.` (which `id_form`?)

This matters because a project usually holds many forms: the numeric ID disambiguates, the name makes the intent legible. Apply the same convention to subforms: `subform 43 "Order Lines"` and `(owning form 42 "Orders")` when both come up.

For asking the user to confirm an admin operation, the canonical request shape is:

```text
{intent verb} {target} on form {id_form} "{form_name}"?
```

e.g. `Create a Manager role with CRUD permission on form 21 "Inspections"?` The user can scan that line and answer yes or no without needing to look up which form `21` is.

### Encoding

Most characters travel unchanged. **A literal `+` is the exception, and the rule depends on which API you are calling.**

| Surface | Send a literal `+` as |
|---|---|
| **V3 / Admin / `custom_UI`** | the raw character `+` |
| **V2** | `%2B` |

On V2 a raw `+` arrives as a **space**, so encode it as `%2B`. On V3 send multipart: a raw `+` stores byte-for-byte and `%2B` is stored as that literal text. (In a form-urlencoded V3 body the usual rule holds: a raw `+` is a space, `%2B` is `+`.)

Sending the wrong one does not error: it stores a space or the escape text, and the write returns `{"status":"success"}` either way. **Read the value back on your first write through any field that may carry a `+`**, and you will know immediately.

**Where you control the schema, sidestep it.** Store phone numbers without the leading `+` and re-add it for display; keep base64 payloads in a file field rather than a text field. International dialling codes, base64, signatures, `calc()` expressions and product grades like `A+` are the ones worth checking first.

Double encoding does not keep a literal `%XX` on V2: `%252B` stores `+` too. Send such text through V3, which stores it as sent.

### V2 and V3 are different APIs: the parameters differ

Same records, same forms, two separate contracts. Carrying a habit from one to the other is the most common source of "the call succeeded but nothing happened". Every row below holds for one form read and written through both APIs.

| Concern | V2 | V3 |
|---|---|---|
| Auth | static per-form `key` + `project` | `session_key` from `authenticate` |
| Create a record | `addRecord` (`createRecord` is not a V2 method) | `createRecord` (`addRecord` returns an error) |
| Record id in responses | `ROW_ID` | `id_row` |
| Search filter | **bare field name** (`Status=Active`); a `Search_` prefix is ignored and returns everything | **`Search_<field>`**; a bare field name returns `"No search filters provided"` |
| Paging | `page` (1-indexed); `offset` is ignored | **`offset`** (0-indexed), or `page` (1-indexed) |
| Field validation | the same checks as the session API: a refused write answers `"Validation failed"` and stores nothing ([`/jet-api-v2`](../../jet-api-v2/SKILL.md)) | enforced: returns `"Invalid email format for field ..."` |
| Literal `+` in a value | `%2B` (a raw `+` becomes a space) | the raw `+` (no decoding) |
| Nested child rows | `subrecords` from `getSubRecords`, `subRecords` from `getRecords` | `subform_records` |
| Subform id parameter | `child_form_id` | `id_subform` |

> **Check the `Search_` row first.** The prefix differs per API, and V2 `search` takes none: with a
> prefix it returns every record. Check the row count against what you expected before acting on a
> filtered read, especially before a delete.

> **Page V3 reads with `offset` or with `page`, not both.** `offset` is 0-indexed and `page` is 1-indexed:
> with `limit=2`, `page=3` returns the same window as `offset=4`. When both are sent `page` is used, so
> `page=3&offset=0` returns the `page=3` window. `getSubformRecords` reads `page` only from engine
> extension 1.197.0: before that, page it with `offset`.

### Verify after every write

`success` confirms that the call was accepted; read the record back to confirm the values. Two cases to check every time: how many rows a `Search_<field>` filter matches, and the `status` of `createRecordsBatch`, which is `partial` when some rows were refused.

| Wrote | Verify with |
|-------|-------------|
| `createRecord` / `updateRecord` (V3) / `addRecord` (V2) | `getRecord(id_row)`: confirm field values |
| `createRecordsBatch` (V3) / `addRecordsBatch` (V2) | Loop each `id_row` in `created[]` through `getRecord`; check `summary.failed == 0` |
| `deleteRecord` | `getRecord(id_row)` returns error/empty |
| `searchAndUpdateRecords` (V3) / `searchUpdate` (V2) | `searchRecords` (V3) / `search` (V2) with same filter: confirm new values; sample a record OUTSIDE filter to catch field-name typos |
| `searchAndDelete` | `search` with original filter returns 0; total record count dropped by expected amount |
| `searchAndDeleteSubformRecords` (V3) | **Pre-flight:** run `getSubformRecords` with the same `Form_*` filter and confirm row count matches intent BEFORE calling. Prefer `getSubformRecords` → per-row `deleteRecord(id_form=<id_form-of-subform>, id_row=N)` when the data is sensitive |
| `createForm` | `getFormInfo(id_form)` returns metadata; `getFieldMappings` lists system fields you added |
| `createFieldMapping` | `getFieldMappings(id_form)` includes the field with correct `field_type` and populated `field_label` |
| `createTrigger` | `getTriggers(id_form)` includes it; dry-run it with `testTrigger` first; fire test → `getTriggerHistoryByForm` shows execution (requires `history_status=1`) |
| `createCustomForm` / `updateCustomForm` | `getCustomForm(id_form)` byte-compare with source: expect an exact match; a diff of one byte per line means your client encoded the newlines, and before engine extension 1.193.0 the brackets 〈 〉 (U+3008, U+3009) read back as `<` `>` |
| File upload | Response includes the file URL → open it as a signed-in user who may read the record and expect 200 (uploaded files are behind the file gate; see [`/jet-api-v3`](../../jet-api-v3/SKILL.md)) |

Each per-method skill also includes a `**Verify:**` block under each example. When generating code, include the verify call; don't fire and forget.

### Custom_UI globals (auto-injected)

When HTML loads inside JET (not a standalone browser), these globals are set:
- `window.session_key`: current V3 session
- `window.project`: current project name
- `jetHost`: the base URL

Use them directly in JS, no detection logic needed. The Gen7 screens run the page in a frame, which sets
two rules: a page must never reload itself, and its session is its own and lasts two hours.
[`/jet-custom-ui`](../../jet-custom-ui/SKILL.md) covers this in detail.

### Custom_UI render rules

How `custom_UI` HTML behaves on render:
- ✅ Inline `<script>...</script>` runs
- ✅ External `<script src="https://cdn...">` works
- ✅ `<script src="data:application/javascript;base64,...">` works
- ✅ `onclick`, `onerror` event attributes are kept as stored; prefer `addEventListener`
- ❌ `<script src="javascript:...">` is blocked by the browser

For JS code: inline is fine, so ship a single file. Host externally on a CDN or encode as a data URL when the bundle is big enough that caching and versioning it separately pays off.

**Three different "encoding" contexts in JET:**

| Context | Mechanism | Skill |
|---------|-----------|-------|
| JS code delivery in custom_UI | Base64 data URL in `<script src>` | `/jet-custom-ui` |
| File/image upload to JET field | Binary via multipart form-data (NOT base64) | `/jet-api-v3`, `/jet-api-v2` |
| File reference in webhook trigger URL (`{Field}` template) | With `httpRequestPOST` at engine extension 1.181.0 it depends on how the record was saved. A save through V2: a form or JSON body goes out as multipart with the file's bytes, no query string. A save through the session API, which the Gen7 screens use: only the stored link, in the body. `httpRequest` keeps the link in the query string | `/jet-automation` |

These are unrelated mechanisms. Keep them apart.

### Custom_UI size cap

`custom_UI` is bounded by your JET server's maximum request size (confirm it with your JET admin). Beyond the cap the API returns `"Failed to update custom form: …"`.

For larger apps: thin loader in `custom_UI` + bulk JS/CSS hosted on external CDN (jsdelivr from GitHub repo works well).
