# jet-automation: Actions: the catalogue

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Actions: the catalogue

A trigger holds up to **10** actions, run in order. Each action has a **type** (the token in `action_type`) and a **payload** (the string in `action`). Payloads support the template variables above.

Match `action_type` against `getActionTypes` on your project: it returns the canonical action set. Tokens are camelCase and case-sensitive (e.g. `setCurrentEventValues`, not `SetCurrentEventValues`). `action_type` is validated on save: a value outside that set is rejected with an error listing the valid values, so a typo is caught immediately rather than stored.

### setCurrentEventValues: set a field on the triggering record (most common action)
```
TargetField='value'
```
Example: `Status='Approved'`  ·  Set several fields with `;` between them (`Status='Approved';Total={Qty}*{Price}`) or with several `setCurrentEventValues` actions. Quote text; numbers and formulas are bare.

> **The target field is written without braces.** `Status='Approved'` sets Status. `{Status}='Approved'`
> is accepted on save but sets nothing: the engine replaces `{Status}` with the current value first, so
> the assignment lands on a field named after that value. Verified on 6.1.5 (`R8={Qty}*{Price}` stored
> 200; `{R8}=...` stored nothing).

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
Example (cross-form lookup via `[[ ... GET field.last ]]`):
```
formID=100;ProductName='{ProductName}' SET StockQty=([[formID=100;ProductName='{ProductName}' GET StockQty.last]]+{Quantity})
```
**Gen7: a session-API save does not work out a lookup.** A step that holds one writes nothing there, and run history says why (`failed => ... (nothing was written: the step holds a lookup ([[formID=... GET ...]]), and lookups are worked out only on saves through API V2)`). In a session-API flow, read the value in your page or script and send it with the write.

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

### copyAllRecords: copy ALL records of the current form into a target form
```
formID=TARGET_FORM_ID
```

### moveRecord: move the current record into a target form
```
formID=TARGET_FORM_ID
```

### moveAllRecords: move ALL records of the current form into a target form
Moves every record of the current form into the target form, not only the triggering record. Same `formID` payload shape as `moveRecord`.
```
formID=TARGET_FORM_ID
```

### deleteRecord: conditional delete of matching records in a target form
```
formID=TARGET_FORM_ID;MatchField='{value}'
```
Example: `formID=101;OrderNo='{OrderNo}'`

> **Always include a match rule.** This is a criteria-based delete, and the two engines treat a payload
> that names only the form (`formID=101`) very differently:
>
> - **JET 6.1** accepts it on save, and when it runs it **deletes every record of that form**. Run history shows an ordinary `run =>` row.
> - **Gen7** refuses it on save (`A deleteRecord action needs at least one match rule (Field=value) so it never deletes every record; use deleteAllRecords to empty a form.`) and, for one stored before the check existed, at run time: nothing is deleted and run history says it was refused.
>
> On both engines a match rule naming a field the target form does not have matches nothing, and the
> step is a no-op that still logs as a run. On Gen7, `testTrigger` shows the exact match count before
> anything runs.

### deleteAllRecords: "Auto Delete All Records in this form"
The JET UI automation editor asks for a form and writes:
```
formID=TARGET_FORM_ID
```
To delete the records that match a clause, use `deleteRecord`.

- **Gen7:** on a session-API save the step queues a **background delete job** for the form it names, with exact progress and a Cancel, and the save answers at once. When the step names its own form, the record that started the automation is kept. Run history carries the job: `run => formID=43 (queued: job 35, 4 records in form 43)`. Read it with `getJob` (`id=35` → `state`, `done_units`, `total_units`, `result.deleted`) and stop it with `cancelJob` (`id=35`); what was already deleted stays deleted. On a form UI or static-key API save the step deletes the form's other records and keeps the record being saved. Verified on Gen7: 4 of 4 deleted by the job, the triggering record left.
- **JET 6.1:** avoid this step. On a session-API save it deletes nothing while run history says `run =>`. On a static-key API write it deletes every record of the named form. On a form UI save it also deletes the record being saved.

### deleteCurrentRecord: delete the record that fired the trigger
```
yes
```

### sendEmail: email a recipient
```
recipient###body###subject###sender name
```
Example: `ops@example.com###Order {OrderNo} needs review###Review required###JET Automations`  (four slots separated by `###`; the body comes before the subject).
`{FieldName}` works in the body and the subject. Requires SMTP configured for the project. Set the recipient to a fixed address rather than a field end users can edit: a value containing `###` shifts the slots that follow it.

**Gen7: choose the mail server per step.** A site admin can keep several SMTP servers under Admin > Email servers (`getMailServers` lists them with their `id`). A fifth slot `server=<id>` sends that step's email through one of them instead of the site's own email settings:
```
ops@example.com###Order {OrderNo} needs review###Review required###JET Automations###server=3
```
The dry run reports the choice as `mail_server` (`0` = the site's own email settings).

### sendNotification: push notification to a JET app user
```
user@example.com###Message text (may include {FieldName})
```
Example: `user@example.com###New order received: {OrderNo}`  (separator is `###`).

**Gen7: a title, a description and a button.** The action may also be a JSON object:
```
{"to": "user@example.com", "title": "Order {OrderNo} needs review", "description": "{Customer}, {Total}.", "button": {"open": "record", "label": "Open order"}}
```
`button` is optional. `open` is `record` (the record the automation ran on) or `app` with `id_form` set
to a custom form. `label` holds at most 20 characters. A step that breaks one of these rules is refused
when the automation is saved, and the message names the key (`Step 1 (sendNotification): the key
button.label is 21 characters long; a button text holds at most 20 characters.`).
`getNotifications` then returns `title`, `description` and `button` for each item, the button as
`{label, open, id_form, id_record, can_open, reason}`, with `can_open` for the person reading it.
The `###` text arrives as the `description`, with an empty `title`.

### showPopup: show a popup message in the app
```
Message to display (may include {FieldName})
```
Example: `Record for {CustomerName} added successfully` (plain text: quotes around it are shown in the dialog). Runs on form UI saves only.

### httpRequest (GET): call an external URL; values passed as query params
```
https://your-server.example.com/endpoint?paramA={Field1}&paramB={Field2}
```
Field values are URL-encoded automatically on substitution. `{id_record}` is available.

### httpRequestPOST: POST to an external URL
```
https://your-server.example.com/endpoint?paramA={Field1}&id_record={id_record}
```
> **POST also uses the URL query string**, NOT a JSON body. Keep secrets out of the URL: the action string is stored in the trigger config and is readable by project admins (`getTriggers`, `exportTriggers`).

**Keys go in as placeholders.** A key saved under System settings → API keys (name, value, allowed
hosts) is written into a request action as `{{KEY:NAME}}`. Both engines put the value in as the
request leaves, only when the request's host is on the key's allowed-hosts list, and run history
stores `[[JETKEY:NAME]]`, never the value. Example:
```
https://api.example.com/v1/notify?rec={id_record}&token={{KEY:NOTIFY_TOKEN}}
```
Verified on 6.1.5: eight POST request actions from `createRecord` / `updateRecord` through the
session API all reached the receiver within the save (84 to 153 ms), with the key filled in and the
history row showing only the placeholder. On Gen7 the key store also has admin API methods
(`getSecretKeys`, `saveSecretKey`, `deleteSecretKey`, see **The Ask AI step**), every history row
passes through the same redaction, failed rows included, and the dry run shows keys as
`[[JETKEY:NAME]]` too.

### askAI: fill fields on the triggering record with an AI answer (Gen7)
```
step=AI_STEP_ID
```
Example: `step=7`. The payload names an **AI step**: a saved bundle of which fields go to the model, which fields it fills, the instructions, and the AI profile (service, model and key) to use. The step is made first, with `saveAIStep`; the action only points at it. The step must belong to the automation's own form and cannot be scheduled. The save answers at once and the model call runs as a background job. Full recipe, the save-time refusals and the job methods are under **The Ask AI step (Gen7)** ([ask-ai.md](ask-ai.md)).

`getActionTypes` lists `askAI` on a Gen7 server only. On JET 6.1 the token is refused as an unknown action type.

### runMySQL / runMSSQL / runORACLE: run a SQL statement on an external database
Run a SQL statement against an external MySQL, Microsoft SQL Server, or Oracle database respectively. Same payload shape per engine:
```
host###db_user###db_password###database###SQL statement
```
Example: `localhost###DB_USER###DB_PASSWORD###target_db###INSERT INTO target_db.log (name) VALUES ('{CustomerName}')`
> Powerful and sensitive. Connection credentials live in the trigger config, so restrict who can author this action. Does not run on session-API saves.

### addHTML / addJS / addCSS: inject HTML, JavaScript, or CSS into the form UI
Inject a snippet of HTML, JavaScript, or CSS into the form's UI when the trigger fires. The payload is the snippet to inject. Use for in-app UI tweaks driven by record events; keep snippets self-contained and validate rendering in the form. Form UI saves only.

### runGlobalTrigger: invoke a reusable global trigger action
Invoke a global (reusable) trigger action defined for the project, identified in the payload. Use this to share one action definition across multiple forms instead of duplicating it per trigger.

### Other integration actions
Some projects add integration-specific actions (e.g. payment-gateway, voucher). Configured per integration; consult that integration's docs.

## SMS actions: confirm availability first

SMS delivery is **provider- and deployment-specific**, not part of the standard action catalogue. Depending on the SMS provider wired into a deployment, you may see action tokens such as `sendSMS`, `sendRapidSMS`, or `sendAlibabaSMS`. Before authoring an SMS action, call `getActionTypes` on your target deployment and use only the SMS token it returns. Each variant takes a recipient and a message (message supports `{FieldName}`), requires the provider's credentials to be configured, and can be scheduled. If no SMS token is returned, the deployment has no SMS provider configured: use `sendNotification` or `sendEmail` instead, or have the provider enabled first.
