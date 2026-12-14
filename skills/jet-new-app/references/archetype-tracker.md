# jet-new-app: Archetype: tracker

> Part of the `jet-new-app` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Tracker

Items arrive, move through stages, and get closed. Complaints, tickets, requests, defects.

**Core fields**

| `field_name` | `field_label` | `field_type` | Why |
|---|---|---|---|
| `Title` | Title | `text` | every item needs a scannable handle in the list view |
| `Description` | Description | `textarea` | free text — `text` is a single line |
| `Status` | Status | `dropdownprepopulated` | **the defining field.** `dropdowndata=New,In Progress,Resolved,Closed` |
| `Priority` | Priority | `dropdownprepopulated` | triage. `dropdowndata=Low,Medium,High` |
| `Received_On` | Received On | `date` | when it came in, which is not when the row was created |

Plus the four audit fields, always.

**Who owns an item?** JET has no live user-picker field type, so this is a real decision — ask it, don't guess:

- **Ownership drives visibility, per person** ("each agent sees only their own") → `access_level=owner_access` plus `owner` as `dropdownowneruser`. V3 fills it from the session on create. **Check this fits before choosing it:** the filter is absolute — on an `owner_access` form nobody but the owner can read or edit a row, including admins. There is no supervisor view and no API override. Pick it only when "each person sees strictly their own, and nobody else ever needs to" is literally true.
- **Ownership drives visibility, per team** ("the support team sees support's records") → `access_level=owner_access_group` plus `owner` as `dropdownownergroup`. Every member of the owning group sees the row (a user in several groups sees the union); non-members don't, admins included. Set this level when you create the form — a row's group is fixed as it's written, so enable group ownership before adding data — and pass `owner=<GroupName>` on every write, since JET won't infer the group from the user's roles. Usually the better fit when work is shared, and the right tool for approver/reviewer workflows.
- **Submitters must not read back what they wrote** ("staff file safety near-misses; only the HSE team reads them") → also `access_level=owner_access_group` plus `owner` as `dropdownownergroup`, but write `owner=<the reviewing group>` on submission rather than the submitter's own group. The row belongs to the reviewers, so they see it and the submitter does not. The submitter must **not** be a member of that group — a user in several groups sees the union of their groups' rows, so membership is the entire control. This is the pattern for anonymous suggestion boxes, whistleblower forms, sealed bids, and peer review. Reach for a V2 static key instead only when the submitter has no JET account at all, such as a public web form.
- **Assignment is just data** ("we want to see who's handling it") → `Assigned_To` as `dropdownprepopulated` with `dropdowndata` listing the team. It's a maintained list, not a live roster — say so, since someone has to update it when the team changes.

Either ownership level needs one check before real data goes in: **write one record, read it straight back, delete it.** A misconfigured ownership form accepts writes and reports success, then returns nothing to anyone — there is no error to wait for, so the read-back is the only signal. Do it when you create the form and again after any change to the owner field or access level. Details and recovery: [`/jet-api-v3-admin → Ownership`](../../jet-api-v3-admin/SKILL.md).

**Interview**

1. What are you tracking? → `form_name` (spaces, e.g. `Customer Complaints`)
2. What stages does one move through, start to finish? → `Status` options, in order
3. Does everything need a priority, or is it all the same urgency? → keep or drop `Priority`
4. Should each person see only their own, or does everyone see everything? → the ownership decision above
5. Do these have deadlines? → add `Due_Date` as `date`
6. Anything else you'd record when one arrives?

**Automations worth offering**

- Default the status on arrival — `event_type=add`, `setCurrentEventValues` with `Status='New'`. Saves the partner setting it on every write.
- Write a row to a linked log form on create — `event_type=add`, `newRecord`. Useful when they want an immutable history separate from the record.

**UI**

The native JET list + record view works today. Custom UI earns its cost when they need a mobile-first capture screen, a dashboard, or brand consistency — not for basic CRUD.
