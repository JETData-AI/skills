# jet-start: Conventions that hold across every JET skill

> Part of the `jet-start` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Cross-cutting conventions (read first)

### Human-readable names for human-readable fields

`form_name` and `group_name` are display strings shown in the JET UI — write them as natural English, not API identifiers:

- ✓ `form_name=Customer Master`, `group_name=Sales Ops`
- ✗ `form_name=Customer_Master`, `group_name=Sales_Ops`

The underscore form is technically accepted but partners and end users see these values verbatim in sidebars, headers, and reports. Spaces, mixed case, and apostrophes are all fine. Reserve snake_case for `field_name` (where it's the canonical column-identifier convention) and for code identifiers — not for human display text.

### Referring to forms in conversation

When AI talks to the partner about a form (status update, asking for confirmation, summarizing a write), always include **both** the `id_form` AND the `form_name`. Default inline format:

```text
form {id_form} "{form_name}"
```

Examples:

- ✓ `Created form 42 "Customer Master" with 5 system fields.`
- ✓ `Grant CRUD on form 21 "Inspections" to the Field Tech role?`
- ✓ `Copying 312 records from form 5 "Legacy Customers" to form 42 "Customer Master"…`
- ✗ `Created form 42 with 5 system fields.` (which form?)
- ✗ `Created the Customer Master form.` (which `id_form`?)

This matters because partners typically maintain many forms across deployments — the numeric ID disambiguates, the name makes the intent legible. Apply the same convention to subforms: `subform 43 "Order Lines"` and `(owning form 42 "Orders")` when both come up.

For asking the partner to confirm an admin operation, the canonical request shape is:

```text
{intent verb} {target} on form {id_form} "{form_name}"?
```

e.g. `Create a Manager role with CRUD permission on form 21 "Inspections"?` — the partner can scan that line and answer yes/no without needing to look up which form `21` is.

### Encoding

Most characters travel unchanged. **A literal `+` is the exception, and the rule depends on which API you are calling — not on which deployment.**

| Surface | Send a literal `+` as |
|---|---|
| **V3 / Admin / `custom_UI`** | the raw character `+` |
| **V2** | `%25252B` |

V2 decodes a value three times on the way in, so a raw `+`, `%2B` and `%252B` all arrive as a **space**; only `%25252B` survives. V3 decodes none, so a raw `+` stores byte-for-byte and `%2B` is stored as that literal text.

Sending the wrong one does not error — it stores a space or the escape text, and the write returns `{"status":"success"}` either way. **Read the value back on your first write through any field that may carry a `+`**, and you will know immediately.

**Where you control the schema, sidestep it.** Store phone numbers without the leading `+` and re-add it for display; keep base64 payloads in a file field rather than a text field. International dialling codes, base64, signatures, `calc()` expressions and product grades like `A+` are the ones worth checking first.

When you need a literal `%XX` sequence preserved rather than decoded, send it double-encoded (`%25XX`).

### V2 and V3 are different APIs — the parameters differ

Same records, same forms, two separate contracts. Carrying a habit from one to the other is the most common source of "the call succeeded but nothing happened". Every row below is verified against a live deployment on one shared form.

| Concern | V2 | V3 |
|---|---|---|
| Auth | static per-form `key` + `project` | `session_key` from `authenticate` |
| Create a record | `addRecord` — `createRecord` is not a V2 method | `createRecord` — `addRecord` returns an error |
| Record id in responses | `ROW_ID` | `id_row` |
| Search filter | **bare field name** (`Status=Active`); a `Search_` prefix is ignored and returns everything | **`Search_<field>`**; a bare field name returns `"No search filters provided"` |
| Paging | `page` (1-indexed); `offset` is ignored | **`offset`** (0-indexed) |
| Field validation | none — an invalid email is accepted and stored | enforced — returns `"Invalid email format for field ..."` |
| Literal `+` in a value | `%25252B` (three decode passes) | the raw `+` (no decoding) |
| Nested child rows | `subrecords` from `getSubRecords`, `subRecords` from `getRecords` | `subform_records` |
| Subform id parameter | `child_form_id` | `id_subform` |

> **The `Search_` row is the quiet one.** Both APIs answer `200` with a normal-looking result set when
> the filter spelling is wrong for that API — V2 ignores the prefix and hands back **every** record,
> which reads as "the filter matched everything" rather than as an error. Check the row count against
> what you expected before acting on a filtered read, especially before a delete.

> **Page V3 reads with `offset`, and pass only `offset`.** Support for `page` varies by deployment:
> where it is honoured it is 1-indexed **and it overrides `offset`** (with `limit=2`, `page=3` returns
> the same window as `offset=4`, and `page=3&offset=0` returns the `page=3` window); where it is not,
> it is silently ignored and every request returns the first window. Both behaviours were observed on
> current deployments. Sending only `offset` is correct everywhere; sending both is the case that
> breaks differently depending on where you run.

### Verify after every write

`status: "success"` is the API saying "I accepted your request" — not "every record matches what you intended". Read back after a write to confirm the values landed. Two common cases worth verifying explicitly: a `Search_<field>` filter that points to a non-existent field affects more rows than expected; and `createRecordsBatch` reports partial failures inside `errors[]` while keeping `status:success` at the top level.

| Wrote | Verify with |
|-------|-------------|
| `createRecord` / `updateRecord` (V3) / `addRecord` (V2) | `getRecord(id_row)` — confirm field values |
| `createRecordsBatch` (V3) / `addRecordsBatch` (V2) | Loop each `id_row` in `created[]` through `getRecord`; check `summary.failed == 0` |
| `deleteRecord` | `getRecord(id_row)` returns error/empty |
| `searchAndUpdateRecords` (V3) / `searchUpdate` (V2) | `searchRecords` (V3) / `search` (V2) with same filter — confirm new values; sample a record OUTSIDE filter to catch field-name typos |
| `searchAndDelete` | `search` with original filter returns 0; total record count dropped by expected amount |
| `searchAndDeleteSubformRecords` (V3) | **Pre-flight:** run `getSubformRecords` with the same `Form_*` filter and confirm row count matches intent BEFORE calling. Prefer `getSubformRecords` → per-row `deleteRecord(id_form=<id_form-of-subform>, id_row=N)` when the data is sensitive |
| `createForm` | `getFormInfo(id_form)` returns metadata; `getFieldMappings` lists system fields you added |
| `createFieldMapping` | `getFieldMappings(id_form)` includes the field with correct `field_type` and populated `field_label` |
| `createTrigger` | `getTriggers(id_form)` includes it; on a Gen7 server dry-run it with `testTrigger` first; fire test → `getTriggerHistoryByForm` shows execution (requires `history_status=1`) |
| `createCustomForm` / `updateCustomForm` | `getCustomForm(id_form)` byte-compare with source — expect an exact match; a diff of one byte per line means your client encoded the newlines |
| File upload | Response includes file URL → open URL, expect 200 (not 404 broken image) |

Each per-method skill also includes a `**Verify:**` block under each example. When generating code, include the verify call — don't fire-and-forget.

### Custom_UI globals (auto-injected)

When HTML loads inside JET WebView (not standalone browser):
- `window.session_key` — current V3 session (50 chars typical)
- `window.project` — current project name

Use directly in JS, no detection logic needed. (Skill `/jet-custom-ui` covers this in detail.)

On a Gen7 server the Gen7 screens run the page in a frame and add a third global, `jetHost` (the base URL). Two
rules change there: a page must never reload itself, and its session is its own and lasts two hours
(`/jet-custom-ui` → On a Gen7 server).

### Custom_UI render rules

How `custom_UI` HTML behaves on render:
- ✅ Inline `<script>...</script>` runs
- ✅ External `<script src="https://cdn...">` works
- ✅ `<script src="data:application/javascript;base64,...">` works
- ✅ `onclick`, `onerror` event attributes work
- ❌ `<script src="javascript:...">` BLOCKED (browser security, not JET)

For JS code: inline is fine — ship a single file. Host externally on a CDN or encode as a data URL when the bundle is big enough that caching and versioning it separately pays off.

**Important scope — three "encoding" contexts in JET:**

| Context | Mechanism | Skill |
|---------|-----------|-------|
| JS code delivery in custom_UI | Base64 data URL in `<script src>` | `/jet-custom-ui` |
| File/image upload to JET field | Binary via multipart form-data (NOT base64) | `/jet-api-v3`, `/jet-api-v2` |
| File reference in webhook trigger URL (`{Field}` template) | JET sends multipart POST: query string has HTML `<a>` link (URL-encoded); body has actual file binary | `/jet-api-v3-admin` |

These are unrelated mechanisms. Don't mix them up.

### Custom_UI size cap

`custom_UI` is bounded by your JET server's maximum request size (commonly 1 MB by default — confirm with your JET admin). Beyond the cap the API returns `"Failed to update custom form: …"`.

For larger apps: thin loader in `custom_UI` + bulk JS/CSS hosted on external CDN (jsdelivr from GitHub repo works well).
