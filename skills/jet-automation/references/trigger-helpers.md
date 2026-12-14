# jet-automation: Trigger helpers, history, custom actions, export

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Trigger helpers (3 methods)

### `getEventTypes`

Returns 8 documented event types from API.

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
    { "value": "add/update", "label": "Record is Added or Updated" },
    { "value": "onMemoChange", "label": "Memo is Changed" },
    { "value": "onDiscussionRoomChange", "label": "New Entry is Added in Discussion Room" },
    { "value": "onResourceRoomChange", "label": "New Entry is Added in Resource Room" },
    { "value": "onAll", "label": "There is Any Changes (Add, Update, Rooms)" }
  ]
}
```

**Use one of these 8 values for `event_type`.** The trigger dispatcher matches only these strings: pass any of them on `createTrigger` / `updateTrigger`. Always call `getEventTypes` first if you need a runtime list rather than hardcoding.

### `getActionTypes`

Returns the built-in action types in named groups. JET 6.1: 23 types in 5 groups, `NOTIFICATION` (3), `RECORD AND FORM ACTIONS` (11), `RUN API` (2), `DATABASE OPERATION` (3), `CUSTOM SCRIPT` (4). Gen7: the same plus a sixth group `AI` (1) holding `askAI`, 24 types in all. **The `AI` group is the quickest way to tell a Gen7 server from a JET 6.1 one.**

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

**Response (shape; a Gen7 server, groups shortened):**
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

**The groups:**
- **NOTIFICATION** (3): sendEmail, sendNotification, showPopup
- **RECORD AND FORM ACTIONS** (11): newRecord, updateRecord, updateRecordAll, deleteRecord, copyRecord, moveRecord, deleteCurrentRecord, copyAllRecords, moveAllRecords, deleteAllRecords, setCurrentEventValues. (Note: action_type for "add a record" is `newRecord`, distinct from the V3 method name `createRecord`.)
- **RUN API** (2): httpRequest, httpRequestPOST
- **AI** (1, Gen7 only): askAI
- **DATABASE OPERATION** (3): runMySQL, runMSSQL, runORACLE (admin only)
- **CUSTOM SCRIPT** (4): addHTML, addJS, addCSS, runGlobalTrigger

### `validateTriggerCondition`

Validate trigger condition syntax.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=validateTriggerCondition" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "content={Status}=='New'"
```

**Response:** `{ "status": "success", "message": "Condition is valid" }`

On Gen7 this is the same check the save runs, so "valid" means the engine can run it, and a refusal carries the reason (see **Conditions**).

> **Note:** the sibling method `testTriggerCondition` evaluates a condition against sample field values and reports whether it matches. Send the condition as `condition` (or `content`) and the sample values as `test_data` (a JSON object). On Gen7 it answers `{"status":"success","result":true,"evaluated_condition":"toTime('06:30 PM')>toTime('05:00 PM')"}` and treats values exactly as a running automation does, helper functions included. On JET 6.1 it wraps each sample value in quotes itself, so a condition written with quoted references, the form the engine needs, can fail the test although it runs: there, trust a real test write over this method. To test a whole automation, conditions and steps together, use `testTrigger` (Gen7).

## Trigger history (4 methods)

Two ways to read execution history: `getTriggerHistory` queries by trigger id (`id_trigger`), and `getTriggerHistoryByForm` (listed below) scopes to a whole form. History rows are recorded only when history logging is enabled on the trigger (`history_status=1`): a trigger created with the default `history_status=0` fires but logs nothing, which is why triggers should be created with logging on.

### `getTriggerHistoryByForm`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getTriggerHistoryByForm" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "limit=50"
```

**Response (a Gen7 server; one row per step of each run):**
```json
{ "status": "success", "count": 1, "total": "1",
  "history": [ { "id": "8061", "id_trigger": "50", "id_form": "42", "event_type": "add",
    "conditions": "1==1", "action_type": "askAI", "action": "run => step=7 (job 12)",
    "action_schedule": "now", "trigger_name": "Sort new tickets", "crt_date": "2026-11-09 09:51:19",
    "user_name": "Admin User",
    "posted_values": "{\"Description\":\"I cannot get Access to the door\"}" } ] }
```

**How to read the `action` text of a row:**

| Row starts with | Meaning | Engine |
|---|---|---|
| `run => ` | The condition was met and the step ran. On Gen7 the step also worked | both |
| `failed => <action> (<why>)` | The condition was met and the step failed: a request answered with HTTP 400 or more or not at all, an AI job that could not be queued, a refused `deleteRecord`, a refused or failed `deleteAllRecords`, an error inside the step | Gen7 |
| neither | The condition was not met; the row shows the condition with the values put in | both |

A failed row is written **even when the automation keeps no history** (`history_status=0`), so a failure is never silent on Gen7. Verified there: a GET to a missing page logged `failed => https://jet.your-company.example/missing.php?rec=4&token=[[JETKEY:NOTIFY_TOKEN]] (the request was answered with HTTP 404)`, and a request to a dead address logged `failed => ... (no answer ...)` with history off. On JET 6.1 both would read `run =>`. Two newer reasons on Gen7: a record another save held for more than 10 seconds (engine extension 1.175.0, with "Automations start other automations" on) and a Link to a record value that names no record of the linked form (1.172.0); both are in [engine-differences.md](engine-differences.md).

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

| Counter | JET 6.1 | Gen7 |
|---|---|---|
| `total_executions` | Every logged run of the trigger | The same |
| `condition_matched` | Runs whose `conditions` evaluated true: the action ran | `run` rows plus `failed` rows |
| `condition_not_matched` | Runs whose `conditions` evaluated false: no action ran | The same |
| `successful_executions` | Tracks the same number as `condition_matched` | `run` rows only: steps that worked |
| `failed_executions` | Reads `0` | `failed` rows: steps that failed |

Verified on Gen7 with one automation whose request step met a 404: `total_executions: 1`, `successful_executions: 0`, `condition_matched: 1`, `condition_not_matched: 0`, `failed_executions: 1`.

> Condition outcomes are counted separately from failures. A run whose `conditions` evaluate false scores `condition_not_matched` and leaves `failed_executions` untouched: a condition that doesn't match is a normal outcome of a healthy trigger, not an error. The example above is one trigger over two records, one matching and one not: `condition_matched:1`, `condition_not_matched:1`.

> **On JET 6.1 use these counters to answer "did it fire, and how did the condition evaluate?"** There they report dispatch and condition outcome, not what happened inside the action. **To confirm an action did its work, assert on its side effect:** read back the field or record the action was supposed to write (`getRecords` / `searchRecords` in [`/jet-api-v3`](../../jet-api-v3/SKILL.md)). On Gen7 the counters also tell worked from failed, and the read-back is still the proof that the right thing was written. For execution-level detail (which trigger fired, what `posted_values` it saw, which action ran) use `getTriggerHistoryByForm`.

### `clearTriggerHistory`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=clearTriggerHistory" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_trigger=50" \
  -F "before_date=2026-01-01"
```

## Custom trigger actions (4 methods)

For user-defined script actions (custom JavaScript or HTML/CSS attached to triggers).

### `createTriggerAction`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createTriggerAction" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "action_name=Custom popup" \
  -F "action_author=admin@example.com" \
  -F "action_content=<script>alert('hello')</script>"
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
      "action_name": "Custom popup",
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
# IMPORTANT: include id_form to scope. Without id_form, returns triggers across ALL forms in project.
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
var byType = stats.by_event_type;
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

> The export bundle includes full action expressions and webhook URLs verbatim. This method is part of the read-side boundary noted in [`/jet-api-v3-admin → Conventions → Read-side access boundary`](../../jet-api-v3-admin/SKILL.md#read-side-access-boundary): any authenticated session in the project can call it. Treat the export contents the same way you'd treat the underlying trigger configurations: project-readable, not admin-only.

### `importTriggers`

Import previously-exported triggers into target form.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=importTriggers" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=43" \
  -F 'import_data={"triggers":[...]}'
```

**Note:** Param is `import_data` (NOT `triggers`, which is explicitly rejected). An export taken on a Gen7 server can hold `askAI` actions: a JET 6.1 server refuses that action type, and on another Gen7 site the step ids differ, so make the AI steps on the target first and correct the `step=<id>` values. Gen7 runs its condition check on import too.
