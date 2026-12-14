# jet-api-v3: Methods on newer JET 6.1 builds

> Part of the `jet-api-v3` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Methods on newer builds (first seen 2026-10-27)

A core build released on 2026-10-27 adds these methods while `version.txt` still reads 6.1.5, so the
version number does not tell you whether they exist. **Check the method list first:** call any
unknown method (`method=versionProbe`) and read `available_methods` in the error reply; a build with
these methods lists them (119 methods instead of 82). A Gen7 server leaves the list out of that reply:
read `core_methods` from `getApiInfo` there. Its reply names the method instead (`"Invalid or missing method
parameter: versionProbe is not a method on this server. getApiInfo lists the methods."`), so match the start of the
message, never the whole text. Each takes the usual `project` and
`session_key` unless noted. Parameters below are from the build's own specification; only the
required-parameter errors were exercised.

| Method | What it does | Key parameters |
|---|---|---|
| `updateRecords` | The same values written into several records (bulk edit); update automations run per record | `id_form`, `id_rows` (whole numbers, comma-separated; on Gen7 an item that is not a whole number refuses the call), then `<field>=value` |
| `getChangedRecords` | Records added or changed after a moment, for incremental sync; each carries `changed_fields` | `id_form`, `since` (`Y-m-d H:i:s` server time or unix seconds), `include_all_fields=1`, `limit` (max 1000) |
| `uploadImage` | Stores a PNG or JPEG and returns the `path` and the `html` snippet a signature, drawing, camera or clipboard field stores | multipart `file` or `image_base64`, `field_type`, 10 MB maximum |
| `downloadFile` | Streams a stored file (not JSON on success); several `paths` come back as one zip | `path` (`uploads/...`, `resource/...`, `generateUploads/...`), `paths`, `name`, `onetime=1` deletes a generated file after sending (attachments and room files are never deleted). A `generateUploads/` file is served only to the user who made it, or an admin |
| `exportRecords` | CSV or JSON of a form's visible fields into `generateUploads/`. The answer names it in `file`; fetch it with `downloadFile` (the folder is not served over the web, so there is no URL) | `id_form`, `format`, `fields`, `Search_<field>`, `match`, `search`, `include_files=1`, `download=1` |
| `importRecords` | Bulk create from CSV, XLSX or a `rows` JSON array; headers map to field names or labels | `id_form`, `file` or `rows`, `mapping`, `dry_run=1` first, `skip_triggers=1`, `clear_first=1` (admin, deletes the form's records first) |
| `createSubformRecordsBatch` | Several subform rows under one owning record in one call | `id_form` (the subform), `id_record`, `rows` |
| `searchAndUpdateSubformRecords` | Exact-match update of subform rows | `id_form` (the subform), `Search_<field>` filters on the subform's own fields and/or `parent_row_id` (the owning record), `match` (`all`, the default, or `any`), then `<field>=value`. With `parent_row_id` and no `Search_` filter it updates every row of that record. Answers `records_updated`, `updated_ids`, `updated_fields` |
| `searchAndDeleteRecords` | Deletes the main-form records that match exact filters; at least one filter is mandatory, subform children go too. Check every `Search_` name: JET 6.1 skips one that is not a field and deletes on the rest; Gen7 from engine extension 1.175.0 refuses the call | `id_form`, `Search_<field>`, `match`, `limit` |
| `getDocument` / `saveDocument` | The HTML held by a document-type field value (`document-...` ids read from the record) | `document_id`, `content` |
| `deleteNotification` | Removes the caller's notifications | `id` or `ids` |
| `registerPushToken` | Registers the device token push notifications are sent to | `fcm` |
| `getPublicForm` / `submitPublicForm` | **No session.** Reads a form, and inserts a record as a guest, through a public access link's token (`/jet-api-v3-admin` → public access links) | `token`, `id_form`, then `<field>=value` |
| `ssoLogin` | **No session.** Two-step SSO: `action=start` returns the provider's authorization URL, `action=callback` exchanges the code for a session. On Gen7 from engine extension 1.178.0 the two calls belong together: see [gen7-differences.md](gen7-differences.md), "Single sign-on" | `provider_id`, `redirect_uri`; on the callback also `code` and, on Gen7, `state` |

Admin-only additions of the same build (users import and export, public access links, dashboard
items, reports, form API keys, scheduled jobs, the email queue, site export and import) are in
`/jet-api-v3-admin` → Admin methods on newer builds.
