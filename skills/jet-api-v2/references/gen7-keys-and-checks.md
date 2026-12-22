# jet-api-v2: What a key may do, and the checks on a write

> Part of the `jet-api-v2` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

A V2 call is not "the key matches, so anything goes". A form's key can be limited, a write is checked
the way the session API checks it, a search must name real fields, and a delete can be undone.

These rules are there from engine extension 1.120.0 (session API `getApiInfo` → `ext_version`). Checks
added later name their own version below. Every quoted message is the server's own text. For an item
marked ○, read the result back the first time you rely on it.

A refusal described here answers **JSON** with `"status": "error"`. Only a wrong key, a wrong form id
or a missing `project` answers the plain text `error`, on a form in the Trash too.

**The XML variant.** Use `jetapi.php`. If an integration needs `jetapixml.php`, ask your server's
administrator whether it is open.

## What a key may do

A project admin gives a form's key up to four rights, an optional end date and a name (the form's API
key dialog, or `regenerateFormApiKey` and `updateFormApiKey` with an admin session:
[`/jet-api-v3-admin`](../../jet-api-v3-admin/SKILL.md)). Give
each key only the rights its app uses. A key made before key settings existed holds all four rights
and no end date: narrow it with `updateFormApiKey`. A V2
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

A method that is not one of the methods in the table above, with a key that lacks any right, answers
`This API key may not use the method <name>.`

`key_not_allowed` is also the answer when what was **sent** needs a right the key lacks, whatever the
method:

- `id_record` naming a record, in a method that adds, needs `edit` (it changes that record).
- `id_record` of 0 or empty in `searchUpdate` needs `add` (it makes a record).
- `child_form_id` must be a subform of the form the key belongs to:
  `child_form_id 57 is not a subform of this form. A form's key reaches only that form and its own subforms.`

**Reserved names.** `deleteRecord`, `moveRecord`, `ignoreAddingRecord`, `moveFromID` and `moveToID` are
reserved: do not use them as field names or send them as parameters.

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

- `errors` has one line for each field and rule that failed. Other examples:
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

So validate before you send to give the person a good message, not because the server would store a
bad value: it will not.

**Default values (engine extension 1.171.0 or later).** A call that adds a record (`addRecord`,
`addRecordsBatch`, and ○ `addSubRecord`, `addSubRecordsBatch`) gets the default of every field it leaves out. A
field sent empty stays empty, unless the field is Locked or only some groups may change it: a form's key is
nobody, so it gets the default there too. A default that no longer passes the field's checks is not filled in,
and the success answer names it under `warnings` with `"code": "default_skipped"`. Calls that change a record
fill nothing.

**The fields JET fills itself (engine extension 1.147.0 or later).** The server sets Created by, Last updated by, the created and updated
times, IP and Location, an Auto number and a Unique code. Leave them out: a value sent for one is not
used and is named under `warnings` (in a batch, with the record's `position`):

```json
{ "status": "success", "row_id": 47, "version": "3",
  "warnings": [ { "field": "Created_By", "what": "ignored: not a field you can change on this form" } ] }
```

A Unique code reads `ignored: a unique code is made by JET when the record is created and never changes`.
JET then fills these fields as the session API does: a new record gets Created by `API`, the created times
from the server clock, IP when created from the connection and Location when created empty; a change
fills the updated fields the same way and keeps the created ones.

## A value that holds the word base64

From engine extension 1.191.0, a V2 write stores a value as a file only when it starts with a file type
(`image/png`, or `data:image/png`), then any `;name=value` parts, then `;base64,` and the content, with no space
before `;base64,`. Any other text is stored as it was sent, `data:image/jpeg,base64,...` (a comma in place of
the `;`) included. The 10 MB size check reads values by the same rule.

An earlier engine takes any value with the word `base64` after its first character for a file, whatever the
field's type: the text is replaced by a link to an empty file and the answer is still success. There, send
such text through V3, and on a public V2 form check free-text fields for that word before sending. To send a file, use binary multipart ([records.md](records.md)); a
`data:<type>;base64,` value is the second choice.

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

The rule stops a missing or misspelt filter. It cannot stop a real filter that matches more records
than you meant: count with `search` first, and narrow with `S_ROW_ID` when you mean one record.

## How a filter value is compared

From engine extension 1.192.0, every V2 filter that picks records by a value (in `search`, `getRecords`
and the sub-record methods too; the `S_`, `P_` and `C_` filters and `parent_field`) is compared:

- in a **Number** or **Currency** field (field types `number`, `numeric`, `currency`) as a number:
  `Qty=7` finds 7, 7.0 and 007 alike;
- in **every other field** as exact text: `Code=7` finds only 7, not 007, 7.0 or 7e0. Capitals count, and
  spaces around the value are ignored. An Auto number is text too: `No=12` finds number 12, `No=012` nothing.

`S_ROW_ID` and `P_ROW_ID` are not affected. On an earlier engine two values that both look like numbers match as
numbers in any field, so `searchAndDelete` with `S_Code=7` also deletes the record whose Code is 007: there,
read the records with `search` first and act on `S_ROW_ID`.

## A delete goes to Deleted records

A record deleted with a key (`deleteRecord`, `searchAndDelete`, `searchAndDeleteChildRecords`) goes to the
project's Deleted records with its subform rows, where an admin can restore it. The form's delete
automations run, and the Audit log gets a line, as for a delete in the JET screens.

- A record in Deleted records has left the list for the key too: reads do not return it, and a
  change of it is refused (`Record with 2 does not exist.`).
- `deleteRecord` answers `{"status":"success"}` and `searchAndDelete`
  `{"status":"success","records_deleted":1}`.
- ○ When some records could not be deleted (a delete automation failed), the answer is
  `"status": "partial"` (or `error` when none was) with `records_deleted`,
  `summary {total, deleted, failed}` and `errors`.
