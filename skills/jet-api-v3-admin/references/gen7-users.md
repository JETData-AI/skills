# jet-api-v3-admin: On a Gen7 server: user accounts and app managers

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## On a Gen7 server

### User accounts

```bash
# NEW_USER_PASSWORD comes from your own secure source; never type a password into a command you keep.
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=createUser" -F "project=myproject" -F "session_key=$SK" \
  -F "username=asmith" -F "email=asmith@example.com" -F "password=$NEW_USER_PASSWORD" \
  -F "first_name=Alex" -F "last_name=Smith" -F "user_type=user" -F "id_groups=12,15"
```
```json
{ "status": "success", "message": "User created successfully", "id_user": 279 }
```

| Method | Params | Notes |
|---|---|---|
| `createUser` | `username`, `email`, `password`, `first_name`, `last_name`, `user_type` (`user` or `admin`), `id_groups` (comma list of permission group ids), `remarks`, `request2fa` | User name 3 to 50 of letters, digits and `. _ @ -`; user name and email must be new (`Username already exists`, `This email address already exists`); the password must meet the site's rule (`Password must be at least 8 characters`). Since extension 1.61.0 a name an active person has is refused (`code: name_in_use`); a name someone used to have is accepted and the answer says `name_used_before: true` |
| `checkPersonName` | `first_name`, `last_name`, `id_user` (the account being named; leave out for a new one) | Before a save: `in_use` (refused), `used_before` (accepted, but the new name is then not shown on records). For one's own account `in_use` also covers a name another account had |
| `createUser` with `welcome=1` ○ | adds `welcome_url_base` (the site's own password reset page) | Emails the person a one-time link, good for 7 days, to choose their own password. `password` may then be left out. If the email cannot be sent, the account is not created |
| `sendWelcomeEmail` ○ | `id_user`, `welcome_url_base` | The same email for an account that already exists |
| `getUsers` | `search`, `is_active`, `limit` (default 100, at most 1000), `offset` | `users`, `total`. Never a password hash, key or code |
| `getUser` | `id_user` | `user: {id_user, username, email, first_name, last_name, user_type, is_active, last_login_time, create_time, remarks, id_groups, photo, request2fa, request2faMethod, has_device, groups: [...]}` |
| `updateUser` | `id_user` and any of `username`, `email`, `first_name`, `last_name`, `user_type`, `id_groups`, `remarks`, `photo`, `request2fa`, `request2faMethod` | Answers `updated: ["first_name", "remarks"]`, the fields it changed. A new name follows the `createUser` rule (an admin naming someone else); one's own new name may not be one another account has or had |
| `setUserActive` | `id_user`, `is_active` (1 or 0) | There is no delete: an account is switched off. Switching one off also removes that person's trusted devices and passkeys |
| `adminSetPassword` | `id_user`, `new_password` (not `password`: see the next section) | The same password rule as `createUser`. Answers `Password set successfully` with `id_user`. For one's own account it answers `Use changePassword for your own account` |
| `get2FAStatus`, `set2FA` ○ | `id_user`; `enabled` (1 or 0), `request2faMethod` (0 device, 1 email) | `enabled`, `method`, `global_required`, `has_email`, `has_device`, and the passkey flags |

Two guards hold on every one of these: a change that would leave the site with no active admin is
refused, and nobody can change their own `user_type` or switch themselves off. A non-admin may call
`getUser` and `updateUser` for their own account only. Every write lands in the audit log
(`getActivityLogs`).

### People methods: JET 6.1 next to Gen7

Some JET 6.1 builds have account methods too: `createUser`, `getUser`, `getUsers`, `updateUser`,
`setUserActive`, `adminSetPassword` and `deletePermissionGroup`, beside the group methods every build
has. The 82-method build has only the group methods, so check `available_methods`. One script can run
on both engines. Each method does the same job on both, but three things are done differently. The
JET 6.1 column below is from a JET 6.1 build with the account methods, compared call by call with a
Gen7 server on 20 Nov 2026; the Gen7 column was checked against engine extension 1.94.0.

| What | JET 6.1 (a build with the account methods) | Gen7 server |
|---|---|---|
| **1.** The new password in `adminSetPassword` | `password` | `new_password`. Gen7 uses that name for every call that replaces a password (`changePassword`, `resetPassword`, `adminSetPassword`), and `password` only where the first password is set (`createUser`) and at sign-in (`authenticate`). A script for both engines picks the name by engine (`getApiInfo` answers only on Gen7), or sends both names with the same value, since each engine reads its own name |
| `adminSetPassword` messages | `Password updated successfully`; missing value: `Password is required` | `Password set successfully` (with `id_user`); missing value: `new_password is required` |
| **2.** What `updateUser` answers | The whole user object | `id_user` and `updated`, the list of fields it changed (`name_used_before: true` when that applies). Read the person again with `getUser` |
| **3.** A first and last name another active person has (`createUser`, `updateUser`) | Accepted | Refused with `code: name_in_use`, also when only capitals or spaces differ. Gen7 gives records to a person by name, so a name is held by one active person at a time: add something that tells the two apart, such as a middle initial. Check first with `checkPersonName`. People who already share a name when a site moves to Gen7 keep their accounts; only a new account, or a rename to a name an active person has, is refused |
| `getUser` without `id_user` | `id_user is required and must be a positive integer` | `id_user is required` |
| Fields only Gen7 adds | None | `has_device` in `getUser` and `getUsers`, `id_app` in `createPermissionGroup` and `getPermissionGroups`, `code` on some refusals. A script that reads only the fields it knows is not affected |

Answered the same on both, apart from the rows above: `createUser`, `getUser`, `getUsers`,
`getUserInfo`, `updateUserGroups`, `setUserActive`, `createPermissionGroup`, `updatePermissionGroup`,
`deletePermissionGroup`, and the refusals for not found, already exists, `confirm_name` does not match,
and `Admin privileges required`.

Messages differ between the engines, and may change between builds. Branch on `status`, and on `code`
where one is given, never on the message text.

### App managers: one app each

An **app** is a group of forms (the forms that share a `group_name`). A project admin can make an
ordinary user the app manager of one app (Builder > Apps > App managers in JET7), with any of four options:

| Option | Lets the app manager |
|---|---|
| `forms` | Build in that app: create, change, delete and restore its forms and fields, their settings and order |
| `access` | Manage that app's own permission groups and who is in them (people are picked by name only) |
| `records` | Read and write every record of the app's forms |
| `data` | Read, export and report on the app's records |

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=setAppManager" -F "project=myproject" -F "session_key=$SK" \
  -F "group_name=Sales" -F "id_user=279" -F "forms=1" -F "records=1" -F "access=0" -F "data=0"
```
```json
{ "status": "success", "message": "asmith is now an app manager of Sales", "id_app": 156, "id_user": 279, "options": ["forms", "records"] }
```

| Method | Who | Params and answer |
|---|---|---|
| `setAppManager` | Project admin | `id_app` or `group_name`, `id_user`, and `forms`, `access`, `records`, `data` as 1 or 0 (at least one 1). Call again to change the options |
| `removeAppManager` | Project admin | `id_app` or `group_name`, `id_user`. Takes every right of that app away at once |
| `getAppManagers` | Project admin, or an app manager for their own apps | `apps: [{id_app, name, forms, managers: [{id_user, username, first_name, last_name, is_active, options, granted_at}]}]` |
| `getMyAdminScope` | Anyone | `project_admin`, `app_manager`, `apps: [{id_app, name, options}]`: what the caller administers |

A refused call of an app manager says why, and carries a `code`:

| Answer | `code` | Other fields |
|---|---|---|
| `You manage Sales, but this needs Forms there.` The form (or group) is in their app; the option is not ticked | `app_right_missing` | `option`, `id_app`, `app` |
| `This needs Access, which you do not have in any app you manage.` A call that is about no one form, such as the list of groups or the Trash | `app_right_missing` | `option` |
| `That is outside the apps you manage` A form of another app, or one that is not there. Of several forms, one outside is enough | `outside_your_apps` | none |

The fix for `app_right_missing` is that a project admin ticks the option, not that the form moves to another app. Anyone who
manages no app still gets `Admin privileges required`, and everything not listed above stays with project admins.

Renamed in engine extension 1.104.0 (25 Nov 2026), from `setAppAdmin`, `getAppAdmins` and `removeAppAdmin`: an old name answers
`code: method_renamed` with the new name in `replaced_by` and does nothing. Two answer keys are new as well, and a key that is
gone gives no error: `getAppManagers` lists people under `managers` (was `admins`), and `getMyAdminScope` answers
`app_manager` (was `local_admin`). On an older engine use the old names; `getApiInfo` lists the methods.
