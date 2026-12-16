# jet-automation: Action payload formats

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Trigger action format

`action` content depends on `action_type`. Most common: `setCurrentEventValues`.

### `setCurrentEventValues`

Set field values on the current record (the one that triggered the event).

Format: `Field1='value';Field2={OtherField};Field3={Price}+{Tax}`

- The field on the left of `=` is a bare name: `Status='x'`. `{Status}='x'` writes nothing
- Semicolon `;` separates assignments
- Right-hand side: `{FieldName}` for field reference, `'literal'` for string literal, `+` to combine values: **numeric addition** when both operands are numeric, **string concatenation** otherwise
- Multiple actions: separate with `<!--DELIMITER--><hr>`

**Examples:**

```
# Set Status to 'Reviewed' and Reviewer to current user's name
action=Status='Reviewed';Reviewer='{Created_By}'

# Compute a numeric total: both operands numeric, so + adds
action=Total={Price}+{Tax}

# Join two text fields: non-numeric operands, so + concatenates
action=FullName={FirstName}+{LastName}

# Multi-action via delimiter
action=Status='Pending'<!--DELIMITER--><hr>Owner='{Created_By}'
action_type=setCurrentEventValues<!--DELIMITER--><hr>setCurrentEventValues
action_schedule=now<!--DELIMITER--><hr>now
```

> **Two things to know about the action expression engine:**
>
> 1. **`+` combines values by operand type.** When both operands are numeric it adds (`Total={Price}+{Tax}`); when either is non-numeric it concatenates as text (`FullName={FirstName}+{LastName}`). Leave the parts unquoted: `'{FirstName}'+'{LastName}'` stores the quote marks and the `+`. With fixed text between the values, write one quoted template: `FullName='{FirstName} {LastName}'`. Send a literal `+`; no encoding needed.
>
> 2. **Template variables `{FieldName}` read the current stored value on the triggering record.** A counter pattern like `Score={Score}+1` increments correctly without re-sending `Score` in the write: the engine reads the stored `Score`, adds 1, and stores the result.

### `sendEmail`

Send an email when the trigger fires. The `action` payload is four slots separated by `###`, in this order:

```
recipient###body###subject###sender name
```

| Slot | Holds | `{FieldName}` placeholders |
|---|---|---|
| 1. recipient | The address the email goes to | |
| 2. body | The message text | Supported |
| 3. subject | The subject line | Supported |
| 4. sender name | The name the email is sent under | |
| 5. options (optional) | `server=<id>`: the mail server to send through | |

Keep this order: slot 2 is the body and slot 3 the subject, the reverse of how an email client shows them.

**Example: email the review team when an order is added**
```
action_type=sendEmail
action=ops@example.com###Order {OrderNo} needs review###Review required###JET Automations
action_schedule=now
```

- **Configure SMTP for the project first.** `sendEmail` sends through the project's SMTP settings, or through the mail server slot 5 names.
- **An email can wait for its `action_schedule`.** From engine extension 1.86.0 it does so on every save path, in an automation on `add` or `update`. See **Scheduling** in [how-automations-fire.md](how-automations-fire.md).
- **Set the recipient to a fixed address** rather than a field end users can edit, and refuse `###` in any field the email uses.
- **Confirm delivery in the inbox** after a test write. Trigger history records the send attempt, not the delivery. `testTrigger` shows the recipients, subject and body the step would send before any email goes out.

### `httpRequest` / `httpRequestPOST`

For webhook / external API integration. Action value is a URL with template placeholders that JET substitutes with field values from the triggering record at fire time.

**Format:**
```
https://target-host/path/?param1={field1}&param2={field2}
```

**Template variables:**

| Variable | What it substitutes |
|----------|---------------------|
| `{id_record}` | The `id_row` of the triggering record (template variable is `id_record`, not `id_row`) |
| `{FieldName}` | Value of any user-defined field on the record |
| `{Created_By}` | Creator name (system field) |
| `{Time_Created_Server}`, `{Time_Updated_Server}` | Server timestamps |
| `{owner}`, `{IP_Created}`, etc. | Other system fields |

Field names are case-sensitive and must match exactly as defined via `createFieldMapping`.

**Example: send to webhook on add**
```
action_type=httpRequestPOST
action=https://n8n.example.com/webhook/abc123/?id_record={id_record}&customer={Customer_Name}&amount={Total}
```

When the trigger fires for record `id_row=42` with `Customer_Name="Acme Corp"`, `Total="15000.50"`, JET POSTs to the address without the part after `?`, and that part becomes the body:
```
POST https://n8n.example.com/webhook/abc123/
Content-Type: application/x-www-form-urlencoded

id_record=42&customer=Acme+Corp&amount=15000.50
```

**`httpRequestPOST` delivery format:**

- **No query string:** the receiver reads every value from the body.
- **Body:** form fields (`application/x-www-form-urlencoded`), or JSON, XML or plain text with a `[JSON]`, `[XML]` or `[TEXT]` marker (below). Each `{Field}` is filled with the field's stored value, encoded for its place.
- **File fields depend on the save path.** On a save through the static-key API, a form or JSON body that holds a file value goes out as `multipart/form-data`, with the file's bytes as a file part. On a save through the session API, which the Gen7 screens use, no file bytes are sent: the receiver gets the stored value, the HTML `<a>` link, as text. That link opens only for someone signed in who may read a record that holds the file, so have the receiver fetch the file through the API. Write the receiver to accept both.
- Source IP = the JET server's outbound IP (ask the server's administrator for it)

Check what a POST step would send with `testTrigger` before pointing it at a real receiver: it reports the `url`, the `content_type` and the `body` for that record.

**JSON body:** start the part after `?` with `[JSON]` (also `[XML]`, `[TEXT]`), for example `https://host/path?[JSON]{"id":"{id_record}"}`. With engine extension 1.104.3 or later the body is sent as written: only a `{Name}` left without a value is cleared. Run `testTrigger` and check `content_type` and `body` before relying on a JSON body.

**URL template format:**

```
https://target-host/path/?param1={field1}&param2={field2}
```

Note: `testTrigger` accepts the URL with or without a trailing slash before `?`. Use the path your receiver expects.

In n8n: receive via Webhook node and read the values from `$json.body`; a file sent as a file part appears in the `binary` tab.

**Encoding note:** the action URL itself is stored as text in the trigger config. Field values containing `+` or other special characters are URL-encoded automatically by JET when it substitutes them into the outbound URL or form body.

**Use `http` or `https` to a public host, without a user name or password in the address.** Addresses inside the server's own network are refused; the server's owner can allow a named private host. A refused request is not sent, and run history logs it as `failed => ...` with the reason.

**Trigger setup tips:**

- **Set `history_status=1` on every trigger.** With `0` a trigger fires but its successful runs are not recorded, so it can be neither verified nor investigated afterwards. The one thing to manage is growth: every action of every fire writes its own row, and each row carries that submission's `posted_values`. On a high-volume form, trim the table periodically with `clearTriggerHistory` (always with `before_date`: without it the whole history is deleted) rather than leaving logging off.
- **Avoid `{file_field}` in URL templates.** Receiver-side parsing of an HTML `<a>` link from a URL param is fragile. Better: pass `{id_record}` and have the receiver fetch the file separately via JET API.
- **Credential hygiene.** Both the action URL template (stored verbatim in trigger config) and the captured `posted_values` are returned to every admin session by `getTriggers`, `exportTriggers`, and `getTriggerHistoryByForm`, see [`/jet-api-v3-admin → Conventions → Read-side access boundary`](../../jet-api-v3-admin/SKILL.md#read-side-access-boundary). Keep tokens out of the URL template and out of any record field that flows into the trigger payload. Use a managed key placeholder (`{{KEY:NAME}}`), or authenticate to your receiver with a shared secret stored on the receiver side and have it call back into JET to fetch what it needs, rather than embedding the secret in the action URL.
