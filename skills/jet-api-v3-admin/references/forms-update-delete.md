# jet-api-v3-admin: Changing, retiring and deleting forms; custom forms

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Form management (3 + Custom Form trio)

### `updateForm`

Update form metadata. Useful for converting form_type, renaming, etc.

**Pre-validate `form_name` client-side.** Send `form_name` only when you intend to change it, and confirm the new value is non-blank first — trim it and check something remains. Passing `form_name=""`, or a value that is only whitespace, overwrites the existing display name and leaves the form accessible via `id_form` but nameless in the JET UI. Omitting `form_name` is a safe no-op, so for a partial update that only changes `access_level`, `icon`, or `group_name`, leave `form_name` out of the request entirely rather than sending an empty value. `form_name` also has a varchar cap (~255 chars); longer values are rejected.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updateForm" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "form_name=Customer Master" \
  -F "form_type=custom"
```

**Note: `form_type=custom`** — converts a regular form to a custom form. After this, the `custom_UI` field becomes visible/editable. Reverse with `form_type=form`. The `custom_UI` content survives `form ↔ custom` round-trips.

**Verify:** `getFormInfo(id_form)` returns the updated `form_name`. To confirm `form_type` change: `getForms` returns each form's `form_type` (note: `getFormInfo` does NOT return `form_type` — only `getForms` does).

### `deleteForm`

> On a Gen7 server `deleteForm` moves the form to the Trash, from which it can be restored. What follows is JET 6.1. See **On a Gen7 server** ([gen7-differences.md](gen7-differences.md)) → The Trash for forms.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=deleteForm" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42"
```

**Response:**
```json
{ "status": "success", "message": "Form deleted successfully" }
```

Deletes the form, its records, its subforms (with their rows), and its `custom_UI` content. Use for both regular and custom forms (no `deleteCustomForm` method exists).

> ⚠️ **`deleteForm` is final — export the records first, then confirm the id.** A form removed this
> way goes with its records: it stays out of `getDeletedForms`, `restoreForm` answers
> `"Deleted form not found"`, and its records answer `"Form not found"`. Two habits make it safe:
> pull the records with `getRecords` and confirm you have them, and read the `id_form` back from
> `getFormInfo` to check the `form_name` is the one you intend. When you may want the form again
> later, retire it instead — `updateForm(is_active=0)` keeps it recoverable (see **Retiring a form**
> below).

> **Triggers and field mappings are not part of that cascade — remove them first.** After
> `deleteForm`, the form's triggers still exist pointing at the deleted `id_form`, and
> `getFieldMappings(id_form)` still returns its fields. The same applies one level down: a subform
> removed by the cascade leaves its own triggers and fields behind too. Because every listing method is
> scoped by `id_form`, and the id no longer appears in `getForms`, those leftovers are hard to find
> later. Tear down in this order:
>
> 1. `getTriggers(id_form)` → `deleteTrigger` each (do the subform's triggers too)
> 2. `getFieldMappings(id_form)` → `deleteFieldMapping` each
> 3. `deleteForm(id_form)`

> **Gen7 servers with the Trash: `deleteForm` is not final.** Where the engine extension lists `getTrash`
> (`getExtMethods`), `deleteForm` moves the form and every subform under it to the Trash and answers
> `{"status":"success","message":"Form moved to the Trash","in_trash":true}`. Records, fields, automations and
> files are all kept, so skip the teardown steps above. `restoreForm` (or `restoreFromTrash`) brings the form back
> as it was; a subform that went with its parent can only come back with it. Removing for good is separate and
> admin-only:
>
> | Method | Params | Does |
> |---|---|---|
> | `getTrash` | none | Lists trashed forms with `subforms`, `records`, `fields`, `automations`, `files`, `bytes`, `deleted_at`, `deleted_by` |
> | `restoreFromTrash` | `id_form` | Puts it back (archived again if it was archived when deleted) |
> | `purgeTrashedForm` | `id_form`, `confirm_name` (the form's exact name) | Removes it and its subforms for good: records, fields, automations and their history, and their files |
> | `emptyTrash` | `confirm=EMPTY` | Removes everything in the Trash for good, including forms other people put there |
>
> To remove one form you created, purge it by name rather than emptying the Trash. Archiving with
> `updateForm(is_active=0)` is unchanged and never touched by the Trash.

**Verify:** `getForms` should not include the deleted `id_form`, and `getFormInfo(id_form)` returns an error. Also confirm the teardown was complete: `getTriggers(id_form)` and `getFieldMappings(id_form)` should both come back empty — note that `getFieldMappings` still answers `success` for a deleted form, so an empty list is the signal, not an error.

### Retiring a form recoverably — `updateForm(is_active=0)`, `getDeletedForms`, `restoreForm`

When you want a form out of the way but might need it back, retire it instead of deleting it. This is the only reversible route.

```bash
# retire — the form leaves getForms and getFormsList
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updateForm" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" -F "is_active=0"

# list what has been retired
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getDeletedForms" -F "project=myproject" -F "session_key=$SK"
# → { "status":"success", "forms":[ { "id_form":42, "form_name":"...", "date_created":"..." }, ... ] }

# bring it back
curl -X POST "{host}/api_v3/api.php" \
  -F "method=restoreForm" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42"
# → { "status":"success", "message":"Form restored successfully" }
```

| Route | Reversible? | In `getDeletedForms`? | Records afterwards |
|---|:--:|:--:|---|
| `updateForm(is_active=0)` | ✅ `restoreForm` | yes | **still fully readable and writable via the API** |
| `deleteForm` | final | no | removed — `"Form not found"` |

> **Retiring tidies the form list; permissions control the data.** A retired form keeps working
> underneath: its records still answer `getRecords`, still accept `createRecord` and `updateRecord`,
> and its automations still fire for anyone holding access. So reach for `is_active=0` when you want
> the form out of the way, and for `updatePermissionGroup` when you want the data out of reach —
> revoke the form from the roles that hold it. To do both, export the records, revoke access, then
> `deleteForm`.

**Verify:** after retiring, `getForms` should no longer list the `id_form` and `getDeletedForms` should include it. After `restoreForm`, it should be back in `getForms`.

### Custom Form trio

These three methods manage `custom_UI` (HTML content rendered in custom forms). They exist but are NOT listed in `available_methods` error response — must know names to use.

#### `createCustomForm`

Create a new form with `form_type=custom` and set its `custom_UI` content in one call.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createCustomForm" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "form_name=Customer Dashboard" \
  -F "custom_UI=<htmlcontent>" \
  -F "group_name=Workspace"
```

**Response:**
```json
{ "status": "success", "message": "Custom form created successfully", "id_form": 43 }
```

#### `getCustomForm`

Retrieve a custom form's HTML content. **Admin-only** — this is the sole API path to read `custom_UI` HTML back, and the read is gated to `user_type=admin` sessions. Non-admin partners building external renderers must either authenticate as an admin or pre-fetch the HTML server-side and pass it forward.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getCustomForm" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=43"
```

**Response:**
```json
{
  "status": "success",
  "data": {
    "id_form": 43,
    "form_name": "Customer Dashboard",
    "form_type": "custom",
    "custom_UI": "<!DOCTYPE html>...",
    "is_active": 1
  }
}
```

**Note:** `custom_UI` is returned as RAW HTML (not entity-encoded). Sanitize before rendering untrusted content to prevent XSS.

#### `updateCustomForm`

Update `custom_UI` content on an existing custom form.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updateCustomForm" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=43" \
  -F "custom_UI=<new htmlcontent>"
```

**Response:**
```json
{ "status": "success", "message": "Custom form updated successfully" }
```

**See [`/jet-custom-ui`](../../jet-custom-ui/SKILL.md) skill for the full pattern** — size cap (the server's maximum request size — commonly 1 MB by default, often raised to 10 MB+; check with your JET admin), JS delivery (inline, external src, or data URL), mobile back button, auto-injected globals.

**Verify (createCustomForm/updateCustomForm):** `getCustomForm(id_form)` returns the stored HTML. Byte-compare with your sent source — the roundtrip is byte-perfect, trailing newline included. If the stored copy is larger by exactly one byte per line, that is your client form-encoding the payload (`application/x-www-form-urlencoded` rewrites newlines to CRLF before sending) — push as multipart and the compare matches. To verify rendering: open the form in JET WebView/UI and confirm your JS ran.
