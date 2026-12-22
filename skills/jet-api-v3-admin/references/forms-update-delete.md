# jet-api-v3-admin: Changing, retiring and deleting forms; custom forms

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

For a method marked ○, read the result back the first time you rely on it.

## Form management (3 + Custom Form trio)

### `updateForm`

Update form metadata. Useful for converting form_type, renaming, etc.

**Pre-validate `form_name` client-side.** Send `form_name` only when you intend to change it, and confirm the new value is non-blank first: trim it and check something remains. From engine extension 1.104.8 the server refuses an empty `form_name`, or one of spaces only (`form_name must be non-empty`), and saves nothing. Omitting `form_name` is a safe no-op, so for a partial update that only changes `access_level`, `icon`, or `group_name`, leave `form_name` out of the request entirely rather than sending an empty value. `form_name` also has a varchar cap (~255 chars); longer values are rejected.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updateForm" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "form_name=Customer Master" \
  -F "form_type=custom"
```

**Note: `form_type=custom`** converts a regular form to a custom form. After this, the `custom_UI` field becomes visible/editable. Reverse with `form_type=form`. The `custom_UI` content survives `form ↔ custom` round-trips.

**Verify:** `getFormInfo(id_form)` returns the updated `form_name`. To confirm a `form_type` change: `getForms` returns each form's `form_type` under `forms` (`getFormInfo` does not return `form_type`).

### `deleteForm`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=deleteForm" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42"
```

**Response:**
```json
{ "status": "success", "message": "Form moved to the Trash", "id_form": 42, "in_trash": true }
```

`deleteForm` moves the form and every subform under it to the **Trash**. Records, fields, automations,
files and the `custom_UI` content are all kept, so no teardown of triggers or field mappings is needed
first. Use it for both regular and custom forms (no `deleteCustomForm` method exists).
`restoreFromTrash` brings the form back as it was; a subform that went with its parent can only come
back with it. Before you move a form, `getFormDependents` says what other forms do with it.
Removing for good is separate and admin-only:

| Method | Params | Does |
|---|---|---|
| `getTrash` | none | Lists trashed forms with `subforms`, `records`, `fields`, `automations`, `files`, `bytes`, `deleted_at`, `deleted_by`. Its `form_type` is the stored name: `master` (form), `child` (subform), `customized` (custom form) |
| `restoreFromTrash` | `id_form` | Puts it back (archived again if it was archived when deleted) |
| `purgeTrashedForm` | `id_form`, `confirm_name` (the form's exact name) | Removes it and its subforms for good: records, fields, automations and their history, and their files |
| `emptyTrash` ○ | `confirm=EMPTY` | Removes everything in the Trash for good, including forms other people put there |

> **A purge is final: confirm the form first.** Read the `id_form` back from `getFormInfo` to check
> the `form_name` is the one you intend, show the person `getTrash`'s counts, and get the name from
> them. To remove one form you created, purge it by name rather than emptying the Trash. Archiving
> with `updateForm(is_active=0)` is a separate route and is never touched by the Trash.

**Verify:** `getForms` should not include the trashed `id_form`, and `getTrash` should list it.

### Retiring a form recoverably: `updateForm(is_active=0)`, `getDeletedForms`, `restoreForm`

When you want a form out of the way but its records still in use, retire (archive) it instead of moving it to the Trash.

```bash
# retire: the form leaves getForms and getFormsList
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

| Route | Brought back with | Listed by | Records afterwards |
|---|---|---|---|
| `updateForm(is_active=0)` | `restoreForm` | `getDeletedForms` | **still fully readable and writable via the API** |
| `deleteForm` | `restoreFromTrash` | `getTrash` (not `getDeletedForms`) | kept in the Trash; the form's automations do not run |
| `purgeTrashedForm` | cannot be brought back | | removed for good |

> **Retiring tidies the form list; permissions control the data.** A retired form keeps working
> underneath: its records still answer `getRecords`, still accept `createRecord` and `updateRecord`,
> and its automations still fire for anyone holding access. So reach for `is_active=0` when you want
> the form out of the way, and for `updatePermissionGroup` when you want the data out of reach:
> revoke the form from the roles that hold it. To do both, export the records, revoke access, then
> `deleteForm`.

**Verify:** after retiring, `getForms` should no longer list the `id_form` and `getDeletedForms` should include it. After `restoreForm`, it should be back in `getForms`.

### Custom Form trio

These three methods manage `custom_UI` (HTML content rendered in custom forms). `getApiInfo` lists all three under `core_methods`.

#### `createCustomForm`

Create a new form with `form_type=custom` and set its `custom_UI` content in one call.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createCustomForm" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "form_name=Customer Dashboard" \
  -F "custom_UI=<page.html" \
  -F "group_name=Workspace"
```

**Response:**
```json
{ "status": "success", "message": "Custom form created successfully", "id_form": 43 }
```

#### `getCustomForm`

Retrieve a custom form's HTML content. **Admin-only**: this is the only API path to read `custom_UI` HTML back, and the read is gated to `user_type=admin` sessions. If your renderer runs without an admin session, either authenticate as an admin or pre-fetch the HTML server-side and pass it forward.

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
  -F "custom_UI=<page.html"
```

`custom_UI=<page.html` sends the content of the file `page.html`.

**Response:**
```json
{ "status": "success", "message": "Custom form updated successfully" }
```

**See [`/jet-custom-ui`](../../jet-custom-ui/SKILL.md) skill for the full pattern**: size cap (the server's maximum request size; check with your JET admin), JS delivery (inline, external src, or data URL), mobile back button, auto-injected globals.

**Verify (createCustomForm/updateCustomForm):** `getCustomForm(id_form)` returns the stored HTML. Byte-compare with your sent source: the roundtrip is byte-perfect, trailing newline included (before engine extension 1.193.0 the brackets 〈 and 〉, U+3008 and U+3009, read back as `<` and `>`). If the stored copy is larger by exactly one byte per line, that is your client form-encoding the payload (`application/x-www-form-urlencoded` rewrites newlines to CRLF before sending): push as multipart and the compare matches. To verify rendering: open the form in JET WebView/UI and confirm your JS ran.
