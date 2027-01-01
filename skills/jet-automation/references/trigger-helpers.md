# jet-automation: Trigger helpers, history, custom actions, export

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Trigger helpers (3 methods)

Like the trigger management methods, these three answer only a project admin session.

### `getEventTypes`

Returns the event types the server supports. The values below are the list a Gen7 server at engine extension 1.186.0 returned.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getEventTypes" \
  -F "project=myproject" \
  -F "session_key=$SK"
```

**Response:**
```json
{
  "status": "success",
  "event_types": [
    { "value": "add", "label": "Record is Added" },
    { "value": "update", "label": "Record is Updated" },
    { "value": "delete", "label": "Record is Deleted" },
    { "value": "restore", "label": "Record is Put Back (restored from Deleted records)" },
    { "value": "add/update", "label": "Record is Added or Updated" },
    { "value": "onMemoChange", "label": "Memo is Changed" },
    { "value": "onDiscussionRoomChange", "label": "New Entry is Added in Discussion Room" },
    { "value": "onResourceRoomChange", "label": "New Entry is Added in Resource Room" },
    { "value": "onAll", "label": "Any Change (runs only when a discussion message is posted)" },
    { "value": "schedule", "label": "On a Schedule (a set time, no record)" },
    { "value": "onSubformRowChange", "label": "A Subform Row Changes (added, changed, deleted or put back; once per save)" }
  ]
}
```

**Use one of the values the server returns for `event_type`.** The trigger dispatcher matches only these strings: pass any of them on `createTrigger` / `updateTrigger`. Always call `getEventTypes` first if you need a runtime list rather than hardcoding.

### `getActionTypes`

Returns the action types this server accepts, in named groups. **The list changes between engine versions, so read it from the server before you write an automation** instead of relying on a list in a skill.

> **The response also carries your project's custom trigger actions, in a different shape.** Any
> action created with `createTriggerAction` is appended as an extra group **named after its
> `action_author`**, carrying the numeric `id_action` as its `value`. So a project with custom actions
> returns more groups, and some `value` fields are numbers. When you parse this response to
> validate an `action_type`, read the built-in groups by name and treat the remaining groups as
> project-specific entries. That way a group titled with an author's name and a value like `9` reads
> as what it is.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getActionTypes" \
  -F "project=myproject" \
  -F "session_key=$SK"
```

**Response (shape; groups shortened):**
```json
{
  "status": "success",
  "action_types": [
    { "group": "NOTIFICATION", "actions": [ { "value": "sendEmail", "label": "Send Email" } ] },
    { "group": "RUN API", "actions": [ { "value": "httpRequest", "label": "Send GET Request to URL of Choice" },
                                         { "value": "httpRequestPOST", "label": "Send POST Request to URL of Choice" } ] },
    { "group": "AI", "actions": [ { "value": "askAI", "label": "Ask AI to Fill Fields on This Record" } ] }
  ]
}
```

**The groups at engine extension 1.185.0:**
- **NOTIFICATION**: sendEmail, sendNotification
- **RECORD AND FORM ACTIONS**: newRecord, updateRecord, updateRecordAll, deleteRecord, copyRecord, moveRecord, deleteCurrentRecord, copyAllRecords, moveAllRecords, deleteAllRecords, setCurrentEventValues. (Note: action_type for "add a record" is `newRecord`, distinct from the V3 method name `createRecord`.)
- **RUN API**: httpRequest, httpRequestPOST
- **AI**: askAI (its use is not covered here)
- **DATABASE OPERATION**: runMySQL (admin only)

### `validateTriggerCondition`

Validate trigger condition syntax.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=validateTriggerCondition" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "content='{Status}'=='New'"
```

**Response:** `{ "status": "success", "message": "Condition is valid" }`

This is the same check the save runs, so "valid" means the engine can run it, and a refusal carries the reason (see [conditions.md](conditions.md)).

> **Note:** the sibling method `testTriggerCondition` evaluates a condition against sample field values and reports whether it matches. Send the condition as `condition` (or `content`) and the sample values as `test_data` (a JSON object). It answers `{"status":"success","result":true,"evaluated_condition":"toTime('06:30 PM')>toTime('05:00 PM')"}` and treats values exactly as a running automation does, helper functions included. To test a whole automation, conditions and steps together, use `testTrigger` ([test-trigger.md](test-trigger.md)).

## Trigger history (4 methods)

Two ways to read execution history: `getTriggerHistory` queries by trigger id (`id_trigger`), and `getTriggerHistoryByForm` scopes to a whole form. Both need an admin session. Successful runs are recorded when history logging is on (`history_status=1`); with `history_status=0` only a failed step is logged. Create triggers with logging on.

### `getTriggerHistoryByForm`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getTriggerHistoryByForm" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "limit=50"
```

**Response (one row per step of each run):** `status`, `count`, `total`, and `history` rows with `id`, `id_trigger`, `id_form`, `event_type`, `conditions`, `action_type`, `action`, `action_schedule`, `trigger_name`, `crt_date`, `user_name` and `posted_values` (a JSON string of the record's values).

**How to read the `action` text of a row:**

| Row starts with | Meaning |
|---|---|
| `run => ` | The condition was met and the step ran and worked |
| `failed => <action> (<why>)` | The condition was met and the step failed: a request answered with HTTP 400 or more or not at all, a refused `deleteRecord`, a refused or failed `deleteAllRecords`, an error inside the step |
| `failed => Step <N> (not run: step <M> failed, and this automation stops when a step fails)` | The automation has `stop_on_failure=1` (engine extension 7.211.0 or later) and step M failed, so step N did not run. Counted in `failed_executions` |
| neither | The condition was not met; the row shows the condition with the values put in |

A failed row is written **even when the automation keeps no history** (`history_status=0`), so a failure is never silent. For example, a GET to a missing page logs `failed => https://jet.your-company.example/missing.php?rec=4 (the request was answered with HTTP 404)`, and a request to a dead address logs `failed => ... (no answer ...)`, with history off too. Two more reasons: a record another save held for more than 10 seconds (engine extension 1.175.0, with "Automations start other automations" on) and a Link to a record value that names no record of the linked form (1.172.0).

### `getTriggerHistoryStats`

Aggregate counters per trigger or per form. Reference shape:

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getTriggerHistoryStats" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_trigger=50"
```

**Response shape:**
```json
{
  "status": "success",
  "stats": {
    "total_executions": "2",
    "successful_executions": "1",
    "condition_matched": "1",
    "condition_not_matched": "1",
    "failed_executions": "0",
    "first_execution": "2026-03-04 09:12:01",
    "last_execution": "2026-03-04 09:12:02"
  }
}
```

A trigger with no logged runs yet returns the same keys with `"0"` counters and `null` for `first_execution` / `last_execution`.

| Counter | Counts |
|---|---|
| `total_executions` | Every logged run of the trigger |
| `condition_matched` | `run` rows plus `failed` rows: the condition was met |
| `condition_not_matched` | Runs whose `conditions` evaluated false: no action ran |
| `successful_executions` | `run` rows only: steps that worked |
| `failed_executions` | `failed` rows: steps that failed |

For one automation whose request step met a 404: `total_executions: 1`, `successful_executions: 0`, `condition_matched: 1`, `condition_not_matched: 0`, `failed_executions: 1`.

> Condition outcomes are counted separately from failures. A run whose `conditions` evaluate false scores `condition_not_matched` and leaves `failed_executions` untouched: a condition that doesn't match is a normal outcome of a healthy trigger, not an error. The response example earlier in this section is one trigger over two records, one matching and one not: `condition_matched:1`, `condition_not_matched:1`.

> **Use these counters to answer "did it fire, did the condition match, did the step work?"** **To confirm an action wrote the right thing, assert on its side effect:** read back the field or record the action was supposed to write (`getRecords` / `searchRecords` in [`/jet-api-v3`](../../jet-api-v3/SKILL.md)). For execution-level detail (which trigger fired, what `posted_values` it saw, which action ran) use `getTriggerHistoryByForm`.

### `clearTriggerHistory`

**Always send `before_date`.** Without it the automation's whole run history is deleted.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=clearTriggerHistory" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_trigger=50" \
  -F "before_date=2026-01-01"
```

## Custom trigger actions (4 methods)

For actions your project defines itself. Only an admin can add one; review its content like any other code.

### `createTriggerAction`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createTriggerAction" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "action_name=Log save" \
  -F "action_author=admin@example.com" \
  --form-string "action_content=<script>console.log('Record saved')</script>"
```

**Note:** Use `action_author` and `action_content`: these are the recognized params for custom trigger actions.

### `getTriggerActions`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getTriggerActions" \
  -F "project=myproject" \
  -F "session_key=$SK"
```

**Response:**
```json
{
  "status": "success",
  "trigger_actions": [
    {
      "id_action": "10",
      "action_name": "Log save",
      "action_content": "<script>...</script>",
      "action_author": "admin@example.com",
      "date_created": "2026-04-26"
    }
  ]
}
```

### `updateTriggerAction` / `deleteTriggerAction`

Standard CRUD pattern.

## Filtering & export (5 methods)

### `getTriggersByEventType`

Filter triggers by event type.

```bash
# Always include id_form to scope the list to one form.
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getTriggersByEventType" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "event_type=add" \
  -F "id_form=42"
```

### `getTriggersByActionType`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getTriggersByActionType" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "action_type=setCurrentEventValues" \
  -F "id_form=42"
```

### `getTriggersCount`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getTriggersCount" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42"
```

**Response:**
```json
{
  "status": "success",
  "stats": {
    "total": "5",
    "by_event_type": { "add": "2", "update": "3" }
  }
}
```

**Note:** `by_event_type` is object `{}` when triggers exist, array `[]` when none. Handle both shapes:
```js
var byType = response.stats.by_event_type;
if (Array.isArray(byType)) byType = {};   // normalize empty
```

### `exportTriggers`

Export triggers as JSON for backup/migration.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=exportTriggers" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42"
```

**Response:**
```json
{
  "status": "success",
  "export_data": {
    "export_date": "2026-04-26",
    "triggers": [...]
  },
  "count": 5
}
```

> The export bundle includes full action expressions and webhook URLs verbatim. This method is part of the read-side boundary noted in [`/jet-api-v3-admin → Conventions → Read-side access boundary`](../../jet-api-v3-admin/SKILL.md#read-side-access-boundary): it needs an admin session. Treat the export contents the same way you'd treat the underlying trigger configurations: keep them among the project's admins.

Each trigger in `triggers` carries its `is_active` (`"1"` running, `"0"` paused). In a project that does not store that setting yet, the triggers are exported without `is_active`, and `importTriggers` reads that as running.

### `importTriggers`

Import previously-exported triggers into target form. From engine extension 7.274.0 each one keeps the on/off state it carries in the file. Before 7.274.0 every imported trigger is switched on, also one that was paused when it was exported: pause the ones that must not run with `enableTrigger` `enabled=0` straight after the import.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=importTriggers" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=43" \
  -F 'import_data={"triggers":[...]}'
```

**Note:** Param is `import_data` (not `triggers`, which is explicitly rejected). The condition check runs on import too.

**The on/off state (from engine extension 7.274.0).** `is_active` in the file decides it:

| `is_active` | Stored as |
|---|---|
| `1`, `"1"`, `true`, `""`, `null`, or not in the file | Running |
| `0`, `"0"`, `false` | Paused |
| Anything else (`2`, `1.0`, `"off"`, `"true"`, a list) | The whole import is refused and nothing is stored: `In automation 2 ("Nightly reminder"), is_active must be 0 (off) or 1 (on).` |

**Response:**
```json
{ "status": "success", "message": "Automations imported successfully", "imported_count": 3, "inactive_count": 1 }
```

`inactive_count` (from engine extension 7.274.0) says how many were stored paused. Before 7.274.0 the answer has no `inactive_count`.

**Compare `imported_count` with the number of triggers you sent.** Every trigger is checked before anything is stored, and the first that fails stops the import. A trigger that passed the check but could not be stored is left out of `imported_count`, and the answer still says `"status": "success"`. From 7.274.0 the message says so too: `2 of 3 imported`, or `Nothing was imported`. Before 7.274.0 the message is always `Automations imported successfully`. From 7.274.0 steps (`action`) sent as a list instead of text are refused too (`the steps (action) must be text`).

**Importing into another project or form (from engine extension 7.274.0):** set `"is_active": 0` on each trigger in the file, import, read the new ids with `getTriggers`, try each with `testTrigger` ([test-trigger.md](test-trigger.md)), then switch it on with `enableTrigger` `enabled=1`.
