# jet-api-v3: Sessions, filtered reads, the Trash, jobs and files

> Part of the `jet-api-v3` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Sessions, queries, the Trash, jobs and files

### Keeping a session alive: `renewSession`

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=renewSession" -F "project=myproject" -F "session_key=$SK"
```
```json
{ "status": "success", "message": "Session renewed", "session_key": "<new key>",
  "expires_in": 7200, "renewable_until": 1794234453 }
```

Use the new key from then on: the old one answers `"Session has been revoked"` at once. Renew before
the two hours are up (a long-running job, a page left open), and sign in again after
`renewable_until`. Limit: 30 renewals per user per hour.

### Filters that AND: `queryRecords`

`searchRecords` matches partially and combines filters only from engine extension 1.174.0
([records.md](records.md)). `queryRecords` takes
up to 20 filters, ANDs them, and sorts on any field the caller may see, for the whole result and not
only the page. Owner rules and field permissions apply as in `getRecords`, and the answer has the
`getRecords` shape.

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=queryRecords" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" \
  -F 'filters=[{"field":"Status","op":"eq","value":"Open"},{"field":"Qty","op":"gte","value":"5"}]' \
  -F "sort_field=Qty" -F "sort_dir=desc" -F "limit=10" -F "offset=0"
```
```json
{ "status": "success",
  "data": [ { "id_row": "3", "Title": "beta", "Code": "A2", "Qty": "7", "Status": "Open" },
            { "id_row": "1", "Title": "alpha", "Code": "A1", "Short": "abc", "Qty": "5", "Status": "Open" } ],
  "count": 2, "total": 2, "count_pending": false, "limit": 10, "offset": 0, "truncated": false }
```

| Param | Notes |
|---|---|
| `filters` | JSON list of `{field, op, value}`. `op` is one of `eq`, `ne`, `like` (contains), `gt`, `gte`, `lt`, `lte`, `empty`, `notempty`. Field names as in `getFieldMappings` |
| `sort_field`, `sort_dir` | Any visible field; `asc` or `desc`. Numeric and currency fields sort as numbers |
| `limit`, `offset` | Default 100, at most 1000 |
| `count_only=1` | Answers only `total` |
| `count_mode=quick` | For a very large form: the exact `total` when it is cheap, otherwise `count_pending: true` and no total, so the page shows at once and a `count` job (below) finishes the number |

Refusals name the filter: `filters[0]: op must be one of eq, ne, like, gt, gte, lt, lte, empty, notempty`,
`filters[0]: unknown field 'Nope'`. Limits: 60 calls per user per minute, and a query the database
stops after 15 seconds answers an error instead of an empty page.

### Totals without reading the records: `aggregateRecords`

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=aggregateRecords" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" -F "group_by=Status" \
  -F 'metrics=[{"fn":"count"},{"field":"Qty","fn":"sum"},{"field":"Qty","fn":"avg"}]'
```
```json
{ "status": "success", "group_by": "Status",
  "groups": [ { "key": "Open", "count": 3, "metrics": { "count": 3, "sum_Qty": 15, "avg_Qty": 5 } },
              { "key": "New",  "count": 2, "metrics": { "count": 2, "sum_Qty": 1,  "avg_Qty": 1 } },
              { "key": "Done", "count": 1, "metrics": { "count": 1, "sum_Qty": 9,  "avg_Qty": 9 } } ],
  "count": 3, "total_rows": 6, "limit": 200, "truncated": false }
```

`metrics` is a JSON list of `{field, fn}` with `fn` one of `count`, `sum`, `avg`, `min`, `max`
(`count` needs no field); each lands in `metrics` as `<fn>_<field>`. `group_by` is optional: without
it there is one group with `"key": null`. `filters` takes the `queryRecords` grammar. This is what a
dashboard card or chart should call instead of paging through `getRecords` and adding up in the browser.

### Deleting with a way back: `deleteRecords` and the record Trash

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=deleteRecords" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" -F 'ids=["5","6","999999"]' -F "reason=no longer needed"
```
```json
{ "status": "success", "message": "Deleted 2 of 3 records", "deleted": 2, "deleted_ids": [5, 6],
  "failed": [ { "id_row": 999999, "message": "Record not found or access denied" } ] }
```

Up to 500 ids a call. Each record is hidden, with its subform rows, and the form's `delete` automations run for it.
`status` is `error` only when nothing was deleted and something failed; that answer carries the same keys.

| Method | Params | Answer |
|---|---|---|
| `getRecordTrash` | `id_form`, `limit` | `records: [{id_row, data, subform_rows, reason, deleted_at, deleted_by}]`, `count` |
| `restoreRecords` | `id_form`, `ids` (JSON list) | `restored: [5]`, `failed: []`; the subform rows come back too. From engine extension 1.160.0 the form's `restore` automations then run once for each record put back, and a subform's for each row that came back with it; no other automation runs ([`/jet-automation`](../../jet-automation/SKILL.md)) |
| `purgeRecords` | `id_form`, `ids` or `all=1` | `removed: [6]`, `files_removed`: gone for good, with the files nothing else points at |

A record in the Trash is invisible to every read (`getRecord` answers `"Record not found or access denied"`).
**`deleteRecord` uses the Trash too** from engine extension 1.132.0: the record appears in `getRecordTrash`
and `restoreRecords` puts it back with its subform rows. On an earlier engine
call `deleteRecords`, even for one id, when a user might want the record back.

**A form can ask scripts for a reason** (engine extension 7.209.0 or later). `getFormSettings` answers
`ask_delete_reason` (the person is asked in JET) and `api_delete_reason` ("Scripts and custom pages must give a
reason too"), both `yes` or `no`. With both `yes`, `deleteRecord`, `deleteRecords`, `searchAndDeleteRecords`,
`searchAndDeleteSubformRecords` (the subform's settings count) and `startJob` `kind=bulk` `op=delete` need
`reason`: 1 to 200 characters, not only spaces, and none of `<`, `>`, `"`, `` ` `` or `\`. Without one the call
is refused and nothing is deleted:

```json
{"status":"error","message":"Form 42 asks for a reason before a record is deleted. Send it as reason (1 to 200 characters). Nothing was deleted","code":"reason_required"}
```

A new form starts with both off; switching `ask_delete_reason` on with `updateFormSettings` also starts
`api_delete_reason` on unless the call sends it. All five calls keep the reason in Deleted records and the
history on every form, so send one whenever you have it. A delete step of an automation needs none, nor do
the subform rows that go with their record.

### Long operations as jobs

A count, an export or a bulk change on a very large form is a **job**: the server works in slices of
about a second, and the caller asks for the next slice until it is done. That gives true progress
(`done_units` of `total_units`, exact) and a Cancel that works. No worker runs in the background: a
job moves only while someone calls `runJob`.

```bash
J() { curl -s -X POST "{host}/api_v3/api.php" -F "project=myproject" -F "session_key=$SK" "$@"; }
J -F "method=startJob" -F "kind=export" -F "id_form=42"
# → { "status": "success", "job": 38, "state": "running", "done_units": 0, "total_units": 5, "result": null }
J -F "method=runJob" -F "id=38" -F "budget_ms=1000"      # repeat while "state" is "running"
# → { "status": "success", "id": 38, "kind": "export", "id_form": 42, "state": "done",
#     "done_units": 5, "total_units": 5, "partial": { "exported": 5 },
#     "result": { "file": "generateUploads/export_Qt726S3gFwGb-2e31e471feb2f4a5.ndjson", "rows": 5, "fetch_with": "downloadFile" },
#     "message": "", "started": 1794191256, "updated": 1794191256 }
```

| Method | Params | Notes |
|---|---|---|
| `startJob` | `kind`, `id_form`, and per kind below | Checks the caller's rights first, as the operation itself would. A small form is answered at once: `"job": null, "state": "done", "result": {"count": 4}` |
| `runJob` | `id`, `budget_ms` (default 1000) | Works until the budget is spent and answers the job. Call again while `state` is `running` |
| `getJob` | `id` | State and progress, so a reloaded page picks the bar up again |
| `cancelJob` | `id` | `state` becomes `cancelled`. An export's partial file is deleted; in a bulk job what was already done stays done |
| `getJobRecords` | `id`, `offset`, `limit` | The records a finished `search` job found, newest first, in the `getRecords` shape: `records`, `total`, `searched`, `gone` (found then, deleted or hidden since) |

| `kind` | Extra params | Result |
|---|---|---|
| `count` | `filters` (the `queryRecords` grammar) | `result.count` |
| `export` | `filters` | `result.file`: one JSON record per line under `generateUploads/`. Fetch it with `downloadFile` (`path=<result.file>`); the folder is not served over the web |
| `search` | `q` | Looks for the text in every field the caller may read, on every record: `result.count`. Page the hits with `getJobRecords` |
| `bulk` | `op` = `delete`, `move`, `copy` or `import`; `filters`; `all=1` (delete and move with no filter); `reason` for delete and move; `to_form` for move and copy; `run_automations` (default 1) | Every record that matches the filters, 25 at a time: `result: {op, done, failed, errors}`. Delete and move put the records in the Trash with the reason. For move and copy, `dry_run=1` answers which fields go across and which are left out; a delete has no dry run, so count first. A delete or move with no filter (no `filters`, an empty value or `[]`) is refused with "At least one filter is required ... send all=1" unless the call carries `all=1`, saying every record of the form is meant; send it only after the person has confirmed that. A filter naming a field that is not on the form, or one the caller cannot see, is refused. Copy and the dry run need no `all`. |
| `report` | `id_report`, or `id_form` + `spec` | A saved report computed in slices |

States are `running`, `done`, `cancelled`, `failed`. A job belongs to the user who started it
(`"Job not found"` for anyone else, except a project admin). Finished jobs, and export files nobody
fetched, are removed after a day. `getRecords` and `searchRecords` answer an exact `total`
in one call; reach for jobs when a form is big enough that one call is too slow to wait on.

### Uploaded files: the file gate

The link inside a file field's value opens only for a signed-in user of the project the file belongs
to who may also read it there: a field file for someone who may open a record that holds it, a room
file for someone who may read the record that owns the room. A file that only records of a form in the
Trash hold is served to nobody; the project's logo and background are served to anyone. A custom UI
inside JET gets the cookie for free. A script, or a page of your own, must ask for it:

```bash
curl -s -c jar.txt -X POST "{host}/api_v3/api.php" \
  -F "method=issueFileAccess" -F "project=myproject" -F "session_key=$SK"
# → { "status": "success", "project": "myproject", "expires_in": 3600 }
curl -s -b jar.txt -o note.txt "{host}/uploads/20261109102737_810d5a32543c0b44.txt"
```

Without the cookie the link answers **403** (`Sign in to the project this file belongs to.`, the same
when you may not read the file, without saying whether it exists); with it, **200** (`Cache-Control: private`).
The cookie is `HttpOnly`, `Secure`, `SameSite=Lax`, and is scoped to the project, so it opens that
project's files only. It lasts one hour and ends when
its sign-in ends. Ask again when `expires_in` has run out, or on a 403; `clearFileAccess` drops it at
sign-out. In a browser, call `issueFileAccess` with `credentials: 'include'` and then use the links in `<img>` and
`<a>` as before. Room files (`{host}/api_v3/uploads/...`) pass through the same gate. A script that
would rather not keep a cookie can fetch a file with `downloadFile` and `path=uploads/...`: it
needs only the session, and answers the file as an attachment.
