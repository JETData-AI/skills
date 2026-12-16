# jet-automation: How automations fire, and scheduling

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## How automations fire

Automations run when a record event occurs on a form or subform: `add`, `update`, or `delete`. Current-record actions (such as `setCurrentEventValues` and `deleteCurrentRecord`) apply to the triggering record, and cross-form actions (creating or updating records in another form, e.g. `newRecord` / `updateRecord`) dispatch as well. Single-record writes through the session API (`/jet-api-v3` `createRecord` / `updateRecord`), the form UI, and the static-key API (`/jet-api-v2`) all dispatch these actions on both `add` and `update`. An automation can also start at a set time, with no record (`event_type=schedule`, [schedule-and-waiting-steps.md](schedule-and-waiting-steps.md)).

Outbound actions (`httpRequest` / `httpRequestPOST` to call an external URL, `sendEmail` to send mail) run on writes through the session API, the form UI and the static-key API alike. Confirm delivery at the receiver after a test write: the endpoint's request log for a URL call, the inbox for an email. A request answered with HTTP 400 or more, or not answered at all, is logged `failed => ...` with the reason; a `run =>` row only means the receiver answered below 400.

Things to watch for:
- On `update`, `{Field}` reads the record's stored value, including fields the write did not send, and `{Field_old}` the value stored before the write (**Previous values** in [SKILL.md](../SKILL.md)).
- Automations are configured per form. At engine extension 1.181.0 a message posted with `createDiscussionMessage` starts the record's `onDiscussionRoomChange` automations and then its `onAll` ones, and a file added with `uploadResourceFile` starts its `onResourceRoomChange` ones: once for each message or file, with the rights of the person who posted. Editing or deleting a message, changing or deleting a file, and a file added to a document room start nothing. Confirm with `getTriggerHistoryByForm` after a test write.
- **A subform row can start automations in two places.** Writing a row never raises `update` on the owning record. Choose by what the automation changes:
  - **The main record** (a total, a count, a status): `onSubformRowChange` on the **main form** (engine extension 1.185.0 or later). It runs once per save when a row is added, changed, deleted or put back. Example with subform 43: `event_type=onSubformRowChange`, `action=Grand_Total={total:43:Amount}`.
  - **The row itself**: the subform's own `add`, `update` or `delete`. `createSubformRecord` runs the subform's `add`, and `{parent_id_record}` there holds the id of the owning record.
  - Confirm with `getTriggerHistoryByForm` on the form that holds the automation after a test write.
- Bulk writes (`createRecordsBatch`, `searchAndUpdateRecords`) run the form's automations once per row, like single-record writes. An import therefore runs every matching automation once per row, emails included: review the form's automations before a large import, and confirm with `getTriggerHistoryByForm`.

**Which steps run on which save path.** On session-API saves the engine runs the record steps, `sendEmail`, `sendNotification` and the request steps. A `runMySQL` step does not run there. The dry run (`testTrigger`) says so per step: `would_run: false` with the note `The V3 engine does not run this step type.` ("V3 engine" is the server's name for the engine behind session-API saves.)

**Does a step's write start other automations?** By default, no: on a session-API save, a record that a step creates, changes or deletes on another form does not start that form's automations.

- A site setting changes that: `automation_chain`, shown under System settings > Automations as "Automations start other automations". It is **off by default** because it changes what existing automations do. When it is on, the records written by `newRecord`, `updateRecord` on another form, `deleteRecord` and the copy and move steps start the automations of the form they land in. Guards: at most 3 levels below the save that started it (a record written at level 4 is still written, its automations do not run), and one record's automations never run twice in one save, so a loop A to B to A stops. A chained run reads its own record only, never the values posted with the original save.
- Read it with `getSystemSettings` (the entry with `property_name: "automation_chain"`, `property_value: "off"` or `"on"`). An admin switches it with `updateSystemSettings` and `settings={"automation_chain":"on"}`, which answers `{"status":"success","message":"Settings updated","updated":["automation_chain"],"kept":[]}`. It applies to the whole site: agree it with the site's admin before turning it on, and dry-run the automations it will connect.

## Scheduling

`action_schedule` (default `now`) is meant for messaging actions (`sendEmail`, `sendNotification`), and from engine extension 1.86.0 also for four record steps (below). Other record-manipulation actions always run immediately when conditions pass.

Accepted values: `now` (or empty), a date and time (`2026/11/09 14:30`), a delay (`+2 days`, `+3 hours`), a date field in braces (`{Due}`, also with a delay: `{Due} +1 day`), or a Unix time.

- **The schedule is checked on save**, per action. A value the engine cannot run is refused: `Invalid action_schedule 'banana time'. Use now, a date and time (2026/11/09 14:30), a field in braces ({Due date}) or a delay such as +2 days.` With several actions the message names the one at fault (`(action 2)`).
- **Before engine extension 1.86.0, a session-API save defers only `sendNotification`.** Every other step, `sendEmail` included, runs when the record is saved whatever its schedule says. The dry run states this per step (`schedule.note`: `The V3 engine runs this step when the record is saved; only Send notification waits for its schedule.`). Saves in the form UI honour the schedule of the messaging actions.
- **From engine extension 1.86.0, four steps wait.** In an automation that starts when a record is added or updated, Create a record (`newRecord`), Update matching records (`updateRecord`), Delete matching records (`deleteRecord`) and Send an email (`sendEmail`) **wait** for their `action_schedule` instead of running at the save. A schedule on a step that cannot wait is refused when the automation is saved. See [schedule-and-waiting-steps.md](schedule-and-waiting-steps.md); `getApiInfo` tells you the engine version.
