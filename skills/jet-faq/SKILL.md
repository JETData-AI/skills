---
name: jet-faq
description: 'Plain-language answers about JETData.AI: what the platform is, how its pieces fit together, what it can and can''t do, and what the vocabulary means. Use when someone is asking rather than building: "what is a subform?", "can JET handle file uploads?", "do I need to write code?", "what''s the difference between V2 and V3?", "where does my data live?". Answers what and whether; routes every how to the reference skill that owns it. Load this for orientation, capability questions, and terminology. NOT for API syntax (jet-api-v3 / jet-api-v2 / jet-api-v3-admin) and NOT for building an app (jet-new-app). [v1.10.2 · Gen7]'
metadata:
  version: "1.10.2"
  package: "jetdata"
  package_version: "3.6.0"
  released: "2026-12-22"
  jet_api: "none"
  jet_verified: "Gen7"
  version_check: "jet-start"
---

# JET FAQ: what it is, what it does, what things mean

> **Skill version 1.10.2** · released 2026-12-22. Applies to Gen7 (no API calls depend on it).

Answers for people orienting themselves, not looking up a method signature.

**This skill answers *what* and *whether*. It does not document *how*.** It names the pieces and tells you whether a thing is possible; it does not carry call shapes, parameter tables, or syntax. Those live in the reference skills: "how do I call `createFieldMapping`?" is [`/jet-api-v3-admin`](../jet-api-v3-admin/SKILL.md), "why isn't my trigger firing?" is [`/jet-automation`](../jet-automation/SKILL.md). Route those. A second copy of the API contract is a copy that goes stale, and the wrong one always wins.

The glossary below defines terms you will meet: what `id_row` *is*, not what to pass it to. That's the line: name the concept, route the call.

**Don't answer from memory.** If a question turns on a specific method, param, type, or limit, open the skill that owns it and read. The reference skills match the engine version they name, so trust them over memory.

## What JETData.AI is

A managed data platform that keeps your data secure while you use AI to build apps. You describe your data (what you collect, what type each piece is, how records relate) and JET runs the storage, the screens, the permissions and an API over it. An AI agent works through that API with the rights of the user it signs in as, so it reads and changes only what that user may. No backend to write, no database to provision, no CRUD screens to build.

The point is what you *don't* build. Define a form, and you immediately have a working list view, a record view, search, per-user permissions, and three API tiers over the same data. You write code only where you want something JET's default screens don't give you.

## The mental model

Six ideas. Everything else is detail.

**Project**: your workspace. Everything lives inside one, and every API call names it. Letter case does not matter in the name, but a space before or after it fails the call.

**Form**: a definition of something you collect. "Customer Complaints", "Assets", "Site Inspections". Roughly a table plus its screens. Each has a numeric `id_form` and a display name.

**Record**: one entry against a form. One complaint. One asset. A row.

**Field**: one piece of a record. Fields are *typed*: a date field holds dates, a camera field takes photos, a currency field holds money. The type does real work: many types also validate what goes in. (Which ones, and the full type list: [`/jet-api-v3-admin`](../jet-api-v3-admin/SKILL.md).)

**Subform**: a form that hangs off another form, for one-to-many. One inspection, many photos. One order, many lines. The form it hangs off is its **owning form**. This is how you model "many of these per one of those" without leaving five empty photo fields on every record.

**Trigger**: server-side automation. When something happens to a record (added, updated, deleted), JET can act automatically. Called **Automations** in the JET UI. ([`/jet-automation`](../jet-automation/SKILL.md))

Two more that come up often:

**Room**: a container attached to a single record. A *resource room* holds many files for that record, beyond a single attachment field. A *discussion room* is a chat/journal on the record.

**Custom UI**: your own HTML/JS app embedded in a form, replacing JET's default screens. It runs inside JET and is handed the logged-in session automatically. ([`/jet-custom-ui`](../jet-custom-ui/SKILL.md))

## The three API tiers

Same data, three doors. The difference is **who's asking**.

| Tier | Who's asking | Use it for |
|---|---|---|
| **V2** | Nobody: anonymous | Public forms. Contact forms, surveys, embeds on a marketing site. Authenticates with a static per-form key, no login |
| **V3** | A logged-in user | Anything user-aware. Permissions, ownership, "show me only my records". Authenticates with a session |
| **Admin V3** | An admin | Configuration. Creating forms, fields, and triggers, not the data itself |

**Which do I want?** If a human logs in, V3. If anyone on the internet can submit, V2. If you're building the app's structure rather than using it, Admin V3. Most apps use V3 for the app and Admin V3 once, at setup.

V2 and V3 are not versions of each other: V3 didn't replace V2. They're different access models, both current, both maintained. Pick by who's asking.

## Can JET do this?

**Yes, natively:**

- Typed data capture: text, numbers, currency, dates, dropdowns, checkboxes, GPS
- Photos, from upload or a live device camera
- File attachments, signatures, freehand drawing, video
- Many files per record, in a resource room
- One-to-many relationships, via subforms
- Per-user and per-group permissions, down to the field
- "Each user sees only their own records": record ownership, filtered server-side
- Audit trails: who created it, who last touched it, when, from what IP, from where
- Server-side automation on data events
- Fully custom, branded HTML apps embedded in a form
- Anonymous public submission with no user account
- Mobile: JET's screens are responsive, and custom UIs run in a mobile WebView

**Yes, with work:**

- Dashboards and reporting: build as a custom UI over the API
- External integration: triggers can call out, and all three API tiers can be driven from outside
- Bulk import: batch record creation exists

**Check before promising:**

- Anything depending on a specific automation action reaching a specific external system. Check [`/jet-automation`](../jet-automation/SKILL.md), and test the path on the actual deployment before designing around it: some behaviour varies by deployment

## Common questions

**Do I need to write code?**
For a working app, no. Define the form and its fields and JET renders a usable list and record view. You write code when you want your own interface, or when something outside JET needs to talk to it.

**Where does my data live?**
On the JET deployment you're pointed at: the host in your `.env`. Different deployments are separate. A form in one project is invisible to another.

**What's the difference between a form and a subform?**
A subform hangs off an owning form for one-to-many. Inspection (owning form) → many photos (subform). If you catch yourself adding `Photo_1` through `Photo_5`, you want a subform.

**How do I share my app with my team?**
Grant access per form, per role (permission group), in the JET admin UI or through the Admin API. Note subforms don't inherit their owning form's permissions: grant those separately. ([`/jet-api-v3-admin`](../jet-api-v3-admin/SKILL.md))

**Can I use JET without the JET UI at all?**
For the app itself, yes: drive data and configuration over the API and build your front end anywhere; the session model works from any client. User accounts, roles and V2 keys can be set up through the Admin API too.

**My record shows no "created by". Why?**
The form has no audit fields: they aren't added automatically (see [`/jet-api-v3-admin`](../jet-api-v3-admin/SKILL.md)). A write over V2 has no session to name, so it shows `API` as its creator.

**What's `id_row`?**
A record's internal identifier. Use it to fetch or update a specific record; don't show it to users as a reference number.

**How big can my custom UI be?**
Bounded by the server's maximum request size. Keep the embedded app lean and host bulk assets externally. [`/jet-custom-ui`](../jet-custom-ui/SKILL.md) has the specifics.

**Something worked yesterday and doesn't today.**
Auth is the usual answer: a V3 session runs out after two hours unless it is renewed, so a longer-running app renews it or signs in again. [`/jet-api-v3`](../jet-api-v3/SKILL.md) covers the lifecycle.

## Limits to plan for

Worth knowing before you design around them. Each one has a home skill with the detail.

**Users and roles are managed through the Admin API or the JET UI.** Permission groups (roles) can be created, given members and granted form access through the Admin API, and user accounts can be created and listed there as well. An app running with an ordinary user's session cannot list the project's people: where it needs a list to pick from, keep that list yourself. ([`/jet-api-v3-admin`](../jet-api-v3-admin/SKILL.md))

**V2 keys come from a project admin.** Per form, in the form's API key dialog or through the Admin API. Building a public form always includes that step. ([`/jet-api-v2`](../jet-api-v2/SKILL.md))

**Validate in your own page as well.** V2 and V3 writes run the field checks on the server and refuse a bad value, but a check in the page gives the person a clear message before they submit. ([`/jet-api-v2`](../jet-api-v2/SKILL.md))

**To stop a field from changing, lock it.** The server refuses a change to a Locked field on every save, and checks Required, No duplicates and Max length too. The read-only flag shapes the screen. ([`/jet-api-v3-admin`](../jet-api-v3-admin/SKILL.md))

**V2 sorts only by record id.** Ordering by an arbitrary field isn't available on the anonymous tier: order in your own page. ([`/jet-api-v2`](../jet-api-v2/SKILL.md))

**No atomic bulk reorder.** Reordering many records is sequential updates, not one call. ([`/jet-start`](../jet-start/SKILL.md))

Name the limit plainly when a request touches one, then point to the skill that covers the way around it. A team that knows a limit early designs for it.

If you're about to state a limit that isn't in this list or in a reference skill, don't. Check it, or say you'll check it. An invented "JET can't do that" is worse than an unanswered question: it scopes work away for no reason and nobody ever re-tests it.

## Glossary

| Term | What it means |
|---|---|
| **Project** | Your workspace. Named on every API call. Letter case does not matter; a space around the name breaks the call |
| **Form** | A definition of something you collect. Has an `id_form` and a display name |
| **Record** | One entry against a form. A row |
| **Field** | One typed piece of a record |
| **`field_name`** | The field's identifier, used in API calls. An identifier, not display text: underscores, no spaces |
| **`field_label`** | What a human sees on screen. Free text |
| **`field_type`** | What kind of data the field holds and, for many types, what it accepts |
| **Subform** | A form hanging off another for one-to-many |
| **Owning form** | The form a subform hangs off |
| **`id_row`** | A record's internal identifier. Not a user-facing reference |
| **`id_form`** | A form's numeric identifier |
| **Trigger / Automation** | Server-side action fired by a data event |
| **Event type** | What fires a trigger. Record events (added, updated, deleted), room and memo changes, a restored record, a changed subform row and a schedule, listed in [`/jet-automation`](../jet-automation/SKILL.md) |
| **Action** | What a trigger does when it fires |
| **Resource room** | A many-file container attached to one record |
| **Discussion room** | A chat/journal attached to one record |
| **Custom UI** | Your HTML/JS app embedded in a form |
| **`session_key`** | Your V3 auth token. Good for two hours, renewable. Never store it |
| **Static key** | A V2 per-form key for anonymous access. Made by a project admin, in the JET admin screens or through the API |
| **Access level** | Who can see a form's records: everyone, only the owning user, or only the owning group |
| **Owner** | Who a record belongs to: a user, or a permission group, depending on the form's access level. Drives owner-based visibility |
| **Audit fields** | Auto-filled who/when/where columns. Added deliberately, not automatically |
| **Admin V3** | The configuration tier. Same endpoint as V3, admin account required |

## Where to go next

| They want | Load |
|---|---|
| To build an app from a description | [`/jet-new-app`](../jet-new-app/SKILL.md) |
| To set up credentials | [`/jet-setup`](../jet-setup/SKILL.md) |
| To pick the right API for a task | [`/jet-start`](../jet-start/SKILL.md) |
| To create forms or fields | [`/jet-api-v3-admin`](../jet-api-v3-admin/SKILL.md) |
| To read or write records as a user | [`/jet-api-v3`](../jet-api-v3/SKILL.md) |
| To accept anonymous submissions | [`/jet-api-v2`](../jet-api-v2/SKILL.md) |
| To automate something | [`/jet-automation`](../jet-automation/SKILL.md) |
| To build a UI inside JET | [`/jet-custom-ui`](../jet-custom-ui/SKILL.md) |
| To match the JETData brand, or swap in a client's | [`/jet-brand`](../jet-brand/SKILL.md) |
| To make a screen feel finished rather than default | [`/jet-ui-quality`](../jet-ui-quality/SKILL.md) |
