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
action=Status='Pending'<!--DELIMITER--><hr>Owner={Created_By}
action_type=setCurrentEventValues<!--DELIMITER--><hr>setCurrentEventValues
action_schedule=now<!--DELIMITER--><hr>now
```

> **Two things to know about the action expression engine:**
>
> 1. **`+` combines values by operand type.** When both operands are numeric it adds (`Total={Price}+{Tax}`); when either is non-numeric it concatenates as text (`FullName={FirstName}+{LastName}`). Send a literal `+`; no encoding needed.
>
> 2. **Template variables `{FieldName}` read the current stored value on the triggering record.** A counter pattern like `Score={Score}+1` increments correctly without re-sending `Score` in the write: the engine reads the stored `Score`, adds 1, and stores the result.

> **Gen7: a value may be a function call.** `Flag=preg_match('/^INV-[0-9]{4}$/','{OrderNo}')` stores
> `1` or `0`, and `Rate=round({Total}/{Parts},2)` works out to `2.5` for 10 and 4.
>
> - A pattern takes counts (`{4}`, `{2,3}`) and backslashes (`\d`). Write a semicolon inside a pattern
>   as `\x3B`, because `;` ends the assignment.
> - Put text in quotes: `Note='Approved (manager)'`. A bare word in front of a bracket, as in
>   `Note=Approved(manager)`, is read as a function call.
> - A value that cannot be worked out stops the step, and the step writes none of its values. Run
>   history names the value and the reason: `failed => Note=preg_replace('/a/','b','banana');Rate=7
>   (nothing was written: Note: the value could not be worked out: automations do not allow the
>   function preg_replace)`.
> - Dry-run first: `testTrigger` answers `would_run` for the step ([test-trigger.md](test-trigger.md)).
> - Store a calculated number in a `numeric` or `currency` field. Such a field takes a number and
>   nothing else, so a calculation that did not work out is refused there and run history says `failed`.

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
| 5. options (Gen7, optional) | `server=<id>`: the mail server to send through | |

Keep this order: slot 2 is the body and slot 3 the subject, the reverse of how an email client shows them.

**Example: email the review team when an order is added**
```
action_type=sendEmail
action=ops@example.com###Order {OrderNo} needs review###Review required###JET Automations
action_schedule=now
```

- **Configure SMTP for the project first.** `sendEmail` sends through the project's SMTP settings (on Gen7, or through the mail server slot 5 names).
- **Scheduling depends on the save path.** A form UI save honours `action_schedule` for an email; a session-API save sends it at the save. See **Scheduling** ([how-automations-fire.md](how-automations-fire.md)) above.
- **Set the recipient to a fixed address** rather than a field end users can edit: a value containing `###` shifts the slots that follow it.
- **Confirm delivery in the inbox** after a test write. Trigger history records the send attempt, not the delivery. On Gen7, `testTrigger` shows the recipients, subject and body the step would send before any email goes out.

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

When trigger fires for record `id_row=42` with `Customer_Name="Acme Corp"`, `Total="15000.50"`, JET POSTs to:
```
https://n8n.example.com/webhook/abc123/?id_record=42&customer=Acme%20Corp&amount=15000.50
```

**`httpRequestPOST` delivery format (verified on JET 6.1, Apr 26, with an n8n receiver):**

- **HTTP method:** POST
- **Content-Type:** `multipart/form-data; boundary=----FormBoundary...`
- **Query string:** Each `{Field}` placeholder substituted with the field's stored value, URL-encoded
  - Text fields: literal value (e.g., `customer=Test%20Acme%20V2`)
  - File fields: the **HTML `<a>` link string** as stored in JET (e.g., `attachment=%3Ca+href%3D%22https%3A%2F%2F.../uploads/20260426_invoice.txt%22+target%3D%22_blank%22+download%3D%22invoice.txt%22%3Einvoice.txt%3C%2Fa%3E`), which the receiver can parse to extract the file URL
- **Body (multipart parts):**
  - Each templated text field as a text part (e.g., `id_record=4`, `customer=Test Acme V2`)
  - Each templated file field as a **multipart file part with actual file binary**: the receiver gets the real file content
- Source IP = the JET server's outbound IP (ask the server's administrator for it)

**So a file field is delivered TWO ways simultaneously:** the query string contains the HTML link as a string (URL to the file), AND the body contains the actual file binary as a multipart file part. The receiver picks whichever it prefers.

On a Gen7 server, check what a POST step would send with `testTrigger` before pointing it at a real receiver: it reports the `url`, the `content_type` and the `body` for that record.

**JSON body:** start the part after `?` with `[JSON]` (also `[XML]`, `[TEXT]`), for example `https://host/path?[JSON]{"id":"{id_record}"}`. On a Gen7 server with engine extension 1.104.3 or later (25 Nov 2026) the body is sent as written: only a `{Name}` left without a value is cleared. On JET 6.1 and earlier Gen7 builds a `{...}` with 25 characters or fewer inside is removed from the body, so keep each object longer than that, or send form fields.

**URL template format:**

```
https://target-host/path/?param1={field1}&param2={field2}
```

Note: must include trailing slash before `?` query string. JET expects path/?, not path?

**Example: include file attachment**
```
action_type=httpRequestPOST
action=https://n8n.example.com/webhook/abc123/?id_record={id_record}&customer={Customer_Name}&attachment={Invoice_File}
```

In n8n: receive via Webhook node, file appears in `binary` tab of incoming data; query params accessible via `$json.query.attachment` (the HTML link string) or `$json.body.attachment` (the multipart part).

**Encoding note:** the action URL itself is stored as text in the trigger config. Field values containing `+` or other special characters are URL-encoded automatically by JET when it substitutes them into the outbound URL.

**Trigger setup tips:**

- **Set `history_status=1` on every trigger.** It defaults to `0`, so a trigger created without it fires but records nothing and can be neither verified nor investigated afterwards. The one thing to manage is growth: every action of every fire writes its own row, and each row carries that submission's `posted_values`. On a high-volume form, trim the table periodically with `clearTriggerHistory` rather than leaving logging off.
- **Avoid `{file_field}` in URL templates.** Receiver-side parsing of an HTML `<a>` link from a URL param is fragile. Better: pass `{id_record}` and have the receiver fetch the file separately via JET API.
- **Credential hygiene.** Both the action URL template (stored verbatim in trigger config) and the captured `posted_values` are visible to any authenticated session in the project through `getTriggers`, `exportTriggers`, and `getTriggerHistoryByForm`, see [`/jet-api-v3-admin → Conventions → Read-side access boundary`](../../jet-api-v3-admin/SKILL.md#read-side-access-boundary). Keep tokens out of the URL template and out of any record field that flows into the trigger payload. Use a managed key placeholder (`{{KEY:NAME}}`) where the server has the key store; otherwise authenticate to your receiver with a shared secret stored on the receiver side and have it call back into JET to fetch what it needs, rather than embedding the secret in the action URL.
