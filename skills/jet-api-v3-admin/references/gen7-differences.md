# jet-api-v3-admin: What the server checks on an admin call

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## What the server checks

Look a method up in `getApiInfo.ext_methods` before calling it. The extension gains methods from one
build to the next, so read `ext_version` rather than assuming this skill lists everything the server
in front of you has. Confirm a method you have not used before on your own server before relying on it.

The record-level methods (filtered reads, the record Trash, jobs, the file gate) are in
[`/jet-api-v3`](../../jet-api-v3/SKILL.md). Automations and the dry run are in
[`/jet-automation`](../../jet-automation/SKILL.md).

### Admin calls, one topic at a time

| Topic | What the server does |
|---|---|
| A field, custom action, form or person that does not exist | `"Field not found"`, `"Custom action not found"`, `"Form not found"`, `"User not found"`, each with `"code":"not_found"` (a form that is Archived or in the Trash counts as there; a person with nothing to remove still answers `removed: 0`). This covers `deleteFieldMapping`, `deleteTriggerAction`, `getFieldMappings` and `getFormFields`. A required id not sent: `"<name> is required"`; a value that is not a whole number above 0: `"<name> must be a positive integer"` |
| Saving on a form that does not exist (engine extension 1.102.1 or later) | `updateForm` and `createFieldMapping` answer `"Form not found"` with `"code":"not_found"`, nothing stored. `createFieldMapping` answers the same for a form in the Trash (an Archived form is there). |
| `deleteForm` | Moves the form to the **Trash** with its records, fields, automations and subforms: `{"message": "Form moved to the Trash", "in_trash": true}`. `restoreFromTrash` brings all of it back; only a purge removes it, automations included |
| A form name already in use | Refused within the same app (group), and for two subforms of one form: `The app Sales already has a form named Orders (form 12). Choose a different name.` |
| `access_level` | Only `public`, `owner_access`, `owner_access_group`, `owner_access_managers`: `Invalid access_level 'bogus'. Allowed values: public, owner_access, owner_access_group, owner_access_managers` |
| `field_name` with a space or a dot | Refused: `The field name 'My Field' cannot be used. Start with a letter, then use only letters, digits and underscores.` |
| `field_type` outside the list | Refused: `Unknown field type: totally_made_up_type. Use one of the JET field types, for example ...` (compared exactly, so `Text` is refused too) |
| A second field with the same name | Refused, whatever the case: `The form already has a field named Status.` |
| Field rules (`is_required`, `is_unique`, `max_length`, `min_length`) | Checked on every session-API save (`Too short for field 'Code': 3 characters, the fewest is 5`). To stop a change through the API, use Locked; `is_readonly` shapes the screen |
| User accounts | `createUser`, `getUser`, `getUsers`, `updateUser`, `setUserActive`, `adminSetPassword`: see [gen7-users.md](gen7-users.md) and [People methods](gen7-users.md#people-methods) for parameter names |
| Deleting a permission group | `deletePermissionGroup` ([permission-groups.md](permission-groups.md)) |
| `exportSite` / `importSite` | Closed: the answer begins `Project export and import are closed on this server.` Archiving and restoring a whole project is a job for the server's own administrator: ask them |
| A form's V2 key | A form has no V2 key until one is generated for it. `getFormApiKey` answers `"apikey": ""`, `"has_custom_key": false`, `"This form has no API key yet"` until `regenerateFormApiKey` makes one |
| Who may administer | Project admins, plus **app managers** of one app each ([gen7-users.md](gen7-users.md)) |

Removing a form needs no teardown of its triggers and field mappings first: the Trash carries them
with the form, and a purge removes them with it.
