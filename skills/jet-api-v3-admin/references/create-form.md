# jet-api-v3-admin: Creating a form

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Form management (3 + Custom Form trio)

### `createForm`

Create a new form. Note: it does not auto-create system/audit fields; add them with `createFieldMapping`.

**`form_name` is required.** The server rejects an empty or whitespace-only value with `"form_name is required and must be non-empty"`, so every form lands with a real display name in the JET UI sidebar. The name must also be new within its app (group): `The app Sales already has a form named Orders (form 12). Choose a different name.`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createForm" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "form_name=Customers" \
  -F "form_type=form" \
  -F "group_name=Sales"
```

**Response:**
```json
{ "status": "success", "message": "Form created successfully", "id_form": 42 }
```

**Params:**

| Param | Required | Notes |
|-------|----------|-------|
| `form_name` | Yes | Display name. Use **spaces, not underscores**: `form_name` is human-readable text shown to users in the JET UI sidebar (e.g. `Customer Master`, not `Customer_Master`). Mixed case and apostrophes are fine. |
| `form_type` | No | `form` (default), `subform`, `custom`. Server rejects any other value. |
| `id_form` | No | When `form_type=subform`, the owning form's `id_form`. The linkage is stored on this call and `getFormsList` reads it back on the subform's row as `id_parent_form`: confirm it there. To change it later, use `updateForm` with `id_parent_form`. Per-record linkage on rows is set separately by `createSubformRecord`'s `id_form` + `id_record`. |
| `access_level` | No | `public`, `owner_access`, `owner_access_group`, `owner_access_managers`. Any other value is refused |
| `group_name` | No | Sidebar group label (the app). Same human-readable rule as `form_name`: use spaces (e.g. `Sales Ops`, not `Sales_Ops`). Empty string means ungrouped. |

**After createForm: add system fields manually**

`createForm` doesn't auto-add audit fields. Without them, records won't carry `Created_By` / `Last_Updated_by` / server timestamps.

**`field_name`, `field_type`, and `field_label` are 3 different things for system fields.** The `field_type` is JET's internal type code (e.g., `userInsert`, `dropdownowneruser`); `field_name` is the friendly name used in API operations (e.g., `Created_By`, `owner`); `field_label` is the display label in UI.

Add at minimum these 4 audit fields:

```bash
# Created_By field
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createFieldMapping" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" \
  -F "field_name=Created_By" \
  -F "field_type=userInsert" \
  -F "field_label=Created By"

# Last_Updated_by field
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createFieldMapping" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" \
  -F "field_name=Last_Updated_by" \
  -F "field_type=userUpdate" \
  -F "field_label=Last Updated by"

# Time_Created_Server field
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createFieldMapping" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" \
  -F "field_name=Time_Created_Server" \
  -F "field_type=timestampserver" \
  -F "field_label=Time Created Server"

# Time_Updated_Server field
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createFieldMapping" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" \
  -F "field_name=Time_Updated_Server" \
  -F "field_type=lastupdatedserver" \
  -F "field_label=Time Updated Server"
```

**`owner` field: pair the `field_type` with the form's `access_level`.** Two ownership flavors exist; both use `field_name=owner` but differ in `field_type`:

| `access_level` | `field_type` | What gets stored | Auto-populated? |
|---|---|---|---|
| `owner_access` | `dropdownowneruser` | Owning user's `"FirstName LastName"` | Yes: on `createRecord`, when you omit it. Never re-stamped on `updateRecord`, so ownership stays with the original owner however many people edit the row. Send `owner=` only to hand the record to someone else. A role with Add or Edit on the form can name the owner, so grant those only to roles that may do that |
| `owner_access_group` | `dropdownownergroup` | Owning permission group name (e.g. `"Role 1"`) | **No**: the caller must pass `owner=<GroupName>` on every write |
| `public` | (omit) | | Field optional; add it only if you want to display ownership in the UI |

Both ownership levels filter record visibility: without the matching `owner` column populated, the filter has nothing to compare against. The group flavor validates against existing permission groups (`"Role 1"`, etc.) and rejects group IDs as numbers.

**`owner_access` shows a row to its owner only, not even to an admin account, unless you name who may see every record.** Anyone else's `getRecord` on the row returns `Record not found or access denied`. Let a supervisor, approver or reviewer see all rows with the form's see-every-record list:

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updateFormSettings" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" -F "owner_access_groups_users=user###5###1"
```

`user###<id_user>###1` names a person and `group###<id_group>###1` a permission group. Join entries with three vertical bars and no spaces (`user###5###1|||group###12###1`); any other separator is refused. The value is the whole list: read it with `getFormSettings` first, send it back together with the new entry, and confirm the result by signing in as that person. A fourth level, `owner_access_managers`, is not covered here.

**Group ownership (`owner_access_group`) is the middle ground: set it up at form creation.** Between `public` (everyone with form access sees every row) and `owner_access` (each row visible to its owner and the people on the see-every-record list) sits group ownership: a row is owned by a permission group, and every member of that group sees it. A user in several groups sees the union of their groups' rows; ordinary non-members see nothing. Test it with two ordinary accounts, one in the owning group and one outside it, and not with an admin session. Set it up in this order: choose `access_level=owner_access_group` up front, before any records exist, and pair it with a `dropdownownergroup` owner field. A row's owning group is set when the row is written, so enable group ownership at form creation: if you switch a form that **already holds records** to `owner_access_group`, those existing records won't appear under any group, even to the right members. Enabling it first avoids that. It is the right tool for group-shared, approver, and reviewer workflows.

> **The `dropdownownergroup` field is what makes the level work.**
> The row filter keys off that field's **type**, not its name. Give the form an owner field of type
> `dropdownownergroup` before the first record. A record saved without one belongs to no group, so
> nobody sees it until the form is set to `public` (below).
>
> **Prove the form works before you put real data in it.** It takes one record: write a
> throwaway row with a group you belong to, read it straight back, and delete it. If the read returns
> nothing, correct the owner field or the access level before real data goes in.
>
> ```text
> createRecord  id_form=<id>  owner=<a group you are in>  <other fields>
> getRecords    id_form=<id>              # expect count >= 1. count 0 means stop and fix the form.
> deleteRecord  id_form=<id>  id_row=<the id you just got>
> ```
>
> Do this after creating the form and again after any change to the owner field or the access level.
> The read-back is the check.
>
> Before you go looking for rows that already exist without an owning group:
>
> - `updateRecord` on those rows is **denied** (`"Record not found or access denied"`), so you cannot
>   write a group into them while the form is `owner_access_group`, and adding a `dropdownownergroup`
>   field afterwards leaves the new field empty on them.
> - **The data is readable again with `access_level=public`.** Set it with `updateForm` and every row
>   reappears with its values intact, so nothing is lost and you can export it. While the form is
>   `public` you can set the owner field on each row; it saves and reads back correctly.
> - **Then re-derive the owners.** `repairRecordOwners` re-derives each record's owner from its owner
>   field, for records saved before the field existed. Run it with `dry_run=1` first and read `changed` and `unresolved`.
> - **Rows it cannot resolve:** set the form to `public`, export them, correct the owner field's
>   type, set the form back to `owner_access_group`, then **re-create** those records with a valid
>   `owner`. Re-created rows get new `id_row` values and new server timestamps, so update anything
>   that references the old ids. New records written after the fix behave normally.
>
> Reassigning a row between groups later is fully supported: `updateRecord` with a different
> group name moves it, and members of the new group see it immediately.
>
> **Keeping the owner field out of the user's way: use `is_readonly=1` or `field_masked=1`. Never
> `user_groups`.** The first two leave group ownership working and the API can still write the value.
> Both are display-level settings: the value still comes back in `getRecords`, so treat them as
> "not editable / not shown in the UI", not as a way to keep the owning group out of an API
> response.
> With `user_groups` on the owner field, the owning group is taken only from writers in the listed
> groups, and every other save goes to the writer's own groups.
>
> If a diagnosis is what you need rather than a fix, read one row with `getRecord(id_row=…)`: that
> method returns `"Record not found or access denied"` where `getRecords` reports an empty success,
> which tells you the empty result is an access decision rather than an empty form.

```bash
# User-scoped ownership (pairs with access_level=owner_access). Auto-populates.
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createFieldMapping" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" \
  -F "field_name=owner" \
  -F "field_type=dropdownowneruser" \
  -F "field_label=Owner"

# Group-scoped ownership (pairs with access_level=owner_access_group). Caller passes the value.
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createFieldMapping" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" \
  -F "field_name=owner" \
  -F "field_type=dropdownownergroup" \
  -F "field_label=Owner"
```

When using the group flavor, every `createRecord` / `updateRecord` needs to pass `owner=<GroupName>` explicitly: JET does not infer the group from the calling user's role memberships.

**Reference: friendly name → internal type mapping for every system field:** see the System / auto section of [field-types.md](field-types.md).

**Creating a subform (worked recipe)**

A subform is a regular form table with `form_type=subform`. Name its owning form on the same `createForm` call and the form-level linkage is stored right away: `getFormsList` reads it back on the subform's row as `id_parent_form`, and the JET UI shows the subform under its owning form. One call is enough.

> **Send the owning form as `id_form`, and read the linkage back.** `id_form` is the spelling to use
> on `createForm` (`id_parent_form` works too). The answer holds the new
> `id_form`, not the linkage, so confirm `id_parent_form` with `getFormsList`: `0` means not linked yet. (On `updateForm`, use `id_parent_form`: see re-binding
> below.)

```bash
# 1) Create the subform and bind it to its owning form in one call.
#    id_form here is the owning form's id_form.
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createForm" -F "project=myproject" -F "session_key=$SK" \
  -F "form_name=Order Lines" -F "form_type=subform" \
  -F "id_form=42"
# response: { "status":"success", "message":"Form created successfully", "id_form": 43 }
# getFormsList now shows this subform's row with id_parent_form=42.

# 2) Add fields to the subform
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createFieldMapping" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=43" -F "field_name=Item" -F "field_type=text"

# 3) Per-record linkage on the rows themselves:
#    id_form = owning form, id_subform = the subform built above,
#    id_record = the owning-form record this sub-row attaches to.
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createSubformRecord" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" \
  -F "id_subform=43" \
  -F "id_record=100" \
  -F "Item=Widget A"
```

**Re-binding an existing subform.** To move a subform to a different owning form, or to bind one that was created without an owning form, use `updateForm`:

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updateForm" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=43" -F "id_parent_form=42"
# response: { "status":"success", "message":"Form updated successfully" }
```

Two levels of linkage to keep straight:

| Where | Set by | Visible via |
|-------|--------|-------------|
| Form-level (subform's owning form) | `createForm form_type=subform id_form=<owner>`, or `updateForm id_form=<sub> id_parent_form=<owner>` to change it later | `getFormsList` → subform row's `id_parent_form` |
| Record-level (each subform row's owning-form record) | `createSubformRecord id_form=<owner> id_record=<owner_row>` | `getSubformRecords` (rows nested under each owning-form record) |

**Always name the owning form when you create a subform.** A subform created without it comes back `"status":"success"` with a new `id_form` and a linkage of `0`. Record CRUD keeps working in that state (the per-record linkage from step 3 carries it), and the JET admin UI shows the subform under an owning form once the linkage is set; `updateForm` binds it at any time.

**Verify:** `getFormsList` should show the subform's row with `id_parent_form=<owner>`. **Check this every time**: a linked and an unlinked subform return the same `createForm` response, so the read-back is what tells them apart. `getSubformRecords` on the owning form should show linked sub-rows once you've added some via step 3.

**For subform: assign roles separately**

Subforms do not inherit role permissions from the owning form. After creating a subform, update each relevant role to grant access on the new subform; otherwise users with access to the owning form will receive `"No access to subform"` on sub-record methods. Do this in the JET admin UI or with `updatePermissionGroup`: see [Permission groups](permission-groups.md#permission-groups). See [`/jet-api-v3 → Permissions & roles`](../../jet-api-v3/references/permissions.md#permissions--roles) for the role design rules.

**Verify:** (1) `getFormInfo(id_form=<response.id_form>)` returns the form with correct `form_name` and `access_level`. (2) After adding audit fields, `getFieldMappings(id_form)` lists all fields you created with matching `field_type`. (3) End-to-end: `createRecord` against the new form via V3, then `getRecord(id_row)`: it should show `Created_By` and `Time_Created_Server` filled in (proves audit fields wired correctly). If you also added a `dropdownowneruser` owner, it should populate to the calling user's `"FirstName LastName"`.
