# jet-api-v2: On a Gen7 server: what a key may do, and the checks on a write

> Part of the `jet-api-v2` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

On a Gen7 server a V2 call is no longer "the key matches, so anything goes". Since the last days of
November 2026 a form's key can be limited, a write is checked the way the session API checks it, a
search must name real fields, and a delete can be undone. None of this exists on JET 6.1.

Written from the engine source and checked on a Gen7 server on 30 Nov 2026 (engine extension
1.126.0), with a form made for the check. Every quoted message is the server's own text. What is
marked ○ was not exercised. A server whose `getApiInfo` (session API) answers `ext_version` 1.120.0
or later has all of it; a Gen7 server on an older engine has none of it.

A refusal described here answers **JSON** with `"status": "error"`. Only a wrong key, a wrong form id
or a missing `project` still answers the plain text `error`, on a form in the Trash too.

**The XML variant.** On the Gen7 server this was checked on, `jetapixml.php` is not served from
outside: every call answers HTTP 403 before any key is read. Use `jetapi.php`, and ask the server's
admin if an integration needs the XML variant.

## What a key may do

A project admin gives a form's key up to four rights, an optional end date and a name (the form's API
key dialog, or `regenerateFormApiKey` and `updateFormApiKey` with an admin session:
[`/jet-api-v3-admin`](../../jet-api-v3-admin/SKILL.md) → On Gen7 → A form's API V2 key). A key made
before key settings existed keeps all four rights and no end date until an admin changes them. A V2
caller cannot read its own key's rights: ask the admin, or read the refusal.

| Right | The methods it opens |
|---|---|
| `view` | `getRecords`, `search`, `getSubRecords` |
| `add` | `addRecord`, `addRecordsBatch`, `addSubRecord`, `addSubRecordsBatch` |
| `edit` | `updateRecord`, `searchUpdate`, `searchUpdateSubRecords` |
| `delete` | `deleteRecord`, `searchAndDelete`, `searchAndDeleteChildRecords` |

Any other method needs all four rights.

| `code` | When | The answer also holds |
|---|---|---|
| `key_not_allowed` | The key lacks the right the call needs: `This API key may not read records in this form. A project admin can change what it may do in the form's API key dialog.` (`read`, `add`, `change` or `delete`) | `needs`: `view`, `add`, `edit` or `delete` |
| `key_ended` | The key is past its end date: `This API key ended on 4 Dec 2026 and no longer works. A project admin can give it a new end date in the form's API key dialog.` | `ended_at` |
| `form_in_trash` | The form is in the Trash: `This form is in the Trash, so its API key is not accepted. Restore the form to use the key again.` Every call is refused, reads included, until the form is restored; the key then works as before. The same for the form above a subform, and for the subform a sub-record call reaches (○). An archived form is not in the Trash: its key keeps working (○) | `id_form`, when it is another form than the one called |
| `key_unchecked` ○ | The key could not be checked just now: `This API key could not be checked just now. Try again in a moment.` | |
| `bad_field_name` | A parameter name holds a quote, a backslash, a backtick or a control character: `A field name may not hold a quote, a backslash, a backtick or a control character.` | |

A method that is not one of the thirteen, with a key that lacks any right, answers
`This API key may not use the method <name>.`

`key_not_allowed` is also the answer when what was **sent** needs a right the key lacks, whatever the
method:

- `id_record` naming a record, in a method that adds, needs `edit` (it changes that record).
- `id_record` of 0 or empty in `searchUpdate` needs `add` (it makes a record).
- `deleteRecord`, `moveRecord` or `ignoreAddingRecord` among the values need `delete`.
- `moveFromID` and `moveToID` are refused for every key: a form's key reaches only that form and its
  own subforms.
- `child_form_id` must be a subform of the form the key belongs to:
  `child_form_id 57 is not a subform of this form. A form's key reaches only that form and its own subforms.`

**Do not retry a refusal with a `code`.** Nothing about the call will change until an admin changes
the key or restores the form, except `key_unchecked`, which is worth one more try.

## The checks on a write

Every V2 call that writes values runs, before anything is written:

1. the value check of each field type (an email that is not an email, a date that is not a date),
2. the field rules: Required, Max length, Fewest characters, Input mask, Locked,
3. No duplicates,
4. a Link to a record value (engine extension 1.172.0 or later): a value that is new or changed must be the
   number of a record that is in the linked form now. Refused as the others are:
   `"No record 999 in the linked form for field 'Customer'. Choose a record that is in that form now"`.

These are the checks the session API runs, in the same words. A refused write stores nothing:

```json
{ "status": "error", "message": "Validation failed",
  "errors": ["Another record already has this value for field 'Email'"] }
```

- `errors` has one line for each field and rule that failed. Others seen in the check:
  `A value is required for field 'Name'`, `Invalid email format for field 'Email'`,
  `Too long for field 'Code': 8 characters, the limit is 5`.
- In `addRecordsBatch` the other records are still saved, and the refused one is listed by its
  position, counted from 1:
  `{"status":"partial","summary":{"total":3,"successful":2,"failed":1},"row_ids":[3,4],"errors":["Record 2: Another record already has this value for field 'Email'"],"failed_records":[{"position":2,"errors":["Another record already has this value for field 'Email'"]}]}`.
  `addSubRecordsBatch` answers the same way, with `parent_id` in each failed record (○).
- A change that sends back the value a record already holds passes, and records stored before the
  checks existed are left as they are.
- ○ On a form that shows each record only to its owner, or only to its owner group, a new record must
  name its owner in the field `owner` (one active person, or one or more permission groups), and a
  change may not empty it. This is refused the same way, as `Validation failed` with the reason.

So on Gen7, validate before you send to give the person a good message, not because the server will
store anything: it will not.

**Default values (engine extension 1.171.0 or later).** A call that adds a record (`addRecord`,
`addRecordsBatch`, and ○ `addSubRecord`, `addSubRecordsBatch`) gets the default of every field it leaves out. A
field sent empty stays empty, unless the field is Locked or only some groups may change it: a form's key is
nobody, so it gets the default there too. A default that no longer passes the field's checks is not filled in,
and the success answer names it under `warnings` with `"code": "default_skipped"`. Calls that change a record
fill nothing.

## Search filters must be real fields

`searchUpdate`, `searchAndDelete` and `addSubRecord` need at least one `S_` filter, and
`searchAndDeleteChildRecords` and `searchUpdateSubRecords` at least one `P_` filter.
`addSubRecordsBatch` needs each record to name its parent (`S_` inside the record) or a `P_` filter in
the address (see [sub-records.md](sub-records.md)). Every such name must be `ROW_ID` (in
capitals), a field of the form, or a field's name followed by `_label`. `searchUpdateSubRecords` checks
its `C_` names and its `parent_field` the same way, against the subform's fields (1.139.1). Otherwise
nothing is found and nothing is changed:

```json
{ "status": "error", "message": "Field 'Stauts' does not exist in this form (S_Stauts). Nothing was changed." }
```

| Sent | Answer |
|---|---|
| `searchUpdate` with no `S_` filter | `No search criteria provided. At least one S_ field is required.` |
| `searchAndDelete` with no `S_` filter | `At least one S_<field> filter is required. Deleting all records is not allowed.` |
| `searchAndDeleteChildRecords` with no `P_` filter | `At least one P_<field> filter is required to pick the parent records. Deleting the subform rows of every record is not allowed.` |
| `addSubRecord` with no `S_` filter (1.132.0) | `At least one S_<field> filter (or S_ROW_ID) is required to pick the parent record. Adding the sub-record under every record of the form is not allowed. Nothing was written.` |
| `searchUpdateSubRecords` with no `P_` filter (1.132.0) | `At least one P_<field> filter (or P_ROW_ID) is required to pick the parent records. Changing the subform rows of every record is not allowed. Nothing was changed.` |
| `searchUpdateSubRecords` with a `C_` name that is not a field of the subform (1.139.1) | `Field 'Itme' does not exist in the subform (C_Itme). Nothing was changed.` |
| `addSubRecordsBatch` where no record names a parent and there is no `P_` filter (1.132.0) | `No record names its parent record. Put S_ROW_ID (or S_<field>) in each record, or a P_<field> filter in the address for the records that name none. Adding the records under every record of the form is not allowed. Nothing was written.` |
| A filter value sent as a list (`S_Status[]`) | `A filter value may not be a list (S_Status[]). Nothing was changed.` |

This rule is Gen7's. On JET 6.1 see Errors in [SKILL.md](../SKILL.md), and keep narrowing with
`S_ROW_ID` there.

## A delete goes to Deleted records

A record deleted with a key (`deleteRecord`, `searchAndDelete`, `searchAndDeleteChildRecords`, or
`deleteRecord`, `moveRecord` or `ignoreAddingRecord` among the values of a write) goes to the
project's Deleted records with its subform rows, where an admin can restore it. The form's delete
automations run, and the Audit log gets a line, as for a delete in the Gen7 screens.

- A record in Deleted records has left the list for the key too: reads do not return it, and a
  change of it is refused (`Record with 2 does not exist.`).
- `deleteRecord` answers `{"status":"success"}` and `searchAndDelete`
  `{"status":"success","records_deleted":1}`.
- A write that carries `deleteRecord` among its values answers as a normal write
  (`{"status":"success","row_id":8,"version":"3"}`); the record it made is in Deleted records.
- ○ When some records could not be deleted (a delete automation failed), the answer is
  `"status": "partial"` (or `error` when none was) with `records_deleted`,
  `summary {total, deleted, failed}` and `errors`.
