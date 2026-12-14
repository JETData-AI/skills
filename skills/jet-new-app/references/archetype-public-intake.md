# jet-new-app: Archetype: public intake

> Part of the `jet-new-app` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Public intake

Anyone can submit; nobody logs in. Contact forms, surveys, registrations, embeds on a marketing site.

**This is the only archetype that reads and writes over V2** ([`/jet-api-v2`](../../jet-api-v2/SKILL.md)) with a static per-form key instead of a session.

**Core fields**

| `field_name` | `field_label` | `field_type` | Why |
|---|---|---|---|
| `Full_Name` | Full Name | `text` | |
| `Email` | Email | `email` | types the field for the JET UI and for any later V3 access |
| `Message` | Message | `textarea` | |
| `Source` | Source | `text` | which page/campaign sent it — invisible to the submitter, invaluable later |

Add the four audit fields, but know what you get: on anonymous submits there's no session to name, so `Created_By` and `Last_Updated_by` stay blank. The server timestamps still fill, and those are the two that earn their place here.

**Validate in your own form, before you submit.** V2 accepts any string in any field — the `email` type does not reject a malformed address on this tier. Whatever you need enforced, enforce it in the page. See [`/jet-api-v2`](../../jet-api-v2/SKILL.md).

**A human step is required on JET 6.1, and it comes before the app works.** There V2 keys are generated in the JET admin UI, per form, with no API for it. So:

1. Build the form and fields via the API as normal.
2. **Stop.** Ask the partner to open the form's settings in the JET admin UI, generate its API key, and paste it back.
3. Save it to `.env`. Never hard-code a key into a page you're about to publish.
4. Only then wire and smoke-test the submit.

**On a Gen7 server the key comes from the API: give it `add` only.** An admin session makes it with `regenerateFormApiKey` and limits it with `updateFormApiKey` and `rights=add` ([`/jet-api-v3-admin`](../../jet-api-v3-admin/SKILL.md) → gen7-site-admin.md), so step 2 needs no clicks. The key sits in a page anyone can read; with `add` alone it submits, and reading, changing or deleting with it answers `code: key_not_allowed`, so it cannot read back what others submitted.

Say this at the blueprint gate, not at step 2 — a partner who learns mid-build that they have to go clicking feels ambushed.

**Interview**

1. What are you collecting, and where does the form live? → `form_name`, and whether it's an embed or a JET custom UI
2. What do you need from someone? → fields; keep it short, every field costs submissions
3. Do you need to know which page it came from? → `Source`
4. Who reads these, and how? → native list, or a notification wired in the JET UI

**Automations**

Automations fire on these V2 writes, outbound actions (`httpRequest`, `sendEmail`) included, which is what makes "tell someone a submission arrived" workable here. Confirm the specific action reaches its destination on the partner's deployment before you build around it.

**UI**

Either a plain HTML page on their own site posting to V2, or a JET custom form. Both need the key from step 2.
