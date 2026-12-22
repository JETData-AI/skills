# jet-automation: Automations On a schedule, and steps that wait

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Automations On a schedule, and steps that wait

Both are run by the server's own minute cron. Automations On a schedule need engine extension 1.85.0
or later, steps that wait 1.86.0 or later.

### On a schedule: `event_type=schedule`

The automation starts at a set time instead of on a record change. `createTrigger` and
`updateTrigger` take one more parameter, `schedule`, one line of text in the **server's time
zone** (`getApiInfo` names it):

| `schedule` | Starts |
|---|---|
| `daily 12:00` | Every day at 12:00 |
| `weekly mon,fri 08:30` | Every Monday and Friday at 08:30 (`mon` to `sun`, or the full day names) |
| `monthly 1 06:00` | On the 1st of every month at 06:00; `29`, `30` or `31` runs on a shorter month's last day |

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=createTrigger" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" -F "trigger_name=Daily digest" \
  -F "event_type=schedule" -F "schedule=daily 08:00" \
  -F "action_type=sendEmail" -F "action=ops@example.com###Good morning. The digest is ready.###Daily digest###JET Automations"
```

- **There is no record.** Only steps that stand alone are allowed: `newRecord`, `updateRecord`
  (with `formID=<form>` and its match rules), `sendEmail`, `httpRequest` and `httpRequestPOST`. A
  `{Field}` of the automation's own form would always be empty, so it is refused on save.
- `event_type=schedule` without `schedule` is refused, and so is `schedule` on any other event:
  `schedule is only for an automation with event_type schedule.`
- **A run acts as the admin who last saved the schedule.** Records it creates are theirs and run
  history names them. If that admin is gone, switched off or no longer an admin, it does not run.
- A server that was down runs a missed start **once**, not once per missed day, and a run never
  starts while the one before is still going.
- An automation that is switched off, or whose form is archived or in the Trash, is not run.
- `getTriggers` and `getTrigger` add `schedule`, `schedule_next`, `schedule_last`,
  `schedule_last_result` (one line: `ran: ...`, `not run: ...`, `failed: ...`),
  `schedule_running`, `schedule_timezone` and `schedule_runs_as`. Every scheduled run is in run
  history.
- `testTrigger` dry-runs one without a record.

### Steps that wait for their schedule

In an automation that starts on `add`, `update` or `add/update`, the steps `newRecord`,
`updateRecord`, `deleteRecord`, `sendEmail` and, from engine extension 1.196.0, `sendNotification`
wait for their `action_schedule` (a `{Field}` holding a date, a date and time, or a delay such as
`+2 days`) instead of running at the save.

On any other event (`delete`, `onMemoChange` and so on) a `sendNotification` waits its own way: the
message is stored when the automation runs and sent at its time without reading the record again.
An admin lists and cancels it with `getScheduledJobs` and `cancelScheduledJob`. Before 1.196.0 a
notification waits that way on every event: each save that meets the condition adds one more, a date
moved or emptied still sends at the old time, and deleting the record or switching the automation
off does not stop it.

For the steps that wait for their schedule:

- **When the time comes the step is checked again, not replayed.** The record is read again, the
  time is read again when the schedule names a field (a date moved later makes it wait again, a
  date emptied leaves the step undone), and the automation's condition is checked again. A record
  changed, cancelled or deleted in the meantime is not acted on with old values.
- One record never has two waiting jobs for the same step: a later save moves the time of the job
  already waiting.
- While the automation is switched off, or its form is archived or in the Trash, a due step is
  **held** and runs, checked again, once both are back.
- The step runs as the person whose save queued it. If that person is gone, it is not run and its
  result says why.
- A notification of an add or update automation that was already waiting the old way when the server
  moved to 1.196.0 is removed the next time its record is saved, so it is not sent twice.
- A stored `R>` in front of a notification's schedule (replace a message already waiting
  for the same record) is ignored on every event.
- `getRecordWaitingSteps` lists what is waiting on a record and `cancelWaitingStep` ends one.
