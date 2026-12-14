# jet-api-v3-admin: Creating a form

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Form management (3 + Custom Form trio)

### `createForm`

Create a new form. Note: does NOT auto-create system/audit fields — add them manually via `createFieldMapping`.

**`form_name` is required.** The server rejects an empty or whitespace-only value with `"form_name is required and must be non-empty"`, so every form lands with a real display name in the JET UI sidebar.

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
| `form_name` | Yes | Display name. Use **spaces, not underscores** — `form_name` is human-readable text shown to users in the JET UI sidebar (e.g. `Customer Master`, not `Customer_Master`). Mixed case and apostrophes are fine. |
| `form_type` | No | `form` (default), `subform`, `custom`. Server rejects any other value. |
| `id_form` | No | When `form_type=subform`, the owning form's `id_form`. The linkage is stored on this call and `getFormsList` reads it back on the subform's row as `id_parent_form` — confirm it there. To change it later, use `updateForm` with `id_parent_form`. Per-record linkage on rows is set separately by `createSubformRecord`'s `id_form` + `id_record`. |
| `access_level` | No | `public`, `owner_access`, `owner_access_group` |
| `group_name` | No | Sidebar group label. Same human-readable rule as `form_name` — use spaces (e.g. `Sales Ops`, not `Sales_Ops`). Empty string means ungrouped. |

**After createForm: add system fields manually**

`createForm` doesn't auto-add audit fields. Without them, records won't carry `Created_By` / `Last_Updated_by` / server timestamps.

**Critical: `field_name`, `field_type`, and `field_label` are 3 different things for system fields.** The `field_type` is JET's internal type code (e.g., `userInsert`, `dropdownowneruser`); `field_name` is the friendly name used in API operations (e.g., `Created_By`, `owner`); `field_label` is the display label in UI.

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

**`owner` field — pair the `field_type` with the form's `access_level`.** Two ownership flavors exist; both use `field_name=owner` but differ in `field_type`:

| `access_level` | `field_type` | What gets stored | Auto-populated? |
|---|---|---|---|
| `owner_access` | `dropdownowneruser` | Owning user's `"FirstName LastName"` | Yes — on `createRecord`, when you omit it. Never re-stamped on `updateRecord`, so ownership stays with the original owner however many people edit the row. An explicit `owner=` you send is stored verbatim on either call |
| `owner_access_group` | `dropdownownergroup` | Owning permission group name (e.g. `"Role 1"`) | **No** — caller must pass `owner=<GroupName>` on every write |
| `public` | (omit) | — | — Field genuinely optional; add only if you want to display ownership in the UI |

Both ownership levels filter record visibility — without the matching `owner` column populated, the filter has nothing to compare against. The group flavor validates against existing permission groups (`"Role 1"`, etc.) and rejects group IDs as numbers.

**`owner_access` is absolute — decide with that in mind.** The filter admits the owner and nobody else, and that includes admin accounts: a non-owner's `getRecord` on someone else's row returns `Record not found or access denied`, with no API-side override. It's the right choice for strictly private data, and the wrong one wherever a supervisor, approver, or reviewer has to see the row — reach for `owner_access_group` or a plain text field when work is shared.

**Group ownership (`owner_access_group`) is the middle ground — set it up at form creation.** Between `public` (everyone with form access sees every row) and `owner_access` (each row visible to a single person) sits group ownership: a row is owned by a permission group, and every member of that group sees it. A user in several groups sees the union of their groups' rows; non-members see nothing, admins included unless they're in the group. Set it up in this order — choose `access_level=owner_access_group` up front, before any records exist, and pair it with a `dropdownownergroup` owner field. A row's owning group is set when the row is written, so enable group ownership at form creation: if you switch a form that **already holds records** to `owner_access_group`, those existing records won't appear under any group — even to the right members — until each is re-saved. Enabling it first avoids that. It is the right tool for group-shared, approver, and reviewer workflows.

> **The `dropdownownergroup` field is what makes the level work — without it the form goes quiet.**
> The row filter keys off that field's **type**, not its name. If the owner field is a plain text
> field, or there is no owner field at all, the form still accepts writes and still answers
> `"Record added successfully"` — but `getRecords` then returns `{"status":"success","count":0}` to
> **everyone**, the author and admins included. Nothing reports the misconfiguration.
>
> **Prove the form works before you put real data in it.** This is the one check that catches every
> version of the problem, and it takes one record. Write a throwaway row with a group you belong to,
> read it straight back, and delete it. If the read returns nothing, the form is misconfigured — fix
> it now, while there is no data to strand.
>
> ```bash
> createRecord  id_form=<id>  owner=<a group you are in>  <other fields>
> getRecords    id_form=<id>              # expect count >= 1. count 0 means STOP.
> deleteRecord  id_form=<id>  id_row=<the id you just got>
> ```
>
> Do this after creating the form and again after any change to the owner field or the access level.
> There is no server-side error to wait for, so this read-back is the check.
>
> Two things to know before you go looking for the data:
>
> - `updateRecord` on those rows is **denied** (`"Record not found or access denied"`), so you cannot
>   write a group into them to fix it, and adding a `dropdownownergroup` field afterwards does not
>   rescue rows that already exist — the new field is empty on them.
> - **The data is readable again, but those rows cannot be brought into group ownership.** Set
>   `access_level` to `public` with `updateForm` and every row reappears with its values intact, so
>   nothing is lost and you can export it. What does *not* work is repairing in place: while the form
>   is `public` you can set the owner field on each row and it saves and reads back correctly, but
>   switching the form back to `owner_access_group` hides them all again. A row's owning group is
>   established when the row is **created**, so rows created without one never acquire one.
> - **To genuinely recover:** set the form to `public`, export the rows, correct the owner field's
>   type, set the form back to `owner_access_group`, then **re-create** the records with a valid
>   `owner`. Re-created rows get new `id_row` values and new server timestamps, so update anything
>   that references the old ids. New records written after the fix behave normally.
>
> Reassigning a row between groups later is fine and fully supported — `updateRecord` with a different
> group name moves it, and members of the new group see it immediately. The limitation is only about
> rows that never had an owning group to begin with.
>
> **Keeping the owner field out of the user's way: use `is_readonly=1` or `field_masked=1`. Never
> `user_groups`.** The first two leave group ownership working and the API can still write the value.
> Note that both are display-level settings — the value still comes back in `getRecords`, so treat
> them as "not editable / not shown in the UI", not as a way to keep the owning group out of an API
> response.
> Restricting the owner field with `user_groups` empties the form for **every** caller — including
> members of the group named in the restriction — because a `user_groups`-restricted field is not
> resolved by the API read path, and when the field that carries ownership drops out, the whole row
> drops with it. Restricting the ownership field to managers sounds like a sensible precaution and is
> the quickest way to make a working form return nothing.
>
> If a diagnosis is what you need rather than a fix, read one row with `getRecord(id_row=…)` — that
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

When using the group flavor, every `createRecord` / `updateRecord` needs to pass `owner=<GroupName>` explicitly — JET does not infer the group from the calling user's role memberships.

**Reference: friendly name → internal type mapping for all 12 system fields** (see Field Types section below for complete table).

**Creating a subform (worked recipe)**

A subform is a regular form table with `form_type=subform`. Name its owning form on the same `createForm` call and the form-level linkage is stored right away — `getFormsList` reads it back on the subform's row as `id_parent_form`, and the JET UI shows the subform under its owning form. One call is enough.

> **Send the owning form as `id_form`, and read the linkage back.** `id_form` is honoured on every
> deployment; support for the `id_parent_form` and `form_id` spellings varies, and where a spelling
> isn't recognised the call still returns `"status":"success"` with a new `id_form` while the linkage
> stores as `0`. Using `id_form` keeps one recipe working everywhere, and a quick `getFormsList` check
> confirms it landed. (On `updateForm`, use `id_parent_form` — see re-binding below.)

```bash
# 1) Create the subform and bind it to its owning form in one call
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createForm" -F "project=myproject" -F "session_key=$SK" \
  -F "form_name=Order Lines" -F "form_type=subform" \
  -F "id_form=42"   # ← owning form's id_form (portable spelling)
# response: { "status":"success", "message":"Form created successfully", "id_form": 43 }
# getFormsList now shows this subform's row with id_parent_form=42.

# 2) Add fields to the subform
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createFieldMapping" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=43" -F "field_name=Item" -F "field_type=text"

# 3) Per-record linkage on the rows themselves:
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createSubformRecord" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42"        # ← owning form
  -F "id_subform=43"     # ← the subform we built above
  -F "id_record=100"     # ← owning-form record this subrow attaches to
  -F "Item=Widget A"
```

**Re-binding an existing subform.** To move a subform to a different owning form — or to bind one that was created without an owning form — use `updateForm`:

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updateForm" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=43" -F "id_parent_form=42"
# response: { "status":"success", "message":"Form updated successfully" }
```

Two levels of linkage to keep straight:

| Where | Set by | Visible via |
|-------|--------|-------------|
| Form-level (subform's owning form) | `createForm form_type=subform id_form=<owner>` — or `updateForm id_form=<sub> id_parent_form=<owner>` to change it later | `getFormsList` → subform row's `id_parent_form` |
| Record-level (each subform row's owning-form record) | `createSubformRecord id_form=<owner> id_record=<owner_row>` | `getSubformRecords` (rows nested under each owning-form record) |

**Always name the owning form when you create a subform.** A subform created without it comes back `"status":"success"` with a new `id_form` and a linkage of `0`. Record CRUD keeps working in that state (the per-record linkage from step 3 carries it), and the JET admin UI shows the subform under an owning form once the linkage is set — `updateForm` binds it at any time.

**Verify:** `getFormsList` should show the subform's row with `id_parent_form=<owner>`. **Check this every time** — a linked and an unlinked subform return the same `createForm` response, so the read-back is what tells them apart. `getSubformRecords` on the owning form should show linked sub-rows once you've added some via step 3.

**For subform: assign roles separately**

Subforms do NOT inherit role permissions from the owning form. After creating a subform, update each relevant role in the JET admin UI to grant access on the new subform — otherwise users with access to the owning form will receive `"No access to subform"` on sub-record methods. Roles are managed in the JET admin UI, not via Admin API. See [`/jet-api-v3 → Permissions & roles`](../../jet-api-v3/references/permissions.md#permissions--roles) for the role design rules.

**Verify:** (1) `getFormInfo(id_form=<response.id_form>)` returns the form with correct `form_name` and `access_level`. (2) After adding audit fields, `getFieldMappings(id_form)` lists all fields you created with matching `field_type`. (3) End-to-end: `createRecord` against the new form via V3 — response should populate `Created_By` and `Time_Created_Server` automatically (proves audit fields wired correctly). If you also added `owner`, it should populate to the calling user's `"FirstName LastName"`.
