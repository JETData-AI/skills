# jet-api-v3: Permissions and roles

> Part of the `jet-api-v3` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Permissions & roles

V3 enforces role-based access per form. A role grants form access plus a combination of Add / Edit / Delete on that form. Read comes with form access automatically. Multi-role users receive the union of permissions, scoped per role and per form.

**Form access** = the form is visible to the user and appears in their `getForms` response. Without form access, the form is invisible. With form access, the form's records are readable; Add / Edit / Delete are additional permissions layered on top.

### Conventions

- **Read is not separately configurable — at the form level.** Any role granting form access (form visible in `getForms`) also grants Read on that form's records. There is no independent Read checkbox.

- **Blind submission is still possible, through row ownership.** When a user must be able to submit records but not read them back — safety near-miss reports, anonymous suggestions, whistleblower forms, sealed bids, peer review — set the form to `access_level=owner_access_group` with a `dropdownownergroup` owner field, and write `owner=<the reviewing group>` on every submission. The row belongs to that group, so the reviewers see it and the submitter does not. The submitter must **not** be a member of the owning group: a user in several groups sees the union of their groups' rows, so membership is the whole control. Use a V2 static key instead only when the submitter has no JET account at all — a public web form, an unauthenticated device.

- **Subform roles are independent of the form.** When a form is a subform (linked to an owning form via `id_parent_form`), assign roles on the subform separately. Roles on the owning form do not propagate to its subform. Each new subform requires explicit role grants on it.

- **Cascade on form-record delete.** Deleting a form record removes its linked subform records. There is no per-call flag to skip cascade. Two patterns to protect subform records: (a) don't grant Delete on the owning form to users who shouldn't affect subform records, or (b) move sensitive data to a standalone form (not a subform) so cascade can't reach it.

- **Multi-role union.** A user with two roles on the same form receives the OR of their permissions on that form (e.g., Add-only role + Edit-only role = Add+Edit on that form, no Delete). Cross-form scoping is strict: each role's grants apply only to that role's forms.

- **Discovery methods need an admin session.** Form, field and trigger discovery methods (`getFormsList`, `getFieldMappings`, `getFormFields`, `getTriggers`, `getTriggersByEventType`, `getTriggersByActionType`, `getTriggersCount`, `getTriggerHistoryByForm`, `exportTriggers`, `getEventTypes`) answer a regular user's session with `"Admin privileges required"`, like the write-side admin methods. Keep secrets (API keys, tokens, internal IDs) out of field labels, trigger condition strings, action URLs, and any record field that's captured in trigger history: every project admin can read them.

### Pre-flight (when designing role layout)

1. List every form (including subforms) that needs access
2. For each form, decide who needs Add / Edit / Delete (Read comes with form access)
3. Create a role per form + permission combination
4. Assign users to roles
5. Verify with a non-admin test user before shipping

> **User accounts are created in the JET admin UI unless the build has the account methods; permission groups can be managed through the API.** On the 82-method build, creating a user account and resetting a password are JET admin UI operations. A build whose `available_methods` lists `createUser` (and every Gen7 server) creates and changes accounts through Admin API V3, with some differences between the two engines: see [`/jet-api-v3-admin → People methods: JET 6.1 next to Gen7`](../../jet-api-v3-admin/references/gen7-users.md#people-methods-jet-61-next-to-gen7). Permission groups (roles) can be created, renamed, granted form access **with per-form Add / Edit / Delete rights**, and have their membership set through Admin API V3 (`createPermissionGroup`, `updatePermissionGroup`, `updateUserGroups`, `getPermissionGroups`). See [`/jet-api-v3-admin → Permission groups`](../../jet-api-v3-admin/references/permission-groups.md#permission-groups) for the methods and the full boundary table.

### Common misconfigurations

| Symptom | Likely cause | Fix |
|---|---|---|
| `"No access to subform"` on `createSubformRecord` / `getSubformRecords` / `searchAndDeleteSubformRecords` | Owning form has role grant; subform has none. Subform permissions are independent of the owning form. | Add the subform to relevant roles in JET admin UI |
| `"You have no permission to access this form"` on `getRecords` / `createRecord` / etc. | No role grants form access to this user — form not in their `getForms` either | Add the form to a role assigned to that user |
| `"Permission denied: no add access"` / `"no edit access"` / `"no delete access"` on write methods | User has form access (form visible in `getForms`) but no Add/Edit/Delete grant on that form | Add the missing operation permission to the user's role |
| `"Admin privileges required"` on `createForm` / `createFieldMapping` / `createTrigger` / `deleteForm` | User is not an admin (`user_type != "admin"`) | Use an admin session for admin methods. Regular users can never call admin methods regardless of role grants. |
| Subform rows destroyed when user only had Delete on the owning form | Cascade behavior — Delete on an owning-form record removes its linked subform rows even if the user has no Delete grant on the subform itself | Don't grant Delete on the owning form to users who shouldn't affect subform rows, or split sensitive subform data into a sibling form |

### Verify

```bash
# Check what forms your session can access
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getForms" \
  -F "project=myproject" \
  -F "session_key=$SK"
# Forms not in response = no role grants access on them
```
