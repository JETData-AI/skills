# jet-automation: The Ask AI step (Gen7)

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## The Ask AI step (Gen7)

An Ask AI step sends chosen fields of the saved record to a language model and writes the answer into other fields of the same record: sort a ticket into a category, summarise a note, pull a date out of free text. It fills fields on one record; it does not decide next steps or act across records.

Four things exist, made in this order. All four methods are engine-extension methods on the usual endpoint and need an admin session.

| # | Thing | Method | What it holds |
|---|---|---|---|
| 1 | Managed key | `saveSecretKey` | The model service's API key, and the one host it may be sent to |
| 2 | AI profile | `saveAIProfile` | Service address, model, which key, limits |
| 3 | AI step | `saveAIStep` | Form, profile, instructions, fields to send, fields to fill |
| 4 | Automation | `createTrigger` | `action_type=askAI`, `action=step=<id>` |

The same four exist as Gen7 screens (API keys under System settings, the AI profiles, and Ask AI under Automations); what the API makes shows up there and the other way round.

The request and response examples in this section are the real answers of a Gen7 server, with ids, names and the model's text changed (the check ran against a mock model service, never a real key).

### 1. The key

```bash
# MODEL_API_KEY comes from your local .env; never type a key value into a command or a file you share.
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=saveSecretKey" -F "project=myproject" -F "session_key=$SK" \
  -F "name=MODEL_KEY" -F "value=$MODEL_API_KEY" -F "allowed_domains=api.model-service.example"
```
```json
{ "status": "success", "message": "Key created", "id": 199, "action": "created",
  "key": { "id": 199, "name": "MODEL_KEY", "hint": "4f73", "allowed_domains": "api.model-service.example",
           "created_by": "admin", "date_create": "2026-11-09 09:51:18", "date_update": "2026-11-09 09:51:18", "last_used": null } }
```
No method ever returns the value again: `getSecretKeys` lists `id`, `name`, `hint`, `allowed_domains` and dates. **Set `allowed_domains` to the model service's host.** A profile refuses a key that may be sent to any host (`The API key MODEL_KEY may be sent to any host. Set its allowed hosts to <host> under API keys first`).

### 2. The profile

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=saveAIProfile" -F "project=myproject" -F "session_key=$SK" \
  -F "name=support_sorter" -F "provider=openai" \
  -F "base_url=https://api.model-service.example/v1" -F "model=model-name" \
  -F "key_name=MODEL_KEY" -F "auth_header=bearer" -F "per_minute=60"
```
```json
{ "status": "success",
  "profile": { "id": 3, "name": "support_sorter", "provider": "openai",
    "base_url": "https://api.model-service.example/v1", "host": "api.model-service.example", "model": "model-name",
    "key_name": "MODEL_KEY", "auth_header": "bearer", "max_output_tokens": 1000, "per_minute": 60,
    "monthly_tokens": 2000000, "keep_text": 0, "is_active": 1, "offsite": true, "key_problem": "",
    "usage": { "month_tokens": 0, "month_calls": 0, "last_call": "" } } }
```
(Also in the answer: `description`, `id_groups`, `groups`, `free_prompts`, `templates`, `created_by`, `updated_at`; from engine 1.95.0 `daily_per_person`, `daily_total` and `usage.day_calls`; from 1.97.0 `reads_records` and the reading settings, see Questions that read records below.)

| Param | Notes |
|---|---|
| `name` | 1 to 64 letters, digits or underscores; unique |
| `provider` | `openai` (any service that speaks the OpenAI chat format, hosted or on your own network) or `anthropic` |
| `base_url` | The service address, `https://`. Plain `http://` is accepted only for a model on a private address |
| `model` | The service's model name |
| `key_name` | A managed key allowed for the `base_url` host. Required unless `auth_header=none` |
| `auth_header` | `bearer`, `x-api-key`, `api-key` or `none`. Default `bearer` (`x-api-key` for `anthropic`) |
| `per_minute` | Calls per person per minute, 1 to 600, default 10. Background jobs get a larger allowance and wait for the next minute when it is used up |
| `monthly_tokens` | Monthly cap, default 2,000,000. When used up, calls are refused until next month |
| `daily_per_person` | Calls per person per day, 0 to 100,000. Default `0`, no daily limit (engine 1.95.0) |
| `daily_total` | Calls per day for everyone using the profile together, 0 to 1,000,000. Default `0`, no daily limit (engine 1.95.0) |
| `max_output_tokens` | 16 to 32,000, default 1,000 |
| `keep_text` | `1` keeps each prompt and answer in the call log; default `0` keeps counts only |
| `is_active` | `0` turns the profile off without deleting it |
| `id` | Send it to update an existing profile; other params left out keep their value |

`offsite: true` in the answer means record values leave your network when this profile is used. Say so to whoever owns the data before wiring it to a form. `getAIProfiles` lists profiles, `deleteAIProfile` (`id`) removes one.

**The daily limits** count the call log since midnight, server time (the same clock as the monthly cap), and every kind of call: pages, `testAIStep`, automations and report drafts. A refused call does not count, so a refusal never uses up a limit. An automation has no person, so it meets `daily_total` only. `usage.day_calls` is today's count toward the total. `askAI` over a limit answers:
```json
{ "status": "error", "message": "support_sorter allows 30 calls per person per day, and you have used them all. It resets at midnight, server time (2026-11-21 00:00).",
  "limit": "daily_per_person", "resets_at": "2026-11-21 00:00:00", "retry_after": 3600 }
```
`limit` is `daily_per_person` or `daily_total`, or `daily_check` when the log could not be read (the call is refused rather than let through; try again in a minute). An Ask AI step over the daily total ends as a job with the status `skipped` and is not tried again; the record is saved as always.

### 3. The step

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=saveAIStep" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" -F "id_profile=3" \
  -F "instructions=You sort support tickets." \
  -F "send_fields=Description" \
  -F 'fill_fields=[{"field":"Category","hint":""},{"field":"Summary","hint":"one line"}]' \
  -F "empty_only=1"
```
```json
{ "status": "success",
  "step": { "id": 7, "id_form": 42, "id_profile": 3, "profile": "support_sorter",
    "instructions": "You sort support tickets.", "send_fields": ["Description"],
    "fill_fields": [ { "field": "Category", "hint": "" }, { "field": "Summary", "hint": "one line" } ],
    "empty_only": 1,
    "action_url": "https://jet.your-company.example/JET/api_v3/api.php?method=queueAIStep&project=myproject&step=7&id_record={id_record}&token={{KEY:JET_AI_STEP_TOKEN}}",
    "jobs_30_days": { "queued": 0, "running": 0, "done": 0, "failed": 0 },
    "updated_at": "2026-11-09 09:51:18" } }
```

| Param | Notes |
|---|---|
| `id_form` | The form. A step stays on its form: make a new one for another form |
| `id_profile` | The profile to call |
| `instructions` | What the model should do, up to 8,000 characters |
| `send_fields` | Comma list of 1 to 50 field names whose values go to the model. Send only what the task needs |
| `fill_fields` | JSON list of 1 to 20 `{"field": ..., "hint": ...}`. The hint (up to 300 characters) tells the model what belongs in that field |
| `empty_only` | `1` (default) fills a field only while it is empty; `0` overwrites |
| `fill_from_sent` | `0` (default) or `1`. `1` lets the step fill from the other sent fields when a file could not be sent, see **Files in the fields a step sends** below. Anything else answers `fill_from_sent must be 0 or 1` |
| `id` | Send it to update an existing step |

Field types a step can fill: `text`, `textarea`, `memo`, `email`, `phone`, `url`, `dropdown`, `barcode` (as text), `numeric` and `currency` (as a number), `date`, `checkbox` (Yes or No), and `dropdownprepopulated` (the model must pick one of the field's options). Any other type is refused, as is a name the form does not have (`fill_fields[0]: the form has no field named Nope`). Every value the model returns goes through the field's normal validation before it is written; one that fails is dropped and listed under `problems`.

`getAISteps` (`id_form` optional) lists steps; `deleteAIStep` (`id`) removes one and closes its waiting jobs. Remove the automation's `askAI` action first: an automation naming a deleted step queues nothing.

### 4. Test the step on one record

`testAIStep` calls the model once and **writes nothing**. Send a saved step's `id`, or the step parameters as you are editing them, plus `id_row`:

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=testAIStep" -F "project=myproject" -F "session_key=$SK" -F "id=7" -F "id_row=1"
```
```json
{ "status": "success",
  "would_write": { "Category": "Billing", "Summary": "Customer disputes a line on the statement" },
  "kept": [], "problems": [],
  "sent": { "Description": "My Billing statement is wrong" },
  "usage": { "input_tokens": 68, "output_tokens": 18 }, "model": "model-name", "ms": 42 }
```
`would_write` is what a real run would store, `kept` the fields left alone because they already hold a value (`empty_only`), `problems` the values dropped and why, `sent` exactly what left the server. The call is real: it counts against the profile's limits and the service's bill.

### Files in the fields a step sends

A field in `send_fields` may hold a file. **PNG and JPEG pictures go to the model as pictures.** Any
other file is not sent, and the step says so instead of letting the model guess: the field is listed
under `problems` with the file's name and the reason.

| In the field | `reason` |
|---|---|
| A PDF | `file not sent: PDF files are not sent` |
| An audio file | `file not sent: audio files are not sent` |
| A text file | `file not sent: text files are not sent` |
| A GIF | `file not sent: only PNG and JPEG pictures are sent` |
| Typed text and no upload | `file not sent: the field holds no uploaded file` |

```json
"problems": [ { "name": "Scan", "file": "invoice.pdf", "reason": "file not sent: PDF files are not sent" } ]
```

When a file is not sent, the model is not called and nothing is filled: `testAIStep` answers an empty
`would_write`, and the job of a real save ends `skipped` with
`"message": "Skipped: nothing filled, 1 file not sent"`.

**`fill_from_sent=1` fills from what was sent.** The model is then called with the other sent
fields, is told which file it was not given, and fills what those fields support; the file stays
listed under `problems`. A record whose only sent value is the unsent file is still skipped.

To have a PDF or a recording read, send a picture of the page (PNG or JPEG), or put its text into a
field the step sends.

### 5. The automation

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=createTrigger" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" -F "trigger_name=Sort new tickets" -F "event_type=add" \
  -F "action_type=askAI" -F "action=step=7" -F "action_schedule=now" \
  -F "conditions=" -F "history_status=1"
```
```json
{ "status": "success", "message": "Trigger created successfully", "id_trigger": 50, "trigger_order": 1 }
```

What the save refuses, with the message it answers:

| Sent | Answer |
|---|---|
| `action=hello` | `An askAI action is written as step=<id of an Ask AI step>.` |
| `action=step=99999999` | `Ask AI step 99999999 does not exist.` |
| a step of another form | `Ask AI step 8 belongs to another form.` |
| `action_schedule=+1 hour` | `An askAI action runs when the record is saved; it cannot be scheduled.` |

`updateTrigger` runs the same checks. An `askAI` action can share an automation with other actions through the usual delimiter.

### What happens when a record is saved

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=createRecord" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" -F "Description=I cannot get Access to the door"
# → { "status": "success", "message": "Record added successfully", "id_row": 2 }   (389 ms: the model is not waited for)
```

1. The save answers at once. The step queues one **AI job** for the record and run history says which: `"action": "run => step=7 (job 12)"`.
2. The job calls the model, validates each value and writes the fields. In the check above the job was done within the second and the record read back with `Category: "Access"` and the summary filled. A real model takes as long as the model takes; the save never waits for it.
3. That write runs the form's `update` automations like any other update, with one exception: it queues no Ask AI step, neither the same one nor another on the form, so a step on `add/update` cannot loop on its own write. Run history says so: `run => step=7 (skipped: This save was made by an AI step)`. One waiting job per step and record: a second save while a job waits queues nothing new.
4. Each Ask AI step is queued on its own, and none waits for another. When one answer depends on another, ask for both in one step. A second step that reads what the first filled runs on the next save a person makes.

Read the jobs (admin; filters `id_form`, `id_step`, `id_row`, `status`; `limit` / `offset`):
```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=getAIJobs" -F "project=myproject" -F "session_key=$SK" -F "id_form=42" -F "id_row=2"
```
```json
{ "status": "success", "total": 1,
  "jobs": [ { "id": 12, "id_step": 7, "id_form": 42, "id_row": 2, "status": "done", "attempts": 1,
    "message": "2 field(s) filled",
    "written": { "Category": "Access", "Summary": "Cannot open the door with the access card" },
    "problems": [], "fill_fields": [], "input_tokens": 68, "output_tokens": 18, "ms": 44,
    "created_at": "2026-11-09 09:51:19", "finished_at": "2026-11-09 09:51:19", "next_try_at": "" } ] }
```
`status` is `queued`, `running`, `done` or `failed`, or `skipped` when the job is set aside and not tried again: the profile's daily total was reached (engine 1.95.0), or a file could not be sent (Files in the fields a step sends, above). A user who can open the record (no admin needed) can ask what is in flight for it with `getAIRecordJobs` (`id_form`, `id_row`), which answers `{"status":"success","pending":[],"recent":[{"id":12,"status":"done","fields":["Category","Summary"],...}]}`: enough for a UI to show "filling in" on those fields, with no prompt, answer or setting in it.

### Jobs run unattended

- The server runs due AI jobs **every minute** on its own. Nothing has to poke them, and a job left behind by a busy moment is picked up on the next minute.
- A job that fails is tried again a minute later, up to **3 tries**; `next_try_at` says when. A job that waits for another try already reads `failed`: it is final once `next_try_at` is empty. "Waiting for the profile limit" (the per-minute cap) puts the job back for the next minute and does not use up a try.
- A failure that a retry cannot change is final at once: the service refused the request itself (HTTP 400 to 499 other than 408 and 429), the profile is off, the monthly tokens are used up, the key is missing or not allowed for the host, or the record or the step no longer exists. The reason is in `message`.
- `runAIJobs` (admin) runs up to 10 waiting or retryable jobs now and answers `{"status":"success","ran":0}`.

### The older request form

Before `askAI` existed, the same step was wired as an `httpRequestPOST` to the server's own `queueAIStep`, using the step's `action_url` (it carries a managed-key placeholder, `{{KEY:JET_AI_STEP_TOKEN}}`, never a token value). That form is **still accepted and still runs the same job**, so automations stored that way keep working and need no migration. The Gen7 screens read both and write the native form when a step is new or its settings change.

Write the native form for anything new. It is shorter, the save checks it, and it works on every save path: on a form UI or static-key API add, a native step is queued at the end of the request, once the record exists, and runs within the minute. The request form on those adds calls out before the record exists and fills nothing.

### Prompt templates, and the two job runners

**Templates** are reusable prompts an Ask AI step can start from, each tied to a profile.
`getAITemplates` answers `templates: [{id, id_profile, profile, name, instructions, message,
record_fields, answer}]`. `saveAITemplate` ○ (admin) takes `id`, `id_profile`, `name`,
`instructions`, `message`, `record_fields`, `answer`; `deleteAITemplate` ○ takes `id`.
`record_fields` names the fields whose values are put in front of the model — keep it to the fields
the prompt actually needs, especially on a profile with `offsite: true`.

**The runners.** Two methods exist so a cron (or the engine itself) can push queued work along.
Neither takes a session: they are authorised by a `token` from the managed-key store, so a schedule
can call them without storing a password.

| Method | What it drains | Answers |
|---|---|---|
| `sweepAIJobs` | Ask AI jobs that are due — the native `askAI` kick and the minute cron both land here (1.46.0) | `ran`, `left`, `busy`, `job`, `seconds` |
| `runAutomationJobs` | The background delete jobs a `deleteAllRecords` step queues (1.47.0) | `ran`, `left`, `busy`, `job` |
| `runScheduledAutomations` | The project's due automations On a schedule, then its due waiting steps (1.85.0, 1.86.0) | `started: true` at once; the counts go to the server's log. **Answers only on the server itself**: from anywhere else, `This method runs only on the server itself.` |

`busy: true` means another run already holds the queue — that is normal and not an error; the caller
should simply come back. Both are rate-limited. Pass a single `job` id to push one job rather than
the whole queue. You do not normally call either by hand: the server's own minute cron does, and
calling them is only useful when a job looks stuck and you want to see it move.

### Questions that read records: `askAIStep`, `cancelAI`, `setAIReading`

From engine 1.97.0 a profile may carry a **reading list**: the forms and fields, by id, that the
model may read while it answers. It is off by default and an admin sets it on the profile
(`saveAIProfile`); on a profile outside the project's network the server asks for the admin's
password again and audits the change.

On such a profile `askAI` with a text answer does not answer in one call. It starts a question and
answers at once with an `ask_id`; the caller then calls `askAIStep` until the question has ended
(each call is one model call, or the reads the model asked for), and `cancelAI` stops it. The reads
run for the person who asks, with their own rights, checked against the profile's list first. The
answer lists the server's reads, says whether it is complete, and is inert as HTML. A question
counts once against the per-minute and daily limits. The step answer is in `/jet-api-v3` → On a
Gen7 server → More record-level methods. A custom page does not write the stepping loop:
`jetAskAI` does it (`/jet-custom-ui` → On a Gen7 server → Asking the AI from a page).

`setAIReading` (admin, `on` = 1 or 0) is the project's switch: `on=0` stops every running question
at its next step. `getAIProfiles` answers `reading` (the server's and the project's switch) and
`reading_off` (empty while reading is allowed, otherwise why not). `getAICalls` also takes the
statuses `running`, `cancelled` and `stopped`, and answers each call's steps and reads.

#### Setting the reading list

```bash
# JET_PASSWORD comes from your local .env; it is needed only for a profile outside your network (below).
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=saveAIProfile" -F "project=myproject" -F "session_key=$SK" -F "id=3" \
  -F 'read_list=[{"id_form":42,"fields":[501,502,505]},{"id_form":43,"fields":[610,611]}]' \
  -F "read_tokens=30000" -F "current_password=$JET_PASSWORD"
```

| Param | Notes |
|---|---|
| `read_list` | JSON list of `{"id_form": <id>, "fields": [<field ids>]}`: at most 20 forms and 100 fields a form, by id (from `getFieldMappings`). `[]` or empty clears it, and the profile reads nothing. Left out: the stored list stays exactly as it is, and only the numbers below change |
| `read_steps` | Model calls in one question, 1 to 5, default 5 |
| `read_rows` | Records one read may send back, 1 to 200, default 50 |
| `read_tokens` | Tokens one question may use, 2,000 to 1,000,000, default 30,000. They also count against `monthly_tokens`, step by step |
| `read_context` | The model's context size in tokens, 4,000 to 2,000,000, default 32,000. The server keeps a question under 80% of it |
| `read_parallel` | Calls to the model for this profile at the same time, 1 to 20, default 2 |
| `current_password` | The admin's own password, in the POST body, only when the server asks for it (below) |

What the save refuses, with its message: a subform (`<form> is a subform; the AI cannot read subforms
yet`), a field of a type that is never read (`<field> is a file field, which the AI cannot read`:
files, pictures, videos, signatures, drawings, rooms, documents, discussion rooms, display-only text
and passwords), a field the form does not have, and one of two fields that share a name (`two fields are
named <name>; list both, or rename one`). Owner pickers and lookups are read as text. Fields people
type into (names, notes, reasons) can hold text written to steer the model. The server hands every
value to the model as record data, but list such fields only when the questions need them.

**A profile outside the project's network** (`offsite: true`). Saving a new or changed reading list,
or changing the address of a profile that has one, answers
`{"status":"error","code":"password_again_needed","message":"Enter your password again: the forms this profile reads are sent to <host>, outside the project's network."}`
until the admin's own password comes as `current_password` in the POST body, never in the address. A
wrong one answers the same code with `The password is not right`, and 10 wrong ones in 15 minutes
answer `too_many_attempts`. Changing only the numbers asks for no password. Every change to the list
writes an audit line that names the host and the forms, or says that the profile reads no records.

For an admin, `getAIProfiles` and `saveAIProfile` answer `reads_records`, the five numbers,
`reading_off`, and `read_list` as `[{id_form, form_name, missing, fields: [{id_field, field_name,
field_label, field_type, missing}]}]`. `missing` is true for a form or field deleted or switched off
since, or of a type that is not read; a missing item is never read. Anyone else who may use the
profile gets `reads_records` only.

#### Asking

`askAI` on a profile with a reading list, with a free prompt or a template whose answer is text,
answers `{"status":"success","ask_id":"<32 hex characters>","state":"running","step":0,...,"reads_records":true}`
(the same fields as `askAIStep`). The template's values and the record go to the model in the message
as data, never into the instructions. A template whose answer is named values answers in one call as
before, and reads nothing. A question is refused at the start when the person already has 2 open
(`You already have 2 questions open. Wait for one to finish, or stop it.`), when they cannot open any
form on the list, or when reading is switched off (the `reading_off` sentence).

The model gets two tools, both run with the asker's own rights:
- **read records**: one page of at most `read_rows` records of one listed form, with the exact
  total. Filters on listed fields: `eq`, `ne`, `like`, `gt`, `gte`, `lt`, `lte`, `empty`, `notempty`.
- **summarize records**: exact counts, sums, averages, minimums and maximums over all records or
  per group, at most 200 groups, with the exact number of groups.

Dates are stored as `2026/11/05`, so the tools turn a day into the range of that whole day; `like`
on a date is refused.

Limits per question: at most `read_steps` model calls, 3 reads a step, 12 reads in all, 24,000
characters sent back to the model by one read and 60,000 by all of them. A question with no step for
10 minutes is stopped (`ai_idle`). When someone starts a new question, their own questions with no
step for over 150 seconds are stopped (`ai_left`).

#### The answer

When `state` is `done`, the answer carries `text` and these checks:

| Field | Meaning |
|---|---|
| `complete` | `true` only when at least one read worked, every read that worked sent back all it matched (none `cut` or `clipped`), no read failed, and the answer was not cut. `false` does not say the answer is wrong: it says the model did not see everything, for instance one page of a longer list. A question that failed carries `complete: false` too |
| `figures_checked` | `false` when the text holds a number the server did not produce |
| `unverified_figures` | Those numbers, as text, at most 20 |
| `links_removed` | How many addresses were taken out (an address that came from no record, question or template) |
| `answer_cut` | The model stopped at its output limit |
| `reads` | `[{step, tool, id_form, form_name, rows, total, cut, clipped, outcome, at}]`, the reads the server ran. `total` is the exact number that matched and `rows` how many were sent back; `cut` means more matched than were sent back, `clipped` that a value longer than 1,000 characters was shortened. `outcome`: `ok`, `not_available` (the asker cannot open that form; its name is left out), `field_not_listed`, `bad_argument`, `limit`, `failed`, `timeout`, `rate`, `session`, `refused`, `cancelled` |

`text` has its markup broken, so it is inert as HTML. Show it as text (`textContent`), never as HTML
or through a Markdown renderer, and show `unverified_figures` next to it when `figures_checked` is
`false`.

A question that ended another way answers `code` and `message`:

| `state` | `code` | Why |
|---|---|---|
| `cancelled` | `ai_cancelled` | `cancelAI` |
| `stopped` | `ai_idle`, `ai_left` | No step for 10 minutes; no step for over 150 seconds when the same person started a new question |
| `stopped` | `ai_profile_changed` | The profile was switched off or its reading settings changed, the person may no longer use it, or reading was switched off |
| `stopped` | `ai_no_forms`, `ai_session` | The person can no longer open any listed form; the session ended |
| `failed` | `ai_question_tokens`, `ai_month`, `ai_context` | Over `read_tokens`, the monthly tokens, or the model's context |
| `failed` | `ai_model`, `ai_refused`, `ai_cut`, `ai_cut_answer`, `ai_empty` | The model service failed, refused, cut the question, or stopped before or without an answer |
| `failed` | `ai_tool_text`, `ai_kept_reading`, `ai_too_many_calls` | The model wrote a read as text (it may not handle tools), kept asking for reads on the last step, or asked for more than 10 at once |
| `failed` | `ai_key`, `ai_log`, `ai_step_ended`, `ai_read_ended`, `ai_step_failed` | The server could not go on: the profile's key could not be read, a read could not be logged, or a step or a read ended on the server |

Not in this version: answers in named values, subforms, and the Ask AI automation step (it has no
person whose rights a read could use).
