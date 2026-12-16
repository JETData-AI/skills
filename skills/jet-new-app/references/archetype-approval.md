# jet-new-app: Archetype: approval

> Part of the `jet-new-app` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Approval

Something is submitted, someone decides, the outcome is recorded. Leave requests, purchase orders, change requests, sign-offs.

Often a **modifier** on another archetype rather than a form of its own: an inspection that needs approving is Inspection plus these fields.

**Core fields**

| `field_name` | `field_label` | `field_type` | Why |
|---|---|---|---|
| `Request_Title` | Request | `text` | what's being asked |
| `Details` | Details | `textarea` | the case for it |
| `Amount` | Amount | `currency` | if money is involved: `currency`, not `text` |
| `Status` | Status | `dropdownprepopulated` | `dropdowndata=Draft,Submitted,Approved,Rejected` |
| `Decided_By` | Decided By | `text` | who decided: the record of accountability |
| `Decided_On` | Decided On | `date` | when |
| `Decision_Note` | Decision Note | `textarea` | **why.** The field everyone forgets and everyone later needs |

Plus the four audit fields: on an approval record they *are* the audit trail, so never skip them here.

**Interview**

1. What's being approved? → `form_name`
2. Who submits, who decides? → shapes the ownership decision
3. One decision, or several stages? → more than one stage means more status values, or a decisions subform
4. Does the amount matter? → `Amount` as `currency`
5. Do you need to know why something was rejected? → `Decision_Note` (the answer is yes)
6. Should submitters see only their own requests? → yes: `owner_access` with the approvers on the see-every-record list, see below

**The approver must be able to see the request.** On an `owner_access` form only the owner sees a row, and not even an admin does, so an approver starts with an empty list. Three workable answers:

- `access_level=owner_access`, with the approvers on the form's see-every-record list (`updateFormSettings`, see [create-form.md](../../jet-api-v3-admin/references/create-form.md)). Each requester sees only their own requests.

- `access_level=owner_access_group` with `owner` as `dropdownownergroup`, scoped to the team rather than the person. Set this level when you create the form (group ownership is established as each row is written, so enable it up front, before any records exist), and pass `owner=<GroupName>` on every write. Every member of the owning group can then reach the request, which is exactly what an approval queue needs.
- Leave the form `public` and record the submitter in a plain field of their own, which nothing overwrites.

**Automations**

`setCurrentEventValues` on `add` to default `Status='Draft'`. Keep the decision itself a human action recorded in the fields above.

**UI**

Native works. A custom UI pays off if approvers work from a phone and want a queue view.
