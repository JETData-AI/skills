# jet-automation: Engine differences

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Engine differences

Everything the two engines do differently for automations, in one place. "Session API" is `/jet-api-v3`, "static-key API" is `/jet-api-v2`, "form UI" is JET's own record screens. JET 6.1 behaviour is as observed in October 2026; Gen7 behaviour was checked on a live Gen7 server on 9 Nov 2026 (engine extension **1.51.0**).

**Tell them apart first:** `getActionTypes` holds `askAI` on Gen7 and not on JET 6.1; `getApiInfo` / `getExtMethods` answer on Gen7 (look for the method you need) and answer `"Invalid or missing method parameter"` on JET 6.1. The version number (`6.1.5`) can be the same on both.

| Feature | JET 6.1 server | Gen7 server |
|---|---|---|
| `getActionTypes` | 23 built-in types, 5 groups | 24 types, 6 groups: adds group `AI` with `askAI` |
| Ask AI step | Not available. `action_type=askAI` is refused as unknown; the AI methods answer "Invalid or missing method parameter" | Action type `askAI`, payload `step=<id>`. Profiles and steps through `saveAIProfile`, `saveAIStep`, `testAIStep`. The older request form (`httpRequestPOST` to `queueAIStep`) is still accepted |
| AI jobs | n/a | Run in the background, swept every minute by the server; failed or waiting jobs retried, up to 3 tries; `getAIJobs`, `getAIRecordJobs`, `runAIJobs` |
| Previous values on update (`{Field_old}`) | Form UI saves: yes. Session-API writes: only what the write sends as `<Field>_old` | Read from the stored record on every save path; nothing to send |
| `ischanged()` | Form UI saves and static-key API writes. Not on session-API writes (condition counts as not met) | Every save path |
| `toTime()` and the other helpers | Same split as `ischanged()` | Every save path, and in `testTriggerCondition` |
| A step's write starting other automations | Not on session-API saves. Form UI: a `newRecord` step runs the target form's `add` automations | Site setting `automation_chain`, **off by default**. On: record steps start the written records' automations, at most 3 levels deep, and a cycle stops |
| `deleteAllRecords` | Session API: deletes nothing, history says `run =>`. Static-key API: deletes every record of the named form. Form UI: also deletes the record being saved | Session API: a background job with exact progress and Cancel (`getJob`, `cancelJob`). Every path keeps the triggering record |
| `deleteRecord` with no match rule (`formID=<form>` alone) | Accepted on save; deletes every record of that form | Refused on save; a stored one deletes nothing and run history says it was refused |
| A placeholder that gets no value (`{Nope}`, or a field not in the save) | Any `{...}` with 1 to 25 characters inside is removed, so a short JSON body such as `{"id":"4"}` is sent empty | In `httpRequest`, `httpRequestPOST`, `sendEmail`, `sendNotification` and `showPopup` (engine extension 1.104.3 or later, 25 Nov 2026) only text that can be a field name is removed. Braces holding a quote, colon, comma, bracket, brace or line break, or only spaces, stay, and so does any part that holds a record's value. Other action types: as on JET 6.1. Before 1.104.3: as on JET 6.1 |
| Paused automation (`enableTrigger enabled=0`) | Paused for session-API writes; form UI saves and static-key API writes still run it | Paused on every save path |
| A step that fails | Logged `run =>` like one that worked; `failed_executions` stays 0; `successful_executions` equals `condition_matched` | Logged `failed => <action> (<why>)`, even with history off; `failed_executions` counts them and `successful_executions` counts only steps that worked |
| `trigger_order` on `createTrigger` | Ignored: a new trigger goes last | Honoured: inserts at that position, later ones move down; the answer carries `trigger_order` |
| `action_schedule` | Stored unchecked | Checked on create and update, per action; an unrunnable value is refused |
| Condition on save | Stored as given; one the engine cannot run is skipped on every run | Checked on create, update, import, validate and test: must be one complete expression made of allowed parts |
| `testTriggerCondition` | Quotes sample values itself; helper functions fail | Treats values as a running automation does; helpers work |
| Managed keys in run history | `[[JETKEY:NAME]]` where the server has the key store | The same, for every history row, failed rows included, and in the dry run |
| `deleteTrigger` of a missing id | Answers success | `{"status":"error","message":"Automation not found","code":"not_found"}` |
| `deleteTriggers` | `deleted_count` is not a count of rows removed | True `deleted_count`, plus `not_found`; the message says `"Nothing was deleted"` or `"2 of 3 deleted"`, and `warnings` names each id not found (`code: not_found`). Since engine extension 1.104.1 an item that is not a whole number (`12abc`) deletes nothing and is named there too; before, it was read as 12. `copyTriggers` and `setTriggersOrder` refuse a list with such an item and change nothing: `"ids must contain only positive integer ids"` (the parameter you sent) |
| Other automation methods with an id that does not exist | Success, or an empty list | `"Automation not found"` (`getTrigger`, `enableTrigger`, `duplicateTrigger`, `clearTriggerHistory`, `getTriggerActions` with `id_trigger`) or `"Form not found"` (the `getTriggers` family, `getTriggerHistoryByForm`), each with `"code":"not_found"`. `setTriggersOrder` with an id that is not an automation renumbers nothing and answers `"Automation not found: <ids>"` with the ids in `not_found`. The history reads answer not found only when there is neither an automation nor any history under the id (history outlives a deleted automation) |
| `createTrigger`, `importTriggers`, `updateTrigger`, `updateTriggerAction`, `copyTriggers` with an id that does not exist (engine extension 1.102.1 or later, 25 Nov 2026) | Success; an automation may be stored on no form | `"Form not found"`, `"Automation not found"` or `"Custom action not found"` with `"code":"not_found"`, nothing stored; a form in the Trash counts as not found for the first two. Saving again with the values it already has stays a success. `copyTriggers` answers success, says `"Nothing was copied"` or `"1 of 4 copied"`, and names each automation or form not found (a form in the Trash included) under `warnings` |
| Words in automation messages | "Trigger ..." ("Trigger not found", "Trigger created successfully") | "Automation ..." ("Automation not found", "Automation created successfully"); a trigger action is a "Custom action". Check `status` and `code`, not the words |
| Deleting a form | `deleteForm` leaves its trigger rows behind | The form goes to the Trash with its automations; purging removes them and their waiting scheduled runs |
| Automations of a missing form | No way to list them | `getOrphanTriggers`, exact total; `deleteTrigger` removes one |
| Dry run of a whole automation | Not available | `testTrigger`: writes, sends and queues nothing; exact match counts, resolved email, URL and host, keys as `[[JETKEY:NAME]]`; admin only |
| Mail server per email step | The project's SMTP settings | Also a fifth `sendEmail` slot `server=<id>` (Admin > Email servers, `getMailServers`) |

**Writing one script for both.** Detect once, then branch only where the table says so:

- Build the automation the same way on both. Add `trigger_order` and expect the stricter save only on Gen7.
- Never rely on `ischanged()` or `toTime()` for automations that session-API writes must trigger on JET 6.1.
- Never ship a `deleteRecord` action without a match rule, and avoid `deleteAllRecords` on JET 6.1.
- After creating: on Gen7 call `testTrigger`; on JET 6.1 fire a scratch record and read the result back.
- Read failures from `failed =>` rows and `failed_executions` on Gen7; on JET 6.1 assert on the side effect.
