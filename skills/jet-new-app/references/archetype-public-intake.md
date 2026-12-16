# jet-new-app: Archetype: public intake

> Part of the `jet-new-app` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Public intake

Anyone can submit; nobody logs in. Contact forms, surveys, registrations, embeds on a marketing site.

**This is the only archetype that reads and writes over V2** ([`/jet-api-v2`](../../jet-api-v2/SKILL.md)) with a static per-form key instead of a session.

**Core fields**

| `field_name` | `field_label` | `field_type` | Why |
|---|---|---|---|
| `Full_Name` | Full Name | `text` | |
| `Email` | Email | `email` | the server checks the address on every write, and it types the field for the JET UI |
| `Message` | Message | `textarea` | |
| `Source` | Source | `text` | which page/campaign sent it: invisible to the submitter, invaluable later |

Add the four audit fields, but know what you get: an anonymous submit has no person to name, so from engine extension 1.147.0 `Created_By` reads `API` on every record, and `Last_Updated_by` stays empty until the record is changed. The server timestamps still fill, and those are the two that earn their place here.

**Validate in your own form as well, before you submit.** A V2 write runs the same field checks as the session API and a refused write stores nothing (`"Validation failed"` with `errors`), but a check in the page gives the submitter a clear message first. See [`/jet-api-v2`](../../jet-api-v2/SKILL.md).

**The form's V2 key comes before the app works.** A V2 key is made per form. So:

1. Build the form and fields via the API as normal.
2. Make the key with a project admin session: `regenerateFormApiKey` with `id_form`, `rights=add` and `new_only=1` (the page only submits; a key with `view` in a public page lets anyone read the records), and read it from `apikey`. Check the answer before the key goes into a page: `key_settings` is `true` and `rights` allows `add` only. On a form that already has a key, `new_only=1` refuses the call (`code: key_exists`) rather than replace a key something else may use: narrow that key with `updateFormApiKey`, or ask before replacing it ([`/jet-api-v3-admin`](../../jet-api-v3-admin/SKILL.md#limits-to-plan-for)). An app manager cannot make keys: a project admin makes it in the form's API key dialog, with Add only.
3. Save it to `.env` and keep it out of committed source. A page that posts straight from the browser shows the key to anyone who opens it, which is why it gets Add and nothing else: put it in when you deploy.
4. Only then wire and smoke-test the submit.

**Interview**

1. What are you collecting, and where does the form live? → `form_name`, and whether it's an embed or a JET custom UI
2. What do you need from someone? → fields; keep it short, every field costs submissions
3. Do you need to know which page it came from? → `Source`
4. Who reads these, and how? → native list, or a notification wired in the JET UI

**Automations**

Automations fire on these V2 writes, outbound actions (`httpRequest`, `sendEmail`) included, which is what makes "tell someone a submission arrived" workable here. Confirm the specific action reaches its destination on your own server before you build around it.

**UI**

Either a plain HTML page on their own site posting to V2, or a JET custom form. Both need the key from step 2.
