# jet-automation: Testing: `testTrigger` and `getOrphanTriggers` (Gen7)

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Test a whole automation without running it: `testTrigger` (Gen7)

`testTrigger` works out what an automation would do for one record and **does none of it**. It writes nothing, sends nothing and queues nothing: no record change, no email, no request, no AI job, no delete job, no history row. Admin only. Use it before the first real run of anything that deletes, emails or calls out, and to explain why an automation did or did not run for a given record.

Give it the automation, stored or not, and a record, real or not:

| Param | Notes |
|---|---|
| `id_trigger` | Test a stored automation. Or: |
| `id_form` + `definition` | Test one that is not saved. `definition` is JSON: `trigger_name`, `event_type`, `conditions`, and either `actions` (a list of `{action_type, action, action_schedule}`) or the three delimiter-joined strings `action_type`, `action`, `action_schedule` exactly as `createTrigger` takes them |
| `id_row` | The record to test on. Its stored values are read |
| `test_data` | JSON object of field values. With `id_row` they win over the stored values, as posted values do in a real save; without `id_row` they are the whole record |
| `old_data` | JSON object of previous values, for `ischanged()` and `{Field_old}` on an `update` automation. Without it they see no previous values, and the answer's `note` says so |

`id_row`, `test_data` or both are required.

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=testTrigger" -F "project=myproject" -F "session_key=$SK" \
  -F "id_trigger=51" -F "id_row=1"
```

The automation tested here sits on form 42 "Tickets" with the condition `'{Status}'=='new' AND (float)'{Qty}'>5` and six steps: set a field, update the open records of form 43, delete its closed ones, send an email, POST to a webhook with a managed key, and Ask AI. Record 1 holds `Status=new`, `Qty=7`. The answer, as a Gen7 server gave it (ids and names changed, three steps left out for length):

```json
{
  "status": "success",
  "dry_run": true,
  "automation": { "id_trigger": 51, "trigger_name": "Ticket checks", "id_form": 42, "form_name": "Tickets", "event_type": "update", "is_active": 1 },
  "record": { "id_row": 1, "found": true, "test_data_fields": 0 },
  "condition": {
    "template": "'{Status}'=='new' AND (float)'{Qty}'>5",
    "met": true,
    "evaluated": "'new'=='new' AND (float)'7'>5"
  },
  "steps": [
    { "index": 2, "action_type": "updateRecord",
      "schedule": { "text": "now", "run_at": 0, "deferred": false, "note": "Runs when the record is saved." },
      "would_run": true,
      "would_do": { "target_form": 43, "target_form_name": "Ticket log",
        "match": [ { "field": "Status", "value": "open" } ],
        "fields": [ { "field": "Status", "value": "checked" } ],
        "match_count": 2, "first_ids": [1, 2] } },
    { "index": 4, "action_type": "sendEmail",
      "schedule": { "text": "now", "run_at": 0, "deferred": false, "note": "Runs when the record is saved." },
      "would_run": true,
      "would_do": { "to": ["ops@example.com"], "skipped_recipients": [], "subject": "Ticket update",
        "sender_name": "JET Automations", "body": "Ticket 1 is new", "mail_server": 0, "emails": 1 } },
    { "index": 5, "action_type": "httpRequestPOST",
      "schedule": { "text": "now", "run_at": 0, "deferred": false, "note": "Runs when the record is saved." },
      "would_run": true,
      "would_do": { "method": "POST", "url": "https://hooks.example.com/tickets", "host": "hooks.example.com",
        "content_type": "application/x-www-form-urlencoded",
        "body": "rec=1&token=[[JETKEY:NOTIFY_TOKEN]]", "uses_managed_key": true } }
  ],
  "stops_later_automations": false,
  "note": "No old_data given: ischanged() and {Field_old} see no previous values.",
  "written": 0, "sent": 0, "queued": 0
}
```

After this call, and three more like it, form 43 still held its three records unchanged and the automation had no history row.

**Reading the answer:**

| Field | Meaning |
|---|---|
| `condition.met` | The verdict. `evaluated` is the condition with the record's values put in, the same text run history shows. When the condition could not be evaluated, `reason` says why and the verdict is not met, as in the engine |
| `steps[].would_run` | `true` when the condition is met and the engine would run this step. `false` comes with a `note` (`The condition is not met, so this step would not run.` / `The V3 engine does not run this step type.`) or a `would_do.problem` |
| `steps[].schedule` | The schedule text, `run_at` (Unix time, `0` = at the save), and whether the step waits (`deferred`): on a session-API save only `sendNotification` does |
| `steps[].would_do` | What the step would do, per type, below. Worked out even when the condition is not met, so one call shows both the verdict and the effect |
| `stops_later_automations` | `true` when the automation holds a stop step, which keeps the automations after it from running for that save |
| `written`, `sent`, `queued` | Always `0`: the proof nothing happened |

**`would_do` per step type:**

| Step | Reported |
|---|---|
| `setCurrentEventValues` | `values`: each field and the value it would get, formulas worked out (`Note` → `seen new`) |
| `updateRecord`, `deleteRecord` | `target_form` and its name, the `match` rules with values put in, the `fields` to set, and **`match_count`: the true number of records the step would touch, counted, never estimated**, with `first_ids` (the first 10) |
| `deleteAllRecords`, `copyAllRecords`, `moveAllRecords` | `match_count` for the whole form; `keeps_record` for the record a delete would leave |
| `newRecord` | `target_form`, the `fields` with values, `would_create: 1` |
| `copyRecord`, `moveRecord`, `deleteCurrentRecord` | The record and the target; `removes_this_record` for a move |
| `sendEmail` | `to` (valid addresses), `skipped_recipients` (invalid ones), `subject`, `sender_name`, `body`, `mail_server`, `emails` |
| `sendNotification` | `receivers`, `receivers_count`, `content` |
| `httpRequest`, `httpRequestPOST` | `method`, `url`, `host`, for a POST the `content_type` and `body`, and `uses_managed_key`. **A managed key is never resolved here**: it shows as `[[JETKEY:NAME]]` |
| `askAI` | `step`, `id_profile`, `fill_fields`, `empty_only`. The model is not called: `testAIStep` shows the answer it would give |

Problems are named instead of run: a `deleteRecord` step with no match rule answers `would_run: false` and `"problem": "Refused: a deleteRecord step needs at least one match rule (Field=value)."`; a target form or AI step that does not exist is said so.

**An unsaved automation, with previous values** (does `ischanged` catch a change from `draft` to the stored `new`?):

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=testTrigger" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" -F "id_row=1" \
  -F 'old_data={"Status":"draft"}' \
  -F "definition={\"trigger_name\":\"draft\",\"event_type\":\"update\",\"conditions\":\"ischanged('{Status}','{Status_old}')\",\"actions\":[{\"action_type\":\"setCurrentEventValues\",\"action\":\"Note='{Status_old} to {Status}'\"}]}"
```
The answer has the same shape, with `"automation": { "id_trigger": 0, ... }` for the unsaved definition, and it says yes:
```json
"condition": { "template": "ischanged('{Status}','{Status_old}')", "met": true, "evaluated": "ischanged('new','draft')" },
"steps": [ { "index": 1, "action_type": "setCurrentEventValues", "would_run": true,
             "would_do": { "record": 1, "values": [ { "field": "Note", "value": "draft to new" } ] } } ]
```

**Refusals:** `Automation not found` (unknown `id_trigger`), `Give id_row, test_data, or both`, `Give id_trigger, or id_form with a definition` (an `id_form` with no `definition`), `Record 9 not found in form 42`, `Admin privileges required`, `Session key is required`.

**Limits worth knowing.** A count that takes longer than 15 seconds is stopped and reported as `count_error` ("not counted") rather than guessed. Long texts are cut at 4,000 characters. The dry run reads the record as stored: it does not apply the values a real save would post unless you pass them as `test_data`. It reports what the engine behind session-API saves would do, which is where the Gen7 screens, custom UIs and integrations save.

**On JET 6.1** there is no dry run. Test on a scratch form with scratch records, with `history_status=1`, and read the records back.

## Automations whose form is gone: `getOrphanTriggers` (Gen7)

An automation whose form no longer exists never runs, and no per-form listing shows it. `getOrphanTriggers` (admin, no parameters) lists them all, with an exact total:

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=getOrphanTriggers" -F "project=myproject" -F "session_key=$SK"
```
```json
{ "status": "success", "total": 1, "listed": 1,
  "orphans": [ { "id_trigger": 893, "trigger_name": "Notify on close", "id_form": 900082075,
                 "event_type": "add", "action_types": ["sendEmail"] } ],
  "note": "Each of these belongs to a form that no longer exists and never runs. deleteTrigger with its id_trigger removes it." }
```

`total` is the true count; `orphans` holds up to 1,000 of them (`listed`). A clean site answers `"total": 0, "orphans": [], "listed": 0`. Remove one with `deleteTrigger(id_trigger)`, after which `total` drops by one. Show the list to the site's admin before deleting: an orphan is the only record of what that automation did.

Where they come from: on JET 6.1, `deleteForm` leaves the form's trigger rows behind (see the teardown order in [`/jet-api-v3-admin`](../../jet-api-v3-admin/SKILL.md)). On Gen7 a deleted form goes to the Trash with its automations, restoring it brings them back, and purging it removes them together with their waiting scheduled runs, so new orphans do not arise there; the listing finds the ones a site already carries.
