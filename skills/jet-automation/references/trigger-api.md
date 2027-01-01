# jet-automation: The trigger API

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Trigger / automation API (create · read · update · delete · history)

This section owns the trigger CRUD API surface. All methods use the Admin V3 endpoint (`POST {host}/api_v3/api.php`), the same endpoint as regular V3 with the same required params (`method`, `project`, `session_key`), and require a project admin session, the read methods (`getTriggers`, `exportTriggers`, `getTriggerHistoryByForm`) included: an app manager's session is refused too. See [`/jet-api-v3-admin → Conventions`](../../jet-api-v3-admin/SKILL.md#conventions) for the endpoint, auth, and read-side access boundary details.

### Trigger management (10 methods)

Triggers fire on form events (`add`, `update`, `delete`, combined `add/update`), specialized room/memo events, and at a set time (`schedule`). Single-record writes and bulk writes (`createRecordsBatch`, `searchAndUpdateRecords`) both run the form's automations, once per row.

**Pausing and resuming:** `enableTrigger` with `enabled=0` pauses a trigger (`getTrigger` then reads `is_active: "0"`) and with `enabled=1`, or no `enabled`, resumes it. It answers `Trigger disabled successfully` / `Trigger enabled successfully`. The pause holds on every save path. `history_status` controls only whether fires are logged to history, not whether the trigger runs.

#### `createTrigger`

Create automation rule.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createTrigger" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "trigger_name=Set status on add" \
  -F "event_type=add" \
  -F "action_type=setCurrentEventValues" \
  -F "action=Status='New';Created_Date={Time_Created_Server}" \
  -F "action_schedule=now" \
  -F "conditions='{Status}'==''" \
  -F "history_status=1"
```

**Response:**
```json
{ "status": "success", "message": "Automation created successfully", "id_trigger": 50 }
```
The answer also carries the position the automation was given: `"trigger_order": 1`.

**Critical params (don't typo):**

| Param | Required | Notes |
|-------|----------|-------|
| `id_form` | Yes | Form trigger applies to |
| `trigger_name` | Yes | Display name |
| `event_type` | Yes | When to fire. One of the values from `getEventTypes` (`add`, `update`, `delete`, `restore`, `add/update`, `onMemoChange`, `onDiscussionRoomChange`, `onResourceRoomChange`, `onAll`, `schedule`, `onSubformRowChange`). Validated on save: a value outside this set is rejected with an error, so a typo is caught immediately. `schedule` needs the `schedule` parameter ([schedule-and-waiting-steps.md](schedule-and-waiting-steps.md)). |
| `action_type` | No | What to do. One of the values from `getActionTypes` (camelCase, e.g. `setCurrentEventValues`, `newRecord`, `httpRequestPOST`). Validated on save: a value outside that set is rejected with an error listing the valid values, so a typo is caught immediately. |
| `action` | No | Action configuration (plain-text, format varies by action_type) |
| `conditions` | No | **Always use `conditions` (plural).** `createTrigger` rejects the singular form. A condition the engine could not run is refused too (see [conditions.md](conditions.md)). |
| `action_schedule` | No | `now`, a date and time, a delay or a `{date_field}`. Checked on save (see **Scheduling** in [how-automations-fire.md](how-automations-fire.md)). |
| `trigger_order` | No | The position to insert at, a whole number from 1. The automations at that place and after it move down one; a number past the end means last; anything else is refused with `trigger_order must be a whole number from 1.` Left out, the new trigger goes last. |
| `history_status` | No | `1` = log fires to trigger history (`getTriggerHistoryByForm` shows them); `0` = trigger fires but history not logged. **Set it to `1`.** The trigger fires either way; this controls only whether successful runs are recorded. |
| `stop_on_failure` | No | Engine extension 7.211.0 or later. When a step fails: `0` (the default) = go on with the next steps; `1` = stop this automation ([how-automations-fire.md](how-automations-fire.md)). Inside the `import_data` JSON of `importTriggers`, `true` and `false` without quotes are accepted too. Any other value is refused, the words `true` and `false` in `createTrigger` and `updateTrigger` included (seen on engine extension 7.235.0): `stop_on_failure must be 0 (when a step fails, go on with the next steps) or 1 (when a step fails, stop this automation)`. `updateTrigger` takes it alone or with other fields; `duplicateTrigger`, `copyTriggers`, `exportTriggers` and `importTriggers` carry it. An earlier engine answers `Unknown parameter 'stop_on_failure'`. |

**`action` format rules:**
- Plain text format, not JSON. Use the assignment syntax (`Field='value'`) shown in the example that follows: the trigger runtime parses this format, not JSON.
- Multi-action triggers separate actions with `<!--DELIMITER--><hr>`
- Variable references: `{FieldName}` for dynamic values, `'literal'` for literal strings
- Join with `+`, without quotes: `Result={A}+{B}`. For fixed text between values use one quoted template: `Result='{A} - {B}'`. Quoted parts joined with `+` (`'{A}'+'{B}'`) store the quote marks

**Correct example (plain text):**
```bash
-F "action_type=setCurrentEventValues"
-F "action=Result='{Status} {Score}'"
-F "action_schedule=now"
-F "conditions='{Status}'=='New'"
```

**Wrong (a JSON blob: the engine does not read it):**
```bash
-F "action={\"action_type\":\"setCurrentEventValues\",\"action_config\":{...}}"
```

**What a save refuses** (each with a plain reason in `message`):

| Problem | Example message |
|---|---|
| A condition that is not a complete, allowed expression | `The condition cannot start with a comparison sign such as == or >: put a field, text or number in front of it.` |
| A `deleteRecord` action with no match rule | `A deleteRecord action needs at least one match rule (Field=value) so it never deletes every record; use deleteAllRecords to empty a form.` |
| A schedule the engine cannot run | `Invalid action_schedule 'banana time'. Use now, a date and time (2026/11/09 14:30), a field in braces ({Due date}) or a delay such as +2 days.` |
| A `trigger_order` that is not a whole number from 1 | `trigger_order must be a whole number from 1.` |

`updateTrigger` applies the same checks to what it is given. A stored automation that would now be refused keeps running as it did (except the no-match `deleteRecord`, which deletes nothing) and has to be corrected before its next save.

**Recommended: create every trigger with `history_status=1`.** A trigger with logging off (`0`) fires normally but its successful runs are not recorded, leaving no way to confirm an automation ran, and no way to investigate one that misbehaved. With logging on, the fire test in **Verify** has something to check against, and when several triggers share an event the history rows in ascending `id` order show which action actually ran first. Setting it later with `updateTrigger` works, but only runs after that point are recorded, so set it at creation.

**Verify:** (1) `getTriggers(id_form)` includes the new trigger with correct `event_type`, `action_type`, `conditions`. (2) Dry-run it: `testTrigger(id_trigger, id_row)` shows the verdict and what each step would do, and touches nothing. (3) Fire test: `createRecord` matching the event criteria (and conditions if any), then `getTriggerHistoryByForm(id_form)` should show one execution entry.

#### `updateTrigger`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updateTrigger" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_trigger=50" \
  -F "history_status=1"
```

Use this to turn logging on for a trigger that was created without it, bearing in mind that only runs after the change are recorded.

#### `deleteTrigger`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=deleteTrigger" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_trigger=50"
```

For an id that does not exist the answer is `{"status":"error","message":"Automation not found","code":"not_found"}`.

#### `deleteTriggers` (batch)

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=deleteTriggers" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "ids=50,51,52"
```

**Note:** Param is `ids`; `trigger_ids` is not read (`ids is required`). The answer counts what really happened and names each id it did not find: `{"status":"success","message":"1 of 2 deleted","deleted_count":1,"not_found":1,"warnings":[{"field":"ids","what":"52 not found","code":"not_found","id":52}]}` for one real id and one that did not exist (`"Nothing was deleted"` when none was found, `"Automations deleted successfully"` when all were). Send whole numbers separated by commas, then read `deleted_count` and `warnings`.

#### `copyTriggers`: clone triggers onto other forms

**From engine extension 7.274.0 a copy keeps the on/off state of its original:** the copy of a paused trigger is paused. Before 7.274.0 every copy is switched on: pause it straight away (`enableTrigger` with `enabled=0`) if it must not run yet. The same holds for `duplicateTrigger` and `importTriggers`.

Copies existing triggers to one or more target forms. Useful when several forms share the same automation, or when you build a template form and roll its automations out.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=copyTriggers" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_triggers=50,51" \
  -F "target_form_ids=43,44"
```

**Response** (two triggers onto two forms, none of them paused):
```json
{ "status": "success", "message": "Automations copied successfully", "copied_count": 4, "inactive_count": 0 }
```

`inactive_count` (from engine extension 7.274.0) says how many of the copies were stored paused.

| Param | Required | Notes |
|-------|:--------:|-------|
| `id_triggers` | Yes | Comma-separated trigger ids to copy. Both names are plural: a single id is still `id_triggers` |
| `target_form_ids` | Yes | Comma-separated `id_form` values to copy them onto |

Each copy is a new trigger with its own `id_trigger` on the target form, carrying the same `trigger_name`, `event_type`, `conditions`, `action_type` and `action`.

> **The action is copied verbatim, so check the field names it references.** An action like
> `Status='Approved'` needs a `Status` field on the target form to do its work. After copying, read
> `getTriggers(id_form)` on each target and check the `action` against that form's
> `getFieldMappings`, and add any field the action expects.

**Verify:** `getTriggers(id_form)` on each target form lists the new trigger, and `copied_count` matches how many you expected (triggers × target forms).

#### `getTriggers`

List triggers for a form.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getTriggers" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42"
```

**Response:**
```json
{
  "status": "success",
  "triggers": [
    {
      "id_trigger": "50",
      "id_form": "42",
      "trigger_name": "Set status on add",
      "event_type": "add",
      "conditions": "'{Status}'==''",
      "action_type": "setCurrentEventValues",
      "action": "Status='New';Created_Date={Time_Created_Server}",
      "action_schedule": "now",
      "trigger_order": "1",
      "history_status": "1",
      "date_create": "2026-04-26 10:00:00"
    }
  ]
}
```
Rows also carry `is_active` (`"1"` running, `"0"` paused), `date_update` and, from engine extension 7.211.0, `stop_on_failure` (`"0"` or `"1"`); `getTrigger`, `getTriggersByActionType` and `getTriggersByEventType` answer it too.

#### `getTrigger`

Single trigger by ID.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getTrigger" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_trigger=50"
```

#### `getTriggersList`

Simplified trigger list.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getTriggersList" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42"
```

#### `setTriggersOrder`

Reorder triggers (controls execution order when multiple match same event).

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=setTriggersOrder" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "ids=51,50,52"
```

**Note:** Use `ids` to pass the ordered list (`trigger_ids` is read here too).

**Set the order by creating triggers in the order they should run.** `createTrigger` gives each new
trigger the next position, so a form built in the intended sequence already has the right execution
order and needs no ordering call at all. `createTrigger` also takes `trigger_order` to insert at a
position: a third automation created with `trigger_order=1` lists first, and the other two move down.

**When you do reorder, send the complete list.** `ids` should name **every** trigger on the form,
including the ones whose position is not changing: positions are taken from each id's place in the
list, so triggers left out of it keep the numbers the listed ones are being given. Send only ids that
`getTriggers(id_form=...)` returned for this form, then read the positions back and confirm each is
unique:

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=getTriggers" -F "project=myproject" -F "session_key=$SK" -F "id_form=42"
```

Read `trigger_order` of each trigger in the reply and check that no two are equal.

The same care applies to `updateTrigger`: it writes `trigger_order` exactly as given, so only move a
trigger to a position no other trigger on that form holds.

#### `duplicateTrigger`

Clone a trigger within same form. From engine extension 7.274.0 the clone keeps the on/off state of the original; before, it is always switched on.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=duplicateTrigger" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_trigger=50" \
  -F "new_name=Set status on add v2"
```

**Response** (from engine extension 7.274.0; here the original was paused):
```json
{ "status": "success", "message": "Automation duplicated successfully", "id_trigger": 61, "is_active": 0 }
```

`is_active` is the state of the clone: `1` running, `0` paused. Before 7.274.0 the answer has no `is_active`.
