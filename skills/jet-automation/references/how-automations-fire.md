# jet-automation: How automations fire, and scheduling

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## How automations fire

Automations run when a record event occurs on a master form: `add`, `update`, or `delete`. Current-record actions (such as `setCurrentEventValues` and `deleteCurrentRecord`) apply to the triggering record, and cross-form actions (creating or updating records in another form, e.g. `newRecord` / `updateRecord`) dispatch as well. Single-record writes through the session API (`/jet-api-v3` `createRecord` / `updateRecord`), the form UI, and the static-key API (`/jet-api-v2`) all dispatch these actions on both `add` and `update`.

Outbound actions (`httpRequest` / `httpRequestPOST` to call an external URL, `sendEmail` to send mail) run on writes through the session API, the form UI and the static-key API alike. Confirm delivery at the receiver after a test write: the endpoint's request log for a URL call, the inbox for an email. On JET 6.1 trigger history records the attempt, not the receipt (a URL action logs `run => <url>` either way). On Gen7 a request answered with HTTP 400 or more, or not answered at all, is logged `failed => ...` with the reason; a `run =>` row there still only means the receiver answered below 400.

Things to watch for:
- On `update`, `{Field}` reads the record's stored value, including fields the write did not send. For `{Field_old}` see **Previous values** above: the two engines differ.
- Automations are configured per master form. Events tied to file or discussion rooms may not be raised by API-driven changes. Prefer wiring automations to the owning form's `add` / `update`, and confirm room behaviour before relying on it.
- **Subform rows run the subform's automations.** `createSubformRecord` runs the subform's `add` automations. Writing a subform row does not raise `update` on the owning record, so an automation that reacts to a new subform row belongs on the subform's `add`. Confirm with `getTriggerHistoryByForm(id_form=<subform>)` after a test write: the history row is what tells you the automation ran.
- Bulk writes (`createRecordsBatch`, `searchAndUpdateRecords`) run the form's automations once per row, like single-record writes. An import therefore runs every matching automation once per row, emails included: review the form's automations before a large import, and confirm with `getTriggerHistoryByForm`.

**Which steps run on which save path.** On session-API saves the engine runs the record steps, `sendEmail`, `sendNotification`, the request steps and (Gen7) `askAI`. The steps that act in the form UI page (`showPopup`, `addHTML`, `addJS`, `addCSS`, `runGlobalTrigger`), `runMySQL` and the SMS steps run only on saves made in the form UI or through the static-key API. The Gen7 dry run says so per step: `would_run: false` with the note `The V3 engine does not run this step type.` ("V3 engine" is the server's name for the engine behind session-API saves.)

**Does a step's write start other automations?** By default, no: on a session-API save, a record that a step creates, changes or deletes on another form does not start that form's automations.

- **Gen7** has a site setting for it, `automation_chain`, shown under System settings > Automations as "Automations start other automations". It is **off by default** because it changes what existing automations do. When it is on, the records written by `newRecord`, `updateRecord` on another form, `deleteRecord` and the copy and move steps start the automations of the form they land in. Guards: at most 3 levels below the save that started it (a record written at level 4 is still written, its automations do not run), and one record's automations never run twice in one save, so a loop A to B to A stops. A chained run reads its own record only, never the values posted with the original save. Verified on Gen7: off, a `newRecord` step wrote its record and nothing else ran; on, three levels ran and the fourth was written without running; an X to Y to X pair ran X's automation once.
- Read it with `getSystemSettings` (the entry with `property_name: "automation_chain"`, `property_value: "off"` or `"on"`). An admin switches it with `updateSystemSettings` and `settings={"automation_chain":"on"}`, which answers `{"status":"success","message":"Settings updated","updated":["automation_chain"],"kept":[]}`. It applies to the whole site: agree it with the site's admin before turning it on, and dry-run the automations it will connect.
- **JET 6.1:** no chaining on session-API saves. On a form UI save, a record created by a `newRecord` step does run the target form's `add` automations.

## Scheduling

`action_schedule` (default `now`) is meant for messaging actions (`sendEmail`, `sendNotification`, SMS). Record-manipulation actions always run immediately when conditions pass.

Accepted values: `now` (or empty), a date and time (`2026/11/09 14:30`), a delay (`+2 days`, `+3 hours`), a date field in braces (`{Due}`, also with a delay: `{Due} +1 day`), or a Unix time.

- **Gen7 checks the schedule on save**, per action. A value the engine cannot run is refused: `Invalid action_schedule 'banana time'. Use now, a date and time (2026/11/09 14:30), a field in braces ({Due date}) or a delay such as +2 days.` With several actions the message names the one at fault (`(action 2)`). An `askAI` action cannot be scheduled at all.
- **JET 6.1** does not check it: an unrecognized value stores without error and does not schedule as intended. Use only the forms above.
- **On a session-API save the engine defers only `sendNotification`.** Every other step, `sendEmail` included, runs when the record is saved whatever its schedule says. The Gen7 dry run states this per step (`schedule.note`: `The V3 engine runs this step when the record is saved; only Send notification waits for its schedule.`). Verified on Gen7; on JET 6.1 confirm with a test write before relying on a delayed email from a session-API save. Saves in the form UI honour the schedule of the messaging actions.
- **Gen7 from engine 1.86.0 changes that for four steps.** In an automation that starts when a record is added or updated, Create a record (`newRecord`), Update matching records (`updateRecord`), Delete matching records (`deleteRecord`) and Send an email (`sendEmail`) now **wait** for their `action_schedule` instead of running at the save. A schedule on a step that cannot wait is refused when the automation is saved. See **Automations On a schedule, and steps that wait** below; `getApiInfo` tells you the engine version.
