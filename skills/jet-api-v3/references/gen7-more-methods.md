# jet-api-v3: On a Gen7 server: people, views, reports, AI and the rest

> Part of the `jet-api-v3` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## On a Gen7 server

### People, names and owners

Created by, Last updated by, Owner (person) and Person fields store a person's **name** as text (`First Last`), as it
was when the record was saved. The account behind a record is kept separately, and a Gen7 server lets a page read it
(checked 11 Nov 2026, extension 1.61.0):

| Parameter | On | What it does |
|---|---|---|
| `with_owner=1` | `getRecords`, `getRecord`, `queryRecords` | Adds `_owner_id` to each record: the account (`id_user`) that owns it, its creator unless an Owner (person) field gave it to someone else. Who owns other people's records is told only to an admin or to someone who may see an Owner (person) or Created by field of the form; anyone else gets their own id on their own records and `null` on the rest. `null` on a form owned by permission groups |
| `owned_by=me` or `owned_by=<id_user>` | `getRecords`, `getRecord`, `queryRecords`, `aggregateRecords` | Only the records that account owns. `me` works for everyone; another account needs an admin or a form where the caller may see Owner or Created by. Refused on a form owned by permission groups. The form's own access rules still apply: it narrows, it never opens a record the caller could not read |

Your own `id_user` comes from `getUserInfo` (`user.id_user`).

- **Find "my records" by account** (`owned_by=me`, or compare `_owner_id`), never by comparing Created by with a name:
  a name changes, and two accounts may have had the same one.
- **Send only the fields that changed.** A page that posts a whole record back still saves after a rename (an unchanged
  Person or Owner value passes), but leaving a field out is the safe habit.
- **Names are unique among active people** on a Gen7 server: `createUser`, `updateUser` and the user import refuse a
  name an active person has (`code: name_in_use`); in one's own profile, a name another account has or had is refused
  too. Two active people who already shared a name before this rule can still be refused as owners (Owner unclear).
- **What a rename reaches.** After a name change the person, or an admin, can show the current name on the records
  that hold an earlier one (Gen7 screens: My profile and Admin > Users; API: `countNameUses` with `mode=after`, then
  `startJob` `kind=rename`). Only those four kinds of field change; History and Last updated stay; no automation runs.
  A rename never reaches: a name typed into another field, an automation condition or step that holds a name as text
  (`Owner equals "Old Name"`), saved filters and reports, chat messages, and webhook syncs (no automation runs, so
  nothing is sent). Check those yourself after a rename.

### More record-level methods

Parameters are from the engine's own source. Methods marked ○ were not exercised in this check.

| Method | What it does | Key parameters and answer |
|---|---|---|
| `getExtMethods` | The extension's method list and version | `methods`, `version` |
| `getClientSettings` | The settings a client may know: site name, idle and auto-logout minutes, password minimum, languages, `upload_max_mb`, `allowed_file_extensions`, `record_file_extensions`, `upload_name_rules` | none |
| `getMyPermissions` | The caller's rights per form, worked out as the engine does | `forms: {"<id_form>": {view, add, edit, delete}}`, `is_admin`, `user_type`, `platform`, `hidden_forms` |
| `globalSearch` | Text search across every form the caller may view | `q` (2 to 100 characters), `limit` (50, at most 200), `also` (engine extension 1.167.0 or later: a JSON list of at most 4 more texts of 2 to 100 characters, searched with `q`; send the stored form of an amount or a date typed as it is shown, `["14850000"]` for 14,850,000); `results: [{id_form, form_name, total, total_capped, matches: [{id_row, field_name, snippet, by, field_type, currency}]}]`, `total`, `total_capped`, `count`, `truncated`, `searched_forms`, `skipped`, `links_capped`. From 1.167.0 a record is counted and listed once; `by` is `field` or `audit` (found only through Created by or Last updated by), and the field matches come first and are kept first under the limit; `currency` comes with a Currency field. From 1.169.0 a Link to a record field is found by the name it shows, for names the caller may read, and no longer by its bare record number; `links_capped: true` means more linked records held the words than were used (1,000 a field, 2,000 a form ○), so some records may be missing. `job_ok=1` lets big forms run as a job; if what the caller may read through a link changes meanwhile, `getJobRecords` answers `"What this search could read through a Link to a record field has changed for you. Search again."` ○. Refusals: `also must be a JSON list of at most 4 texts`, `each text of also must be 2 to 100 characters of plain text` |
| `getRecordHistory` | Who saved a record, and when | `id_form`, `id_row`, `limit`, `offset`; `history: [{id_activity, activity_type, description, username, activityDate}]`. It says who and when, not which fields changed |
| `duplicateRecord` | Copies a record of the same form | `id_form`, `id_row`; `id_row` (the copy), `source_id_row`, `cleared_fields` (no-duplicates fields are left empty in the copy) |
| `getFieldsForView` | Field definitions for any user who may view the form (core `getFieldMappings` is admin only), field rules included | `id_form`; `fields: [{id_field, field_name, field_label, field_type, is_required, is_readonly, is_unique, max_length, dropdowndata, set_def_date_time, show_as, can_change, ...}]`. `id_field` from engine extension 1.168.0. A QR code field (`displayQR`) also answers `field_masked`: the field it is made from, as that field's id or name, only when that field is on this list too; otherwise `""`. A text field's input mask is never answered here |
| `getFieldChoices` ○ | The names a Person or Permission-group field accepts | `id_form`, `field`; `names` |
| `getFieldValueCounts` | Each value a choice field holds, with its number of records, counted on the server across every record the caller may see: the list a filter needs. A value that is no longer one of the field's options is listed too; blank values are not | `id_form`, `field` (a Dropdown, Checkbox, Person, Permission group, Owner, Created by or Last updated by field; any other type is refused: `field: 'Title' is not a choice field ...`), `q` (only values containing this text, any case, at most 200 bytes), `limit` (default 500, at most 1000); `field`, `values: [{value, count}]` largest first, `truncated`. Values are told apart exactly, case and trailing spaces included, as the filter ops `eq` and `in` match them, so filtering on a listed value returns exactly `count` records. 60 calls a minute per person (engine 1.97.3) |
| `getFormViews`, `saveFormView`, `deleteFormView` | Saved views of a form's records, personal or shared | `saveFormView`: `id_form`, `name`, `view` (JSON with only `cols`, `filter: {field, value}`, `sort: {key, dir}`, `query`; any other key is refused), `share` = `me`, `form` or `groups`, `id_groups`, `id` to change one. Answers `view: {id, name, view, share, owner, mine, can_edit}` |
| `getFormReports`, `runFormReport` ○, `saveFormReport` ○ | Reports per form: a JSON spec the server checks and computes with the caller's rights. Build one in the Gen7 Reports screen, then `runFormReport(id)`; `period_range` replaces its period for one run | `id_form`; `id`. Versions and drafting: **Reports: versions and drafting** below |
| `makeRecordPdf` | One record as a PDF. The answer is the file itself (`application/pdf`, an attachment named after the form and the record), not JSON | `id_form`, `id_row`, `lang` |
| `emailMeFile` ○ | Mails a file the page made to the signed-in person's own address, for the JET mobile app, which cannot save downloads | multipart `file`, up to 10 MB; CSV, Excel, PDF or ZIP |
| `getNotifications`, `markNotificationRead` ○, `markAllNotificationsRead` ○ | The caller's bell notifications | `unread_only`, `limit`, `offset`; `notifications`, `unread_count`, `total` |
| `getUserPreferences`, `setUserPreference`, `deleteUserPreference` | A per-user key and value store for a UI (column widths, a layout). Values come back exactly as sent | `key` (`a-z 0-9 _ . : -`, up to 100), `value` (text up to 64 KB); `keys` (comma list) to read |
| `getDiscussionMessagesSince` ○ | A discussion room's messages after a cursor, oldest first, for polling | `id_discussion`, `after_id` |
| `changePassword` ○ | The caller's own password | `current_password`, `new_password` (the site's minimum length; not one of the last few) |
| `getUser`, `updateUser` | The caller's own account (an admin: anyone's, see `/jet-api-v3-admin`) | `id_user`; own `first_name`, `last_name`, `email`, `photo` |
| `get2FAStatus`, `request2FACode` ○, `verify2FACode` ○ | The two-step sign-in code | `request2faMethod` (0 device, 1 email); `code` |
| `requestPasswordReset` ○, `resetPassword` ○ | **No session.** Emails a reset link; always answers success, so it never reveals whether an account exists | `login`, `reset_url_base`; then `token`, `new_password` |
| `getAIProfiles`, `askAI` ○ | Ask a model through an AI profile the caller's group may use (profiles are made by an admin, see `/jet-automation`) | `profile`, `template` or `prompt`, `vars`, `id_form`, `id_row`. Over a daily limit of the profile (engine 1.95.0) it answers `status: error` with `limit` (`daily_per_person`, `daily_total`, or `daily_check` when the count could not be read), `resets_at` and `retry_after` in seconds. Each profile in `getAIProfiles` answers `reads_records` (engine 1.97.0): `true` means `askAI` with a text answer starts a question to step, see `askAIStep` below. From engine extension 1.173.0, with a template and a record or a profile that reads records, a field protected from AI goes to the model as a stand-in such as "Holder 1", and the answer gets the real values back for the person who asked, for fields that person may see; what the person types into a question goes as it is (`/jet-automation` → ask-ai.md) |
| `getAIRecordJobs` | Which fields an Ask AI step is filling on a record right now | `id_form`, `id_row`; `pending`, `recent` |
| `askAIStep`, `cancelAI` | A question put to an AI profile that **may read records** does not answer in one call: `askAI` answers at once with an `ask_id`, and the caller then steps it. Call `askAIStep` until `state` is no longer `running`; `cancelAI` stops it | `ask_id` (the 32 hex characters `askAI` gave). Every answer: `ask_id`, `state` (`running`, `done`, `cancelled`, `failed`, `stopped`), `step`, `max_steps`, `phase`, `reads: [{step, tool, id_form, form_name, rows, total, cut, clipped, outcome, at}]` (the reads the server ran for the model, with the asker's own rights; `total` is exact, `cut` means only part was sent back), `usage: {input_tokens, output_tokens, estimated}`, `model`, `id_call`. When `done`: `text`, `text_kept`, and the checks `complete`, `figures_checked`, `unverified_figures`, `links_removed` and `answer_cut` (what each means: `/jet-automation` → Questions that read records → The answer). Show `text` as text (`textContent`), never as HTML or through a Markdown renderer. In a custom page `jetAskAI` runs this loop (`/jet-custom-ui` → Asking the AI from a page). When it ended any other way: `code` and `message`. `busy: true` with `retry_after` means another call is already working on this question, and `waiting: true` that the step is waiting for a slot: call again after that many seconds. `cancelAI` adds `cancel_asked: true`. An id that is not the caller's own question: `{"status":"error","code":"ai_no_question"}`; a malformed one: `ask_id is not valid`. 300 calls a minute per person (engine 1.97.0). The profile's reading list is an admin's to set: `/jet-automation` → The Ask AI step |
| `getRecordWaitingSteps` | The automation steps that are waiting for their time on one record, soonest first, for anyone who can open the record | `id_form`, `id_row`; `steps: [{id, step, action_type, step_label, run_at, queued_at, held, due}]`, `can_cancel` (the caller may edit the record), `timezone`. `held`: the automation is switched off, so the step waits until it is on again. `id_trigger` and `automation` (its name) are filled for admins only. No step text and no record value is answered. A record with nothing waiting answers `steps: []` (engine 1.86.0; `/jet-automation` → Automations On a schedule, and steps that wait) |
| `cancelWaitingStep` ○ | Ends one waiting step, for anyone who may edit that record | `id` (from `getRecordWaitingSteps`); answers `id`. Run history gets a line naming who cancelled it. A step that already ran, was cancelled, or never existed answers `This step is no longer waiting` |
| `getImportLimits`, `previewImportFile` ○ | The largest import file and row count; a file's columns before an import | `max_mb`, `max_rows`, `max_rows_job` |
| `reportIssue` ○ | Emails a short problem report to the site's own recipients; nothing is stored. Since 1.50.0 it also takes **up to 3 files** (screenshots, screen recordings, text or log files; 10 MB in total, checked like any upload) and sends them as attachments | see the engine's field list before using it |
| `listMyDevices`, `getPasskeyStatus` | The caller's devices and passkeys, where the site uses them | `devices` (each with `registered`, `trusted_until`), `td_registered`, `td_trust`, `td_trust_days`, `mode` (kept for older callers); `allow`, `my_passkeys` |
| `endDeviceTrust` | Ends trust on one of the caller's device entries (`id_device`, or none = the session's own device); the entry stays, nobody is signed out | `ended`, `id_device`, `this_device` |

### Reports: versions and drafting

A report is a stored JSON **spec**, never code: the server checks it and computes it with the
caller's own rights, so a report cannot show someone data they could not already read. Beyond
`getFormReports` / `saveFormReport` / `runFormReport`:

| Method | Takes | Answers |
|---|---|---|
| `getFormReportVersions` | `id`, `with_spec=1` | `versions` — every saved revision of that report. Each save keeps the one before it |
| `restoreFormReportVersion` ○ | `id`, `id_version` | `report`, the restored revision (itself saved as a new version, so a restore is undoable) |
| `deleteFormReport` ○ | `id` | Removes the report and its versions |
| `getReportAI` | — | `available`, `offsite`, `profile`, `profile_ok`, `profiles`. **`offsite` says whether the chosen AI profile sends data outside the server** — check it before drafting with real records |
| `setReportAI` ○ | admin: `profile` | Chooses the AI profile reports may draft with |
| `draftFormReport` ○ | `id_form`, `request` (plain words), `period_range` / `period_from` / `period_to`, `spec`, `dry_run=1`, `id_report` | Drafts or amends a spec from a description. Long runs come back as a **job**: `job`, `state`, `phase`, `done_units` / `total_units`, then `spec` and `summary`. `dry_run=1` shows what it would do without saving |

`draftFormReport` is rate-limited and only as private as the profile behind it — on a profile with
`offsite: true` the field names and sample values go to that provider. `dry_run` first.
