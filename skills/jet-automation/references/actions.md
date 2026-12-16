# jet-automation: Actions: the catalogue

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Actions: the catalogue

A trigger holds up to **10** actions, run in order. Each action has a **type** (the token in `action_type`) and a **payload** (the string in `action`). Payloads support the template variables listed in [SKILL.md](../SKILL.md) (Template variables).

Match `action_type` against `getActionTypes` on your project: it returns the canonical action set. Tokens are camelCase and case-sensitive (e.g. `setCurrentEventValues`, not `SetCurrentEventValues`). `action_type` is validated on save: a value outside that set is rejected with an error listing the valid values, so a typo is caught immediately rather than stored.

### setCurrentEventValues: set a field on the triggering record (most common action)
```
TargetField='value'
```
Example: `Status='Approved'`  ·  Set several fields with `;` between them (`Status='Approved';Total={Qty}*{Price}`) or with several `setCurrentEventValues` actions. Quote text; numbers and formulas are bare.

> **The target field is written without braces.** `Status='Approved'` sets Status. Braces read a
> value, so they belong on the right side only: `Total={Qty}*{Price}` stores the product.

### newRecord: create a record in a target form
```
formID=TARGET_FORM_ID SET Field1='value1';Field2='value2';Field3=number
```
Example: `formID=101 SET Title='{Title}';Status='Open';Quantity={Quantity}`
Multiple assignments separated by `;`. Values may be `'...'`, `"..."`, or bare numbers.

### updateRecord: update matching records in a target form (supports computed values)
```
formID=TARGET_FORM_ID;MatchField='{value}' SET TargetField=expression
```
Example with a lookup in another form (`[[ ... GET field.last ]]`). **A lookup works only on saves made through the static-key API (V2).** On a session-API save, which the Gen7 screens and custom pages use, the step fails, changes nothing and is logged as `failed =>`. On those saves, read the value in your own code and write the result with `updateRecord`. The V2-only example:
```
formID=100;ProductName='{ProductName}' SET StockQty=([[formID=100;ProductName='{ProductName}' GET StockQty.last]]+{Quantity})
```

### updateRecordAll: "Auto Update existing record (All fields)"
The JET UI automation editor writes this step as a match clause without `SET`:
```
formID=TARGET_FORM_ID;MatchField='{value}'
```
To set specific fields of the matching records, use `updateRecord` with an explicit `SET`.

### copyRecord: copy the current record into a target form (fields matched by name)
```
formID=TARGET_FORM_ID
```

### copyAllRecords: copy all records of the current form into a target form
```
formID=TARGET_FORM_ID
```

### moveRecord: move the current record into a target form
```
formID=TARGET_FORM_ID
```

### moveAllRecords: move all records of the current form into a target form
Moves every record of the current form into the target form, not only the triggering record. Same `formID` payload shape as `moveRecord`.
```
formID=TARGET_FORM_ID
```

### deleteRecord: conditional delete of matching records in a target form
```
formID=TARGET_FORM_ID;MatchField='{value}'
```
Example: `formID=101;OrderNo='{OrderNo}'`

> **Always include a match rule.** This is a criteria-based delete. A payload that names only the form
> (`formID=101`) is refused (`A deleteRecord action needs at least one match rule (Field=value) so it never deletes every record; use deleteAllRecords to empty a form.`).
>
> Check that each match field exists on the target form. `testTrigger` shows the exact match count before
> anything runs.

### deleteAllRecords: "Auto Delete All Records in this form"
The JET UI automation editor asks for a form and writes:
```
formID=TARGET_FORM_ID
```
To delete the records that match a clause, use `deleteRecord`.

- On a session-API save the step queues a **background delete job** for the form it names, with exact progress and a Cancel, and the save answers at once. When the step names its own form, the record that started the automation is kept. Run history carries the job: `run => formID=43 (queued: job 35, 4 records in form 43)`. Read it with `getJob` (`id=35` → `state`, `done_units`, `total_units`, `result.deleted`) and stop it with `cancelJob` (`id=35`); what was already deleted stays deleted. On a form UI or static-key API save the step deletes the form's other records and keeps the record being saved.

### deleteCurrentRecord: delete the record that fired the trigger
```
yes
```

### sendEmail: email a recipient
```
recipient###body###subject###sender name
```
Example: `ops@example.com###Order {OrderNo} needs review###Review required###JET Automations`  (four slots separated by `###`; the body comes before the subject).
`{FieldName}` works in the body and the subject. Requires SMTP configured for the project. Set the recipient to a fixed address rather than a field end users can edit, and refuse `###` in any field the email uses.

**Choose the mail server per step.** A project admin can keep several SMTP servers under Admin > Email servers (`getMailServers` lists them with their `id`). A fifth slot `server=<id>` sends that step's email through one of them instead of the project's own email settings:
```
ops@example.com###Order {OrderNo} needs review###Review required###JET Automations###server=3
```
The dry run reports the choice as `mail_server` (`0` = the project's own email settings).

### sendNotification: push notification to a JET app user
```
user@example.com###Message text (may include {FieldName})
```
Example: `user@example.com###New order received: {OrderNo}`  (separator is `###`).

### httpRequest (GET): call an external URL; values passed as query params
```
https://your-server.example.com/endpoint?paramA={Field1}&paramB={Field2}
```
Field values are URL-encoded automatically on substitution. `{id_record}` is available.

### httpRequestPOST: POST to an external URL
```
https://your-server.example.com/endpoint?paramA={Field1}&id_record={id_record}
```
> **POST sends what you write after `?` as the request body** (`application/x-www-form-urlencoded`), and the URL goes out without it. For a JSON, XML or plain-text body, start that part with `[JSON]`, `[XML]` or `[TEXT]` ([action-formats.md](action-formats.md)) and check what would be sent with `testTrigger` first. Keep secrets out of the URL: the action string is stored in the trigger config and is readable by project admins (`getTriggers`, `exportTriggers`).

**Keys go in as placeholders.** A key saved under System settings → API keys (name, value, allowed
hosts) is written into a request action as `{{KEY:NAME}}`. The engine puts the value in as the
request leaves, only when the request's host is on the key's allowed-hosts list, and run history
stores `[[JETKEY:NAME]]`, never the value. Example, in an
`httpRequestPOST` step, so the key travels in the body and not in the address:
```
https://api.example.com/v1/notify?rec={id_record}&token={{KEY:NOTIFY_TOKEN}}
```
The key store has admin API methods (`getSecretKeys`, `saveSecretKey`, `deleteSecretKey`). Every history row passes through the same redaction, failed
rows included, and the dry run shows keys as `[[JETKEY:NAME]]` too.

### runMySQL: run a SQL statement on an external MySQL database
```
host###db_user###db_password###database###SQL statement
```
Example: `db.your-company.example###DB_USER###DB_PASSWORD###target_db###INSERT INTO target_db.queue (record_id) VALUES ({id_record})`
> The database password is stored in the automation, where every project admin can read it. **Pass only `{id_record}` into the SQL, never a value that people type.** Use a database account that may do this one thing, and restrict who can author this action. Does not run on session-API saves.

### Other integration actions
Some projects add integration-specific actions (e.g. payment-gateway, voucher). Configured per integration; consult that integration's docs.

## Action types that are not available

Only the values `getActionTypes` returns can be saved. `showPopup`, `runMSSQL`, `runORACLE`, `addHTML`, `addJS`, `addCSS`, `runGlobalTrigger` and SMS actions are not part of Gen7: `createTrigger` answers `Invalid action_type` with the valid values. To tell a person something, use `sendNotification` or `sendEmail`; for another service, use a request step.
