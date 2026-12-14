# jet-api-v3-admin: On a Gen7 server: housekeeping, backups and theme

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## On a Gen7 server

### Housekeeping and data care

| Method | What it does | Params and answer |
|---|---|---|
| `getActivityLogs` | The site's audit log, newest first | `limit`, `offset`, `username`, `activity` (contains), `action` (one exact action, or a JSON list); `logs: [{id_log, username, activity_type, id_form, date_time}]`, `total` |
| `getDiskUsage` | Space the site uses | `database_bytes`, `database_tables`, `files_bytes`, `total_bytes` |
| `getFormsActivity` | For up to 20 forms per call: how many records each holds and when a record still in it was last added or changed. The check behind a "which forms are still in use" review | `ids` (comma list of form ids); `forms: [{id_form, records, last_change}]` in the order asked, `pending` (ids not started because the call's time, about 10 seconds, was used: ask again for those), `indexed`. `last_change` is `null` for a form with no records. One form may answer `error` instead: `not_found`, `timeout` (too big to read in time; `records` is still given when the count was read) or `failed`. **Exact or nothing: no figure is estimated.** When none of the ids is a form: `Form not found`, `code: not_found`. Site admins, or a app manager with Forms (their own apps' forms only). One check at a time per person (engine 1.76.0) |
| `getHistoryOptions`, `setHistoryOptions` ○ | Which actions the record history keeps | `options: {Login, Logout, AddForms, UpdateForms, DeleteForms, AddRecords, UpdateRecords, DeleteRecords}` |
| `deletePermissionGroup` | Removes a permission group and its id from users, forms and fields | `id_group`, `confirm_name` (the group's exact name); `removed_from_users`, `removed_from_forms`, `removed_from_fields`. Refused where it would leave a field visible to everyone |
| `getFieldValueResidue`, `purgeFieldValues` | `deleteFieldMapping` removes a field's definition and leaves its values, which reappear if a field of that name is made again. These count and erase them | `id_form`, `field_name`; `count`. The purge also needs `confirm_name` (the field name again) and answers `deleted` |
| `repairRecordOwners` | Re-derives each record's owner from its owner field, for records saved before the field existed | `id_form`, `dry_run=1` first; `scanned`, `changed`, `unresolved`, `next_offset`, and since 1.61.0 `ambiguous` (records whose owner name two active people share: left as they are, never guessed) |
| `requeueEmailJobs`, `deleteEmailQueueItems` ○ | Put stuck emails back in the queue, or remove rows (the core's `getEmailQueue` only lists) | `ids` (JSON list); `requeued`, `not_found` |
| `listJobs` | The site's running jobs and those of the last day (`/jet-api-v3` → Long operations as jobs) | `jobs: [{id, kind, op, id_form, form_name, username, state, waiting, done_units, total_units}]`. A site admin may `cancelJob` anyone's |
| `getReadTables` and `setReadTables` ○, `setReadTableForm` ○, `setReadTableSorts` ○ | Read tables: a faster read path for very large forms (off by default; `min_records` 50,000) | Decide with the server's owner before switching it on |
| `getBackupSetup` and the backup methods | A scheduled, encrypted backup of the site to storage the site owns | **Site backups** below |
| `optimizeTables` ○, `clearOldTriggerHistory` ○, `clearOldData` ○, `sendTestEmail` ○ | Maintenance from the System settings screen | `clearOldData` deletes for good and asks for `confirm_name`: leave it to the screen unless the owner asked |
| `getAIProfiles`, `saveAIProfile`, `getAITemplates` ○, `getAICalls` ○ | AI profiles, prompt templates and the call log | See `/jet-automation` → The Ask AI step |
| `setAIReading` ○ | The project's own switch for letting AI profiles read records | `on` (1 or 0); answers `reading` and `reading_off`. `on=0` stops every running question at its next step. The server's owner holds a master switch above it. Audited. See `/jet-automation` → The Ask AI step |

### Site backups

Extension 1.21.0 and later; `getBackupSetup` answers `installed: false` where the worker is not set
up. An **encrypted** backup to storage the site owns — the key is made on the site and the backup
cannot be read without it.

| Method | Takes | Notes |
|---|---|---|
| `getBackupSetup` | — | `installed`, `protocols` (sftp, ftps, s3, webdav, smb), `key`, `destinations`, `schedule`, `history`, `server_time` |
| `createBackupKey` ○ | `confirm` | `fingerprint`, `key_file`, `file_name`, `replaced`. **Download and keep the key file off the site.** Replacing it makes every earlier backup unreadable |
| `deleteBackupKey` ○ | `confirm` | Same warning, permanently |
| `saveBackupDestination` ○ | `id`, `password`, `allow_delete`, `object_lock_days` | Answers `destination` |
| `deleteBackupDestination` ○ | `id` | `schedule_stopped` tells you the schedule pointed at it and was stopped |
| `testBackupDestination` ○, `runBackupNow` ○ | `dest_id`, `full` | Both queue work and answer `request_id` at once — they do not block. `runBackupNow` refuses without a key |
| `getBackupRequest` ○ | `request_id` | `done`, `result` — poll this after either of the two above |
| `setBackupSchedule` ○ | `enabled`, `time_of_day`, `full_day`, `keep_sets`, `dest_id` | Answers `schedule` |
| `getBackupHistory` | `limit` | `history`, `count` |

### Theme and personalisation ○

Site-wide look. `getThemeFiles` answers `themes: [{file, name}]` and `current`; `applyThemeFile`
takes `name` and reports `applied`, `skipped`, `missing`; `exportTheme` answers the whole
`theme_*` set as JSON; `resetTheme` clears it. `getPersonalisation` answers three image slots
(`logo`, `background_web`, `background`), each `{url, has_value}`; `setPersonalisationImage` takes
the upload and `clearPersonalisationImage` empties a slot. Theme values are checked strictly — a
colour or size that does not parse is refused rather than stored.

### Odds and ends

| Method | What it does |
|---|---|
| `signEveryoneOut` ○ | **Ends every session on the site** (1.53.0), so everyone signs in again — the lever to pull after a credential scare. Admin, needs `current_password` and `confirm` (`confirm_needed` without it). Answers `signed_everyone_out_at` and a **fresh `session_key` for the caller**, so the admin who pulled it is not locked out of their own screen. Not exercised here: it would have signed out every user of a live site |
| `getSignInProviders` | What the sign-in page offers: `available`, `providers` (empty where none is configured). No session needed |
| `redeemMobileHandover` | **No session.** Trades a one-time `code` for a full session, for handing a signed-in session to the JET mobile app. Rate-limited |
| `getReadTableRow` | One record straight from a form's read table: `id_form`, `id_row`, `drain`; answers `values`, `read_table`, `state`, `equal`, `queued`, `queue_left`. `equal` compares the read table against the live row — use it to check a read table is keeping up |
| `dismissReadTableAdvice` | Hides the "this form would be faster with a read table" advice for a form: `id_form`; `dismissed`, `again_at` |
