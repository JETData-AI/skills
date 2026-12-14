# jet-api-v3-admin: On a Gen7 server: what behaves differently

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## On a Gen7 server

A JET server runs one of two engines, JET 6.1 or Gen7 (`/jet-start` → Version check: `getApiInfo`
answers on Gen7 and not on JET 6.1). A Gen7 server accepts everything above, adds a set of admin
methods on the same endpoint, and is stricter about what a save may store. This section was checked
on a Gen7 server on 9 Nov 2026 (engine extension **1.53.1**); what was not exercised is marked ○. Look a
method up in `getApiInfo.ext_methods` before calling it: on JET 6.1 these methods answer
`"Invalid or missing method parameter"`. The extension gains methods from one build to the next, so
read `ext_version` rather than assuming this skill lists everything the server in front of you has.

The record-level additions (filtered reads, the record Trash, jobs, the file gate) are in
[`/jet-api-v3`](../../jet-api-v3/SKILL.md) → On a Gen7 server. Automations, the Ask AI step and the dry run are in
[`/jet-automation`](../../jet-automation/SKILL.md).

### What behaves differently

| Topic | JET 6.1 server | Gen7 server |
|---|---|---|
| A field, custom action, share link, form or person that does not exist | `deleteFieldMapping`, `deleteTriggerAction`, `removeShareShortAddress`, `adminRemoveUserDevices`, `adminRemoveUserPasskeys` answer success; `getFieldMappings`, `getFormFields`, `getPublicAccessLinks`, `getShareShortAddresses` answer an empty list | `"Field not found"`, `"Custom action not found"`, `"Share link not found"`, `"Form not found"`, `"User not found"`, each with `"code":"not_found"` (a form that is Archived or in the Trash counts as there; a person with nothing to remove still answers `removed: 0`). `deletePublicAccessLink`, `deleteDashboardItem` and `deleteNotification` keep success, say `"Nothing was deleted"` or `"2 of 3 deleted"` and name each id not found under `warnings` (`code: not_found`); since engine extension 1.104.1 an item of `ids` that is not a whole number (`12abc`, a JSON list) deletes nothing and is named there too, in these three, `deleteReport` and `cancelScheduledJob`. A required id not sent: `"<name> is required"`; a value that is not a whole number above 0: `"<name> must be a positive integer"` |
| Saving on a form that does not exist (engine extension 1.102.1 or later, 25 Nov 2026) | `updateForm` and `createFieldMapping` answer success, and the field belongs to no form | `"Form not found"` with `"code":"not_found"`, nothing stored. `createFieldMapping` answers the same for a form in the Trash (an Archived form is there). `createDashboardItem` too, for `form_id` above 0 and for `params.id_form`. `deleteReport` says `"Nothing was deleted"` or `"1 of 2 deleted"`, and `purgeRecords` `"Nothing was removed"` or `"1 of 2 removed"`; both name each id not found under `warnings` |
| `deleteForm` | Final: the records are gone and the form cannot be restored. Its trigger rows and field mappings stay behind | Moves the form to the **Trash** with its records, fields, automations and subforms: `{"message": "Form moved to the Trash", "in_trash": true}`. `restoreFromTrash` brings all of it back; only a purge removes it, automations included |
| A form name already in use | Accepted: two forms with one name | Refused within the same app (group), and for two subforms of one form: `The app Sales already has a form named Orders (form 12). Choose a different name.` |
| `access_level` | Stored as sent, so a typo silently means public | Only `public`, `owner_access`, `owner_access_group`: `Invalid access_level 'totally_bogus_level'. Allowed values: public, owner_access, owner_access_group` |
| `field_name` with a space or a dot | Accepted, and no value can ever be stored into it | Refused: `The field name 'My Field' cannot be used. Start with a letter, then use only letters, digits and underscores.` |
| `field_type` outside the list | Stored verbatim; the field behaves as untyped | Refused: `Unknown field type: totally_made_up_type. Use one of the JET field types, for example ...` (compared exactly, so `Text` is refused too) |
| A second field with the same name | Accepted | Refused, whatever the case: `The form already has a field named Status.` |
| Field rules (`is_required`, `is_unique`, `max_length`, `min_length`) | Configuration only: API writes ignore them | Checked on every session-API save (`Too short for field 'Code': 2 characters, the fewest is 3`). No duplicates tells upper and lower case apart: `R4` and `r4` are both accepted and a second `R4` answers `Another record already has this value for field 'Code'`, so bring the value to one case first where case should not matter. Read-only is still not enforced by the server |
| Creating user accounts | Depends on the build: none on the 82-method build (the JET UI), `importUsers` on newer builds, and `createUser`, `getUser`, `getUsers`, `updateUser`, `setUserActive`, `adminSetPassword` on a build that lists them in `available_methods` | `createUser`, `updateUser`, `setUserActive`, `adminSetPassword`, always. Where both engines have a method, some parameters and answers differ: see [People methods: JET 6.1 next to Gen7](gen7-users.md#people-methods-jet-61-next-to-gen7) |
| Deleting a permission group | No method on the 82-method build; `deletePermissionGroup` on a build that lists it | `deletePermissionGroup` |
| `exportSite` / `importSite` | Present on the 2026-10-27 build, with the cautions above | Closed: the answer begins `Site export and import are closed on this server.` Archiving and restoring a whole site is a job for the server's own administrator: ask them |
| A form's V2 key | Shown in the form's settings | A form has no V2 key until one is generated for it. `getFormApiKey` answers `"apikey": ""`, `"has_custom_key": false`, `"This form has no API key yet"` until `regenerateFormApiKey` makes one |
| Who may administer | Site admins | Project admins, plus **app managers** of one app each |

The teardown order for a form on JET 6.1 (triggers, then field mappings, then the form) is not needed
on Gen7: the Trash carries them with the form, and a purge removes them with it.
