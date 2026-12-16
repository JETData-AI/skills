# jet-new-app: Archetype: inspection

> Part of the `jet-new-app` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Inspection

Someone visits, checks a list of things, photographs what they find. One visit, many findings: that's the subform.

**Shape: owning form + subform.** Photos belong in a subform, not as five camera fields on the owning form. Five fields caps you at five photos and leaves four empty most of the time; a subform takes as many as the job needs, each with its own caption.

**Owning form: core fields**

| `field_name` | `field_label` | `field_type` | Why |
|---|---|---|---|
| `Site_Name` | Site Name | `text` | what was inspected |
| `Inspect_Date` | Inspection Date | `date` | when: `YYYY/MM/DD` |
| `Inspector` | Inspector | `text` | who did the visit. A plain field keeps the reviewer's access intact: see the ownership note under Tracker before reaching for `owner_access` |
| `Status` | Status | `dropdownprepopulated` | `dropdowndata=Draft,Submitted,Approved,Rejected` |
| `Summary` | Summary | `textarea` | overall findings |

**Subform: core fields** (`createForm form_type=subform id_form=<owning id_form>`)

| `field_name` | `field_label` | `field_type` | Why |
|---|---|---|---|
| `Caption` | Caption | `text` | a photo with no caption is unusable in six months |
| `Photo` | Photo | `camera` | the finding itself |
| `Severity` | Severity | `dropdownprepopulated` | `dropdowndata=OK,Minor,Major`: makes findings sortable |

Audit fields on **both** forms.

Two things to get right:

- **Subforms don't inherit the owning form's role permissions.** Grant them separately, in the JET admin UI or through the Admin API, or users hit `No access to subform`.
- **Put each automation on the right form.** To count findings or update the inspection when a row changes, use `onSubformRowChange` on the main form (engine extension 1.185.0 or later). To change the row itself, use the subform's `add`. The owning record raises no `update` for a new row.

**Interview**

1. What gets inspected, and where? → `form_name`, `Site_Name`
2. What do you record for the visit overall? → owning-form fields
3. What do you capture per finding? → subform fields
4. How many photos on a bad day? → confirms the subform is right
5. Does someone review and approve these? → add Approval's decision fields
6. Should inspectors see only their own visits? → the ownership decision under Tracker. If a reviewer needs to see these at all, put them on the form's see-every-record list, or use `owner_access_group` or a plain `Inspector` field

**Automations**

Wire them to the owning form. `setCurrentEventValues` on `add` to default `Status='Draft'`.

**UI**

This is the strongest custom-UI case of the five: inspections happen on a phone, in the field, and the capture flow matters. Load [`/jet-custom-ui`](../../jet-custom-ui/SKILL.md) + [`/jet-brand`](../../jet-brand/SKILL.md) + [`/jet-ui-quality`](../../jet-ui-quality/SKILL.md).
