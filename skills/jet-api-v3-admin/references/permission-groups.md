# jet-api-v3-admin: Permission groups

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Permission groups

Permission groups — the JET UI calls them **roles** — are created and managed through Admin V3. On the 82-method build the **user accounts** ([gen7-users.md](gen7-users.md)) themselves are created in the JET admin UI (a build that lists `createUser` has methods for them, see the boundary table above), but a group's name, its members, and the forms it can reach are all set here. Pair these with `access_level=owner_access_group` (see the `owner` field notes above) for group-scoped record visibility.

Four methods cover the group lifecycle. The 82-method build has no `deletePermissionGroup`, so a group is retired in the JET admin UI. A build that lists it, and every Gen7 server, deletes a group with `id_group` and `confirm_name` (the group's name, as a check).

### `getPermissionGroups`

List permission groups, each with its members. Pass `id_group` to return a single group.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getPermissionGroups" \
  -F "project=myproject" \
  -F "session_key=$SK"
# add -F "id_group=17" to return just that group
```

### `createPermissionGroup`

Create a group. `group_name` is required; seed the initial members with `users_for_group` (comma-separated user ids).

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createPermissionGroup" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "group_name=Field Techs" \
  -F "users_for_group=23,25"
```

### `updatePermissionGroup`

Rename a group, set its members, or grant it form access. Each field it accepts uses **replace** semantics — the value you send becomes the group's complete new value — so read the current state with `getPermissionGroups` first, then send the full list.

| Param | Sets |
|-------|------|
| `id_group` | Group to update (required) |
| `group_name` | New display name. Send a non-empty value only when you intend to rename; an empty `group_name` is rejected |
| `users_for_group` | Complete member list (comma-separated user ids). Replaces every member, so include everyone who should remain, and pass ids that already exist. Omit the param to leave membership unchanged |
| `permissions_list` | Complete grant string. Entries are `<key>###<0 or 1>`, joined with `|||`. Read the current string, adjust the entries you care about, and send the whole string back |

**Grant keys — form access and each operation on it:**

| Key | Grants |
|-----|--------|
| `f<id_form>` | See the form and read its records |
| `f<id_form>_add` | Create records on it |
| `f<id_form>_edit` | Update records on it |
| `f<id_form>_delete` | Delete records on it |

`f<id_form>` is the gate: without it the user cannot reach the form at all, and the three operation
keys have no effect on their own. Grant exactly the operations a role needs — a role with
`f42###1|||f42_add###1` can open form 42 and submit to it, but cannot change or remove what is there.
Values are strictly `0` or `1`.

```bash
# Read-only on form 21, and submit-only on form 42:
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updatePermissionGroup" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_group=17" \
  -F "permissions_list=f21###1|||f42###1|||f42_add###1"

# Full CRUD on form 42:
#   permissions_list=f42###1|||f42_add###1|||f42_edit###1|||f42_delete###1
```

Denied operations answer with a clear message — `"Permission denied: no add access"` (likewise
`no edit access` / `no delete access`) — while removing the form gate itself returns
`"You have no permission to access this form"` on reads. The string also carries `id<N>###<0|1>`
entries for platform-level privileges set in the JET admin UI; leave those as you found them.

### `updateUserGroups`

Set which groups one user belongs to — the per-user counterpart to `updatePermissionGroup`'s member list, and the most direct path for a single membership change. Takes `id_user` and `id_groups` (comma-separated group ids, replace semantics). It validates the user and every group id, returning an error that names any id it can't find.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updateUserGroups" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_user=23" \
  -F "id_groups=17,18"
```

**Verify:** `getPermissionGroups` (optionally with `id_group=<n>`) shows the expected name, members, and `permissions_list`.
