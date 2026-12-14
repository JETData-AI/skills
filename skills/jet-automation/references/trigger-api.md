# jet-automation: The trigger API

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Trigger / automation API (create · read · update · delete · history)

This section owns the trigger CRUD API surface. All methods use the Admin V3 endpoint (`POST {host}/api_v3/api.php`), the same endpoint as regular V3 with the same required params (`method`, `project`, `session_key`), and require an admin session for the write-side methods. See [`/jet-api-v3-admin → Conventions`](../../jet-api-v3-admin/SKILL.md#conventions) for the endpoint, auth, and read-side access boundary details.

### Trigger management (10 methods)

Triggers fire on form events (`add`, `update`, `delete`, combined `add/update`) and specialized room/memo events. Use single-record write methods (`createRecord`, `updateRecord`, `deleteRecord`) for trigger-firing operations.

**Pausing and resuming:** `enableTrigger` with `enabled=0` pauses a trigger (`getTrigger` then reads `is_active: "0"`) and with `enabled=1`, or no `enabled`, resumes it. It answers `Trigger disabled successfully` / `Trigger enabled successfully`. On Gen7 the pause holds on every save path. On JET 6.1 it holds for session-API writes only, see **Gotchas** ([SKILL.md](../SKILL.md)). `history_status` controls only whether fires are logged to history, not whether the trigger runs.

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
{ "status": "success", "message": "Trigger created successfully", "id_trigger": 50 }
```
A Gen7 server adds the position the automation was given: `"trigger_order": 1`.

**Critical params (don't typo):**

| Param | Required | Notes |
|-------|----------|-------|
| `id_form` | Yes | Form trigger applies to |
| `trigger_name` | Yes | Display name |
| `event_type` | Yes | When to fire. One of the 8 values from `getEventTypes` (`add`, `update`, `delete`, `add/update`, `onMemoChange`, `onDiscussionRoomChange`, `onResourceRoomChange`, `onAll`). Validated on save: a value outside this set is rejected with an error, so a typo is caught immediately. |
| `action_type` | No | What to do. One of the values from `getActionTypes` (camelCase, e.g. `setCurrentEventValues`, `newRecord`, `httpRequestPOST`). Validated on save: a value outside that set is rejected with an error listing the valid values, so a typo is caught immediately. |
| `action` | No | Action configuration (plain-text, format varies by action_type) |
| `conditions` | No | **Always use `conditions` (plural).** `createTrigger` rejects the singular form. Gen7 also refuses a condition the engine could not run (see **Conditions**). |
| `action_schedule` | No | `now`, a date and time, a delay or a `{date_field}`. Checked on save on Gen7; not checked on JET 6.1 (see **Scheduling** ([how-automations-fire.md](how-automations-fire.md))). |
| `trigger_order` | No | Gen7: the position to insert at, a whole number from 1. The automations at that place and after it move down one; a number past the end means last; anything else is refused with `trigger_order must be a whole number from 1.` JET 6.1: ignored, the new trigger always goes last. |
| `history_status` | No | `1` = log fires to trigger history (`getTriggerHistoryByForm` shows them); `0` = trigger fires but history not logged. **Defaults to 0 on createTrigger: set it to `1`.** The trigger fires either way; this controls only whether the fire is recorded, and a trigger created without it can be neither verified nor investigated afterwards. |

**`action` format rules:**
- Plain text format, NOT JSON. Use the assignment syntax (`Field='value'`) shown below: the trigger runtime parses this format, not JSON.
- Multi-action triggers separate actions with `<!--DELIMITER--><hr>`
- Variable references: `{FieldName}` for dynamic values, `'literal'` for literal strings
- Concat with `+`: `Result={A}+{B}`

**Correct example (plain text):**
```bash
-F "action_type=setCurrentEventValues"
-F "action=Result='{Status}' '{Score}'"
-F "action_schedule=now"
-F "conditions='{Status}'=='New'"
```

**Wrong (JSON blob, breaks V2 addRecord):**
```bash
-F "action={\"action_type\":\"setCurrentEventValues\",\"action_config\":{...}}"
```

**What a Gen7 save refuses** (each with a plain reason in `message`; a JET 6.1 save stores all of these):

| Problem | Example message |
|---|---|
| A condition that is not a complete, allowed expression | `The condition cannot start with a comparison sign such as == or >: put a field, text or number in front of it.` |
| A `deleteRecord` action with no match rule | `A deleteRecord action needs at least one match rule (Field=value) so it never deletes every record; use deleteAllRecords to empty a form.` |
| A schedule the engine cannot run | `Invalid action_schedule 'banana time'. Use now, a date and time (2026/11/09 14:30), a field in braces ({Due date}) or a delay such as +2 days.` |
| A `trigger_order` that is not a whole number from 1 | `trigger_order must be a whole number from 1.` |
| An `askAI` action that names no step, a missing step, another form's step, or carries a schedule | see **The Ask AI step** |

`updateTrigger` applies the same checks to what it is given. A stored automation that would now be refused keeps running as it did (except the no-match `deleteRecord`, which deletes nothing) and has to be corrected before its next save.

**Recommended: create every trigger with `history_status=1`.** It defaults to `0`, and a trigger with logging off fires normally but records nothing, leaving no way to confirm an automation ran, and no way to investigate one that misbehaved. With logging on, the fire test below has something to check against, and when several triggers share an event the history rows in ascending `id` order show which action actually ran first. Setting it later with `updateTrigger` works, but only runs after that point are recorded, so set it at creation.

**Verify:** (1) `getTriggers(id_form)` includes the new trigger with correct `event_type`, `action_type`, `conditions`. (2) On Gen7, dry-run it: `testTrigger(id_trigger, id_row)` shows the verdict and what each step would do, and touches nothing. (3) Fire test: `createRecord` matching the event criteria (and conditions if any), then `getTriggerHistoryByForm(id_form)` should show one execution entry.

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

For an id that does not exist, a Gen7 server answers `{"status":"error","message":"Automation not found","code":"not_found"}`. A JET 6.1 server answers success either way, so there confirm with `getTriggers`.

#### `deleteTriggers` (batch)

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=deleteTriggers" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "ids=50,51,52"
```

**Note:** Param is `ids` (also accepts `trigger_ids`). On Gen7 the answer counts what really happened and names each id it did not find: `{"status":"success","message":"1 of 2 deleted","deleted_count":1,"not_found":1,"warnings":[{"field":"ids","what":"52 not found","code":"not_found","id":52}]}` for one real id and one that did not exist (`"Nothing was deleted"` when none was found, `"Automations deleted successfully"` when all were). On JET 6.1 `deleted_count` is not a count of rows removed: read the list back. Send whole numbers with commas: on JET 6.1, and on Gen7 before engine extension 1.104.1, `50abc` deletes automation 50.

#### `copyTriggers`: clone triggers onto other forms

Copies existing triggers to one or more target forms. Useful when several forms share the same automation, or when you build a template form and roll its automations out.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=copyTriggers" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_triggers=50,51" \
  -F "target_form_ids=43,44"
```

**Response:**
```json
{ "status": "success", "message": "Triggers copied successfully", "copied_count": 1 }
```

| Param | Required | Notes |
|-------|:--------:|-------|
| `id_triggers` | Yes | Comma-separated trigger ids to copy. Both names are plural: a single id is still `id_triggers` |
| `target_form_ids` | Yes | Comma-separated `id_form` values to copy them onto |

Each copy is a new trigger with its own `id_trigger` on the target form, carrying the same `trigger_name`, `event_type`, `conditions`, `action_type` and `action`.

> **The action is copied verbatim, so check the field names it references.** An action like
> `Status='Approved'` needs a `Status` field on the target form to do its work. After copying, read
> `getTriggers(id_form)` on each target and check the `action` against that form's
> `getFieldMappings`, and add any field the action expects. An `askAI` action names a step of the
> source form: on the target form make a step of its own and point the copy at it.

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
Rows also carry `is_active` (`"1"` running, `"0"` paused) and `date_update`.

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

**Note:** Use `ids` to pass the ordered list. Other names (e.g. `trigger_ids`) are not read.

**Set the order by creating triggers in the order they should run.** `createTrigger` gives each new
trigger the next position, so a form built in the intended sequence already has the right execution
order and needs no ordering call at all. On Gen7 `createTrigger` also takes `trigger_order` to insert
at a position (verified: a third automation created with `trigger_order=1` listed first, the other two
moved down). On JET 6.1 a `trigger_order` passed to `createTrigger` has no effect.

**When you do reorder, send the complete list.** `ids` should name **every** trigger on the form,
including the ones whose position is not changing: positions are taken from each id's place in the
list, so triggers left out of it keep the numbers the listed ones are being given. Send only ids that
`getTriggers(id_form=...)` returned for this form, then read the positions back and confirm each is
unique:

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=getTriggers" -F "project=myproject" -F "session_key=$SK" -F "id_form=42" \
  | python -c "import sys,json; t=json.load(sys.stdin)['triggers']; o=[x['trigger_order'] for x in t]; \
print('order:', o, 'unique:', len(set(o))==len(o))"
```

The same care applies to `updateTrigger`: it writes `trigger_order` exactly as given, so only move a
trigger to a position no other trigger on that form holds.

#### `duplicateTrigger`

Clone a trigger within same form.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=duplicateTrigger" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_trigger=50" \
  -F "new_name=Set status on add v2"
```

## Reading with an access key (Gen7, engine extension 1.174.0 or later)

A key at any level reads `getTriggers`, `getTrigger`, `getTriggersByEventType`, `getTriggersByActionType`,
`exportTriggers`, `getTriggerHistory` and `getTriggerHistoryByForm`, when its person is a project admin, as in
JET7. For anyone else: `{"status":"error","code":"access_key_closed","message":"An access key reads the automations of a form only when its person is a project admin, as in JET7. This key's person is not a project admin."}`
(for the run history: "An access key reads the run history of automations only when ..."). Checked on a Gen7
server on 11 Dec 2026.

- **Steps that can hold a secret come back without their text.** The name, event, condition, order, schedule
  and step types stay. The text is given for the record steps (`newRecord`, `updateRecord`, `updateRecordAll`,
  `deleteRecord`, `copyRecord`, `moveRecord`, `deleteCurrentRecord`, `copyAllRecords`, `moveAllRecords`,
  `deleteAllRecords`, `setCurrentEventValues`), `sendEmail`, `sendNotification`, `showPopup`, `STOP`, and for
  `askAI` when it is the plain `step=<id>`. Every other step's text is empty: web calls, database steps,
  custom scripts, custom actions, any other type.
- Each automation carries `left_out_steps: [{step, type, why}]` (`step` counted from 1; `[]` when nothing was
  left out) and the answer's `warnings` names each one: `Automation 31 "Notify ERP", step 2 (httpRequestPOST): its text is left out, because a web call can hold a secret in its address, headers or body. An access key never reads it.`
  So an empty step with an entry in `left_out_steps` is hidden, not empty. Never write it back as it came.
- `exportTriggers` made with a key marks its `export_data`: `made_with_access_key: true`, `complete` (true
  only when no step was left out), `steps_left_out`, and a `note` when some were. It is not a full copy:
  importing it brings those steps back empty.
- **Run history.** Runs are listed only for forms whose every record the key's person may read; on a form
  where they see only some records, the runs are left out whole and a warning says so. Where the form has a
  field the key may not read, or the automation looks up values beyond its form, was changed after the run or
  is gone, the run's condition, step text and step time are left out; posted values are given only for fields
  the key may read.
- Still closed to every key: `getTriggerActions` ("An access key cannot read the custom actions of automations
  for now: their text could hold a secret.") and `getScheduledJobs` ("An access key cannot read the scheduled
  steps of automations for now: their text could hold a secret.").
- The words come in the language of `lang=` (en, id, zh, ja), else `Accept-Language`, else English. Go by
  `code`, `left_out_steps` and `complete`, not by the words.
