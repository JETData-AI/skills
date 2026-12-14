# jet-api-v3: On a Gen7 server: what behaves differently

> Part of the `jet-api-v3` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## On a Gen7 server

A JET server runs one of two engines, JET 6.1 or Gen7 (`/jet-start` → Version check). A Gen7 server
accepts everything above and adds a second set of methods on the same endpoint
(`POST {host}/api_v3/api.php`, the same `project` and `session_key`). It also behaves differently in
some places this skill describes for JET 6.1. This section was checked on a Gen7 server on 9 Nov 2026
(engine extension **1.51.0**); what was not exercised is marked. The extension gains methods from one build to the next, so read `ext_version` rather than assuming this skill lists everything.

**Ask the server what it has.** `getApiInfo` answers on Gen7 and not on JET 6.1:

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=getApiInfo" -F "project=myproject" -F "session_key=$SK"
```
```json
{ "status": "success", "api_version": "6.1.5", "ext_version": "1.51.0",
  "ext_methods": ["getUsers", "queryRecords", "startJob", "..."],
  "core_methods": ["authenticate", "getRecords", "..."], "core_methods_source": "core",
  "server_time": 1794189078, "server_timezone": "Asia/Singapore",
  "session_lifetime_seconds": 7200, "session_max_age_seconds": 43200 }
```

`api_version` can read `6.1.5` on both engines, so go by `ext_version` and `ext_methods`. Look a
method up in `ext_methods` before you call it: the list grows from one extension version to the next.
On JET 6.1 every method in this section answers `"Invalid or missing method parameter"`.

### What behaves differently

| Topic | JET 6.1 server | Gen7 server |
|---|---|---|
| Listing the methods | An unknown method's reply carries `available_methods` | The reply has no list. `getApiInfo` (needs a session) answers `core_methods` and `ext_methods`. The reply starts with `"Invalid or missing method parameter"`, then names the method (`": <name> is not a method on this server. getApiInfo lists the methods."`) or says `": method is required. ..."` when none was sent: match the start. A method that was renamed or removed says so instead, with what replaced it and since which extension version (`": setSiteName was renamed to setProjectName in extension 1.91.0 (its parameter site_name is now project_name). Call setProjectName instead. getApiInfo lists the methods."`), and adds `code` (`method_renamed` or `method_removed`), `method`, `replaced_by` (null when nothing replaces it) and `since` (`{"ext_version": "1.91.0", "date": "2026-11-20"}`, compare with `getApiInfo`'s `ext_version`): read `replaced_by` and call that method |
| An id that does not exist | Some deletes and reads answer success, or an empty list | `"<thing> not found"` (`"Form not found"`, `"Automation not found"`, `"User not found"`, ...) with `"code":"not_found"` on every such answer: check the code, not the words. A form that is Archived or in the Trash still counts as there. A method that takes a list of ids still answers success, says `"Nothing was deleted"` or `"2 of 3 deleted"`, and names each id it did not find under `warnings` as `{"field":"ids","what":"<id> not found","code":"not_found","id":<id>}`. `deleteResourceFiles` does the same since engine extension 1.100.2 (24 Nov 2026; before, `"0 file(s) deleted successfully"`): `field` is the parameter you sent (`id_files` or `file_ids`), each id counts once, and an item that is not a whole number (`12abc`) deletes nothing and is named there too, with `id` as text; `deleted_count` is unchanged |
| An item in a list of ids that is not a whole number, such as `12abc`, `12.5` or a JSON list `[12,13]` (engine extension 1.104.1 or later, 25 Nov 2026) | Read as the number it starts with: `12abc` is 12. A JSON list is cut at the comma | `deleteNotification`, `deletePublicAccessLink`, `deleteDashboardItem`, `deleteReport`, `deleteTriggers` and `cancelScheduledJob` do nothing for it and name it under `warnings` as `{"field":"ids","what":"12abc not found","code":"not_found","id":"12abc"}`; it counts in `"2 of 3 deleted"`, and a list with nothing usable in it answers success, `"Nothing was deleted"`. `updateRecords` (`id_rows`), `copyTriggers` and `setTriggersOrder` refuse the list and change nothing: `"id_rows must contain only positive integer ids"`, as `deleteRecords` and `purgeRecords` do. Send whole numbers with commas |
| A required id that is empty or 0 (engine extension 1.102.1 or later, 25 Nov 2026) | Counts as sent: `"Form not found"`, or for a regular user the no-permission text | Not sent, empty or only spaces: `"<name> is required"`; 0: `"<name> must be a positive integer"`, without a `code`, before any permission. An optional id that is empty counts as not sent |
| A malformed id (`abc`, a list) with no session or one that does not hold (1.102.1 or later) | Answered about the session or the id, by method | The session first (`"Session key is required"`, `"Invalid session key"`); with a session that holds, `"<name> must be a positive integer"` or `"<name> must be a single value"` |
| A record method (`getRecords`, `createRecord`, ...) with a session that does not hold and no `id_form` | `"id_form is required"` | The session is refused first (`"Invalid session key"`, `"Session timeout"`, ...) |
| A site that is being moved to another server, or has moved | Nothing of the kind | Every call, reads included, answers `{"status":"error","code":"site_moving","site_state":"moving","message":"Site migration is in progress. Contact your site administrator for more information."}` (after the move: `code` `site_moved`, "This site has moved. Contact your site administrator for more information."); only `logout` is still answered. The message comes in the language of `lang=` (en, zh, ja, id), else the session's, else `Accept-Language`. Keys already issued do not help: sign-ins are refused too. Show the message, stop retrying, and ask the site administrator for the new address (checked 11 Nov 2026, extension 1.57.0) |
| A site that accepts connections only from approved networks (Admin > Security, off by default) | Nothing of the kind | From an address outside an enforcing list every call answers HTTP 403 `{"status":"error","code":"net_refused","message":"This site accepts connections only from approved networks. Contact your site administrator for more information."}`, sign-in and `logout` included, before any password is read (a refused sign-in counts no lock-out). At the level "approved network or trusted device" a call from outside passes only with a session bound to a trusted device: `authenticate` from outside then needs the device proof (`device_uid`, `challenge_id`, `challenge`, `device_signature`, the challenge from `getDeviceChallenge`) and otherwise answers `net_device_needed` with a `reason` (`no_device`, `unknown_device`, ...); no device can be enrolled from outside. Excused (service) accounts pass from any address. Share links (`getPublicForm`, `submitPublicForm` without a session) are not checked. `getSecurityPolicy` answers `your_address`: the address the server sees for you. A script on a server whose address is not listed: ask the site admin to add it, or to excuse its account. Since 15 Nov 2026 the other sign-ins work from outside on a trusted device too, with the same four proof parameters: the SSO return (`ssoLogin` `action=callback`), the forced password change (`changeExpiredPassword`) and the passkey sign-in (`passkeySignIn`, where the device's challenge travels as `device_challenge_id` and `device_challenge`, because `challenge_id` and `challenge` are the passkey's own); without a trusted device's `device_uid` they answer `net_device_needed` (403) at once, with another person's device `net_device_needed` with `reason: unknown_device`. A proof is good once: a second call with the same challenge answers `reason: challenge_used`. What a sign-in page asks before anyone is known (`getSignInProviders`, `ssoLogin` `action=start`, `passkeySignInOptions`) is answered from outside only with a trusted device's proof in the same four parameters (send the call plain first; when it answers `net_device_needed`, get a challenge and send it again with the proof), and `getSecurityPolicy` without a session only with a live `change_token` |
| How long a session lasts | About 30 minutes idle | A key is good for 2 hours; `renewSession` swaps it for a fresh one, for up to 12 hours after sign-in |
| `session_key` in the address (URL), on a GET or a POST | Accepted without a word | Still accepted for now, but the answer carries the header `Warning: 299` and, in a JSON answer, a first member `session_key_warning` saying to send the key in the body of a POST. Each such call is counted per site, method and account so the server owner can see who still does it; it will be refused later, site by site. A download is never altered (the header still warns). Send the key in the body. Checked on a Gen7 server (12 Nov 2026) |
| Parameters in a JSON body (`Content-Type: application/json`) | Not read; the answer only says a parameter is missing | Not read either, but the answer says so (engine extension 1.100.1 or later, 24 Nov 2026): the message keeps its first words (`"Project is required"`, `"id_form is required"`, `"No field values provided"`, ...), then says that the request has a JSON body, that parameters are not read from it, and to send them as form data (multipart/form-data or application/x-www-form-urlencoded) or in the URL, with `session_key` and any key or password only in the form data. It carries `"code":"parameters_in_json_body"` (an answer that already has a code keeps it): check the code, then send the same call as form data. Only the rows of `createRecordsBatch` (`records`), `createSubformRecordsBatch` (`records`) and `importRecords` (`rows`) are read from a JSON body, with the other parameters in the URL. `getApiInfo` answers the same as `request_format` (`parameters_from`, `content_types`, `json_body_rows`, `note`). An answer that is not about a missing parameter is unchanged: a method that answers `"<thing> not found"` when its id is not sent still does, and a `createRecord` whose form needs no value still saves an empty record |
| `createRecordsBatch` | `records` only from a raw JSON body, so the other parameters go in the address | Also takes `records` as a form field holding the JSON array (FormData), so the whole call goes in the body; a JSON body is still read first. Checked on a Gen7 server (12 Nov 2026) |
| Field rules on a save (Required, No duplicates, Max length, Min length) | Stored, not applied to API writes | Applied on every session-API save. No duplicates tells upper and lower case apart (`R4` and `r4` are both accepted). A refusal is `{"status":"error","message":"Validation failed","errors":[...]}` |
| A key that matches no field | Dropped without a word | The save succeeds and names it under `warnings` |
| Markup in a value | Cleaned without a word | Only markup is removed (plain text is stored as typed), and the save says so under `warnings` |
| A file refused in a file field | Check the stored value after the save | The whole save fails: `status: error`, the reason, and `refused_files: [{field, file, reason}]` |
| Uploaded file links | Fetched by the link alone | Served only to a signed-in user of the site (**the file gate**, below) |
| `createRecord` / `updateRecord` in record history | No history row | One row each, read with `getRecordHistory` |
| `deleteRecord` | Final | Final as well. `deleteRecords` is the one that moves records to the Trash |
| `searchAndDeleteSubformRecords` with no usable filter | Removes every subform row, so pre-flight the filter | Refused: at least one `Form_<field>` / `Subform_<field>` filter or `id_record` is required, and a filter that names no field is refused, not skipped |
| Auto number field, first record of a new form | Gets 2 through the session API | Gets 1 |
| An Owner (person) value on a save | The first active account with that name becomes the owner, on every save that sends the value, changed or not | A new record without one belongs to its creator, by account (the creator's own name means the creator). The owner changes only when the value changes, and only to the one active person with that name; a name two active people share is refused: `Owner unclear for field '<field>': more than one active person is named '<name>'...` (see **People, names and owners** ([gen7-more-methods.md](gen7-more-methods.md))) |
| A Person or Owner (person) value sent back unchanged | Refused when it no longer names an active person (`Invalid user name ...`) | Accepted: a value equal to what every record the save writes to holds passes, whoever it names now |
| Signing in | Password, then a session | The same by default. A site may switch on **registered devices** (only registered devices sign in) and **trusted devices** (a trusted device skips the code): see below |

**What a refused or annotated save looks like** (one form with `Title` required, `Code` no duplicates,
`Short` at most 5 characters):

```json
{ "status": "error", "message": "Validation failed", "errors": ["A value is required for field 'Title'"] }
{ "status": "error", "message": "Validation failed", "errors": ["Too long for field 'Short': 10 characters, the limit is 5"] }
{ "status": "error", "message": "Validation failed", "errors": ["Another record already has this value for field 'Code'"] }
{ "status": "success", "message": "Record added successfully", "id_row": 1,
  "warnings": [ { "field": "Bogus_Field", "what": "ignored: not a field you can change on this form" } ] }
{ "status": "success", "message": "Record added successfully", "id_row": 2,
  "warnings": [ { "field": "Title", "what": "unsafe markup removed" } ] }
```

- An update may leave a required field out, but not send it blank. Read-only is not enforced by the
  server. In a batch, the refused row is named and the others save.
- The rules are **not** applied to static-key (V2) writes: an `addRecord` without the required field
  was stored. Validate in your own code on that path.
- `warnings` appears only when there is something to say, so treat a save with `warnings` as "saved,
  but read this". The same wording covers a misspelt key, the wrong case (`title` for `Title`) and a
  field the caller may not change, so it never reveals that a hidden field exists.

**Registered devices, trusted devices and passkeys.** All are site settings, off unless an admin turns them on.
Since 15 Nov 2026 (api_ext 1.75.0) what was one setting, trusted devices in three levels, is two settings:

- **Registered devices** (`td_registered`): only a device registered for a person signs in as that person.
  `authenticate` with a correct password from a device the site does not know answers
  `code: "device_needed"` with an `enrol_token` and the way (`mode`: `self_register` = a code emailed to
  the person, `admin_approval`), and **no session**: a script cannot register a device. An integration signs
  in with an account a site admin has excused (`setDeviceExempt` in `/jet-api-v3-admin`).
- **Trusted devices** (`td_trust`, `td_trust_days`, default 30): a device the person trusted is not asked for
  the second step until that many days after it was last trusted. It never decides who may sign in. A sign-in
  that sends the device proof (`device_uid`, `challenge_id`, `challenge`, `device_signature`) from a trusted
  device answers `second_step: "passed"`, `second_step_method: "device"`; on a known device that is not
  trusted (never trusted, trust ended, period over) the code is asked and the answer carries
  `trusted_device: true`, `device_trusted_until: 0`. A script that sends no proof is always asked.

`listMyDevices` answers `td_registered`, `td_trust`, `td_trust_days` and, per device, `registered` (false for an
entry made with the password only) and `trusted_until` (a time, or 0). `endDeviceTrust` (`id_device`, or none
for the device the session is bound to) ends trust on an entry of the caller: the entry stays, nobody is signed
out, the code is asked at the next sign-in. The older answer fields `mode`, `level`, `skip_2fa` and
`can_trust_here` are still answered, derived from the two settings. A second-step reset and a password reset
end trust on all the person's devices and keep the entries; the sessions bound to those entries end.

From outside a site's approved networks at the level "approved network or registered device" (the stored
name is still `networks_or_device`) a registered device signs in with its proof. Since 15 Nov 2026 a password
sign-in on any other device answers `device_needed` with an `enrol_token` and `outside: true` (before:
`net_device_needed`), whether Registered devices is on or off, and `enrolDevice`, `confirmDeviceCode` and
`getDeviceEnrolmentStatus` pass from outside when they carry that token. Everything else from outside without
a registered device still answers `net_device_needed` (403); its message now says "registered device".

Passkeys add a sign-in without a password for people; they change nothing for a script. Described from the
engine's contract and the probes of 15 Nov 2026 (`policy-regdev.mjs`, `policy-networks-device.mjs`).
