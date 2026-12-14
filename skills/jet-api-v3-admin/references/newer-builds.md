# jet-api-v3-admin: Admin methods on newer JET 6.1 builds

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Admin methods on newer builds (first seen 2026-10-27)

A core build released on 2026-10-27 adds these admin methods while `version.txt` still reads 6.1.5.
**Check `available_methods` first** (the error reply of an unknown method lists every method the
build has; this build lists 119). Parameters are from the build's own specification; the probes made
here only confirmed each method's required-parameter error, except where noted. Record-level
additions (bulk update, changed records, files, import and export of records, public form access from
the caller's side) are in `/jet-api-v3` → Methods on newer builds.

| Method | What it does | Key parameters and cautions |
|---|---|---|
| `importUsers` | **Creates user accounts in bulk**, the first create-user API | `rows` JSON array of `{email, username, password, firstname, lastname, usertype, group, remark}` or multipart `file` (XLSX/CSV with that header row); `dry_run=1` validates without writing; `send_email=0` skips the registration email. A row with only `username` and `group` changes an existing user's groups |
| `exportUsers` | CSV of all active users (email, username, names, type, groups) into `generateUploads/`. The answer names it in `file`; fetch it with `downloadFile` (no URL: the folder is not served over the web) | `download=1` streams it instead. **Runs with no parameters** |
| `deleteFormGroup` | Removes an app group | `group_name`; `keep_forms=1` (default) ungroups the forms, `0` soft-deletes them (restorable with `restoreForm`) |
| `getFormApiKey` / `regenerateFormApiKey` | The per-form key of the legacy `jetapi.php` endpoints | `id_form`; regenerate replaces the key and breaks callers that hold the old one |
| `createPublicAccessLink` / `getPublicAccessLinks` / `deletePublicAccessLink` | Anonymous share links for a form, as the Public access dialog makes them | `id_form`, `share_name`, `days` (default 7, `0` never expires), `permissions` (1 view and insert, 2 view only, 3 insert only); callers then use `getPublicForm` / `submitPublicForm` with the returned token, no session |
| `getDashboardItems` / `createDashboardItem` / `updateDashboardItem` / `deleteDashboardItem` | Chart widgets of the global dashboard (`form_id=-1`), the home page (`0`) or a form dashboard (`>0`) | `params` JSON (`chart_type`, `title`, `algorithm`, `field_1`, `conditions`) or a legacy `item_url`; `item_order` |
| `getReports` / `createReport` / `deleteReport` / `runReport` | Saved filter reports (the Selectors page) and running them | `runReport`: `id_report`, or ad hoc `id_form` + `filters` JSON `[{field, op, value}]` with `op` in equal, not equal, contains, more than, less than (and the "or equal" forms); `format=csv`; `limit` max 1000 |
| `getScheduledJobs` / `cancelScheduledJob` | The scheduler table of delayed actions (`pending` until the cron runs them) | filters `status`, `id_trigger`, `record_id`, dates; cancel by `id` or `ids` |
| `getEmailQueue` | The outgoing email queue (`source=job`: status 1 pending, 2 sending, 0 sent) or the delivery log (`source=history`) | `status`, `email`, `limit` |
| `exportSite` | **A full site backup, written immediately**: mysqldump of the database plus the uploads folder into `backups/<site>_<stamp>.jts` | **Runs with no parameters and no confirmation**; `list=1` only lists existing backups; `include_uploads=0` for the database alone. Make sure `backups/` is not served by the web server |
| `importSite` | **Restores a `.jts` backup over the whole site database** and merges its uploads | `confirm=yes` is mandatory; `file` upload or `backup_name` from the backups folder. Irreversible: export first |
| `ssoLogin` | Headless SSO against a provider saved under single sign-on | see `/jet-api-v3` |
