# jet-api-v3-admin: On a Gen7 server: sign-in security

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## On a Gen7 server

### Sign-in security: passwords, the second step, passkeys and devices

Added across extension 1.41.0 - 1.51.0. **Everything here is off by default**, and a site that leaves
it off behaves exactly as JET 6.1 does. Read the policy before you change anything:
`getSecurityPolicy` answers without a session (the strength rules alone, for a sign-up or reset page)
and with one (the rules, the caller's own state, and for an admin a site summary).

> ⚠️ **Every policy change needs the admin's password again** (engine 1.53.0). `setSecurityPolicy`,
> `setTrustedDeviceSettings`, `setPasskeySettings`, `setDeviceExempt`, `signEveryoneOut`, and
> `updateSystemSettings` when it changes `passwordMinLength`, `passwordHistoryCount` or `request2fa`,
> all refuse without **`current_password`**: `{"status":"error","code":"password_again_needed"}`.
> It is read from the POST body only, so it never lands in an access log as part of an address. A
> wrong one is audited and **counts towards the account's lock-out like a wrong sign-in** (10 wrong
> per 15 minutes, then `too_many_attempts`); correct ones are not counted, so saving several
> settings in a row is never slowed. A change that makes a rule **weaker emails the site's admins**,
> and the reply says so in `weakened` and `admins_emailed`.
>
> **The parameter is not always called the same thing.** The policy setters above take
> `current_password`. The personal second-step methods that re-ask — `totpSetupStart`,
> `totpRemove`, `recoveryCodesNew` — take plain **`password`**. Both answer
> `code: password_again_needed`, so branch on the code and send the right key.

> ⚠️ **Before switching any of this on, exempt your integration accounts.** A second step or a
> trusted-device mode turns `authenticate` into the *first* of two steps. Every script that signs in
> with a username and password — seeding, deployment, this skill's own examples — stops working the
> moment the policy covers its account. `setDeviceExempt id_user, exempt=1` for devices; for the
> second step, keep the account outside the covered group. Switch on, then test one script, then
> widen.

**The policy** (1.49.0 passwords, 1.51.0 the second step):

| Method | Who | What it does |
|---|---|---|
| `getSecurityPolicy` | anyone; more with a session | `policy.passwords` (`min_length`, `need_upper`, `need_lower`, `need_digit`, `need_symbol`, `history`, expiry), `policy.two_step` (`level`, `methods`, `methods_default`, `methods_known`), `set_by`. With a session, `me` adds the caller's `password_expires_at`, `password_expired` and `second_step`. For an admin, `admin` adds `renewal_started_at` and `locked_accounts`. Also takes a `change_token` instead of a session, for the forced-change page |
| `setSecurityPolicy` ○ | admin | `min_length`, `history`, `tfa_level`, `tfa_methods`. Answers `changed`, `warnings`. Refuses with `email_not_configured` (a method needs mail that is not set up), `passkeys_off` (a method the site has disabled) or `you_need_setup` (**an admin cannot impose a second step they have not set up themselves**) |
| `getUserSecurity` | admin | One account: `security` (`password_expires_at`, `locked`, `locked_until`, `wrong_passwords`) and `second_step` (`covered_by_policy`, `methods_ready`, `totp_set_up`, `recovery_codes_left`) |
| `adminUnlockUser` ○ | admin | Clears a lock-out. Takes `id_user` and the admin's own `password` again (`password_again_needed` if missing) |
| `changeExpiredPassword` | **no session** | The forced-change path. `change_token` (handed out when a sign-in meets an expired password) + `new_password`; answers a full sign-in (`session_key`, `user`, `user_type`). Refusals carry `code: password_policy` with the rule that failed, or `password_change_token_invalid` |

Every password rule refusal, anywhere in the API, now carries `code: "password_policy"` and the rule
id. Check `code`, not the message text.

**Authenticator app (TOTP) and recovery codes** — 1.51.0, all for the signed-in caller:

| Method | Takes | Answers |
|---|---|---|
| `totpSetupStart` | — | `secret`, `secret_groups`, `otpauth_uri` (for the QR), `issuer`, `account`, `algorithm`, `digits`, `period`, `expires_in`, `replaces_existing`. The set-up window expires |
| `totpSetupConfirm` | `code` | `totp_set_up`, `recovery_codes` (**shown once**), `recovery_codes_left`, `second_step_passed`. `totp_setup_expired` if the window closed |
| `totpVerify` | `code` | `verified`, `second_step_passed`. `totp_not_set_up`, or `method_not_allowed` if the policy excludes it |
| `totpRemove` | — | `removed`. Refused `tfa_locked_by_policy` when the policy requires it |
| `recoveryCodesNew` | — | A fresh `recovery_codes` set, invalidating the old |
| `recoveryCodeVerify` | `code` | `verified`, `recovery_codes_left`, `second_step_passed` |
| `adminResetSecondStep` ○ | admin: `id_user`, `remove_passkeys` | Clears someone's second step. Refused `tfa_reset_self` — **an admin cannot reset their own** |

The second step lives in the session key itself (part 6), so a key that has not passed it is
*restricted*: `getSecurityPolicy` hides the admin part from it, and other admin methods refuse.
`get2FAStatus` reports where the caller stands: `policy_level`, `methods_allowed`, `methods_ready`,
`second_step` (`not_asked`, …), `totp_set_up`, `recovery_codes_left`.

**Passkeys** (1.42.0). JET stores public keys only; the private key never leaves the device. Settings
are `allow`, `passwordless`, `require_admins`, `unused_days`, `reset_removes`, and `rp_id` — the
host the passkey is bound to, which the server derives from its own hostname. A passkey made against one `rp_id` does
not work on another host, so **a site that changes hostname invalidates every passkey**.

**`require_admins` is kept by the server (engine extension 1.178.0 or later, 11 Dec 2026).** With passkeys
allowed, `require_admins` on and passkeys among the allowed second steps, a project admin who signs in any way
but with a passkey (`authenticate`, `ssoLogin`, `changeExpiredPassword`) still gets `status: success` and a
`session_key`, and the answer adds `passkey_required: true`. That key opens only `get2FAStatus`,
`getPasskeyStatus`, `passkeyStepOptions`, `passkeyStepVerify`, `getSecurityPolicy` (without the admin part) and
`logout`, and `passkeyEnrolOptions` / `passkeyEnrol` only while the person has no passkey at all. Every other
method answers:

    {"status":"error","code":"second_step_needed","methods":["passkey"],"reason":"passkey_required",
     "message":"This project requires admins to use a passkey. Use your passkey to finish signing in."}

or, for a person with no passkey yet, `code: second_step_setup_needed` and "This project requires admins to
use a passkey. Add a passkey to finish signing in." Passing an emailed code or an authenticator code does not
free the key: only `passkeyStepVerify` does, and the keys made from it (`renewSession`) stay free. Before
1.178.0 only the JET7 screens applied the rule, and a password alone gave a full session.

- The rule is read at every call: switching it off, or the person no longer being an admin, frees a held key
  at once. A key issued before the rule was switched on is not held.
- **A script cannot pass a passkey step.** An integration that signs in as a project admin with a password
  stops working when this rule goes on. Before switching it on, move such integrations to an access key
  (`/jet-setup`) or to an account that is not a project admin.
- The older sign-in doors that cannot show a passkey step refuse a covered
  admin: "This project asks for a second sign-in step, which cannot be done here. ..." ○
- Checked on a Gen7 server on 11 Dec 2026.

| Method | Who | Notes |
|---|---|---|
| `getPasskeyStatus`, `listMyPasskeys` | session | `my_passkeys`, `required_for_me`, `signed_in_with_passkey`; `passkeys: []` with the settings |
| `passkeyEnrolOptions` → `passkeyEnrol` ○ | session | WebAuthn create: options carry `challenge`, `challenge_id`, `rp`, `user`, `alg`; enrol returns `attestation_object`, `client_data`, `transports`, `name`. `passkey_refused` on a bad attestation. Enrolling may ask for `password` again |
| `passkeyStepOptions` → `passkeyStepVerify` ○ | session | A passkey **as the second step**. `no_passkeys` if none; `method_not_allowed` if the policy excludes it |
| `passkeySignInOptions` → `passkeySignIn` ○ | **no session** | Passwordless sign-in; answers a full session. `passwordless_off` unless `passwordless` is on |
| `renameMyPasskey`, `removeMyPasskey` ○ | session | `id_passkey`. Removal refused `tfa_locked_by_policy` if it is the caller's only second step |
| `adminRemoveUserPasskeys` ○ | admin | `id_user`; `removed` |

**Registered devices and trusted devices** (1.41.0; three levels since 1.52.0; **two settings since 1.75.0,
15 Nov 2026**). One setting used to answer two questions. Now:

| Setting | Fields | What it does when on |
|---|---|---|
| Registered devices | `registered` (0/1), `enrol` (`self_register`, `admin_approval`; answered as `enrol_way`, also while off) | Only a device registered for a person signs in as that person (what Required was) |
| Trusted devices | `trust` (0/1), `trust_days` (1 to 365, default 30) | A device the person trusted skips the second step until `trust_days` after it was last trusted. Never decides who may sign in |

`setSecurityPolicy` takes them as `td_registered`, `td_enrol`, `td_trust`, `td_trust_days`;
`setTrustedDeviceSettings` as `registered`, `enrol`, `trust`, `trust_days`. Each is off by default and switched
on its own. Switching Registered devices on needs the calling admin's own device proof (`device_needed_first`
otherwise), as Required did. **Kept for older callers:** `td_level` / `level` / `mode` still work (`off` = both
off; `optional` = trust only; `required` or a Required `mode` = registered, with trust off when the site was
not Required before, else unchanged; `td_skip_2fa` / `skip_2fa` sets trust while Registered devices is on), and
the answers still carry `mode`, `level`, `enrol` (null unless registered), `skip_2fa` (1 when both are on) and
`device_skips_code`, derived from the two settings. Older and newer names in one call answer
`{"status":"error","code":"td_fields_mixed"}`. A site that still stores the old rows (`td_mode`,
`td_skip_2fa`) reads the same as before and is rewritten by its next save.

A device entry is **registered** when it was not made with the password only, and **trusted** when its
`trusted_at` is inside the period: the device lists answer `registered` and `trusted_until` per device.
Registering a device never switches the code off; the person ticks once (`trust_device=1` below). A device let
in by emailed code or approval before 15 Nov is asked for the code once more, then can be trusted.
`getTrustedDeviceSettings` also answers `people_without_registered` and `self_registered_devices` (exact
counts for the confirm before Registered devices goes on). `adminResetSecondStep` and a password reset
(`adminSetPassword`, `resetPassword`) end trust on all the person's devices and KEEP the entries (the answer of
the reset carries `removed.trust_ended`; `removed.trusted_devices` is 0); the sessions bound to those entries end.

The verification methods take **`trust_device=1`** — "do not ask for a code on this device" —
alongside the code: `verify2FACode`, `totpVerify`, `totpSetupConfirm`, `recoveryCodeVerify` and
`passkeyStepVerify`. That is how a sign-in page offers the "remember this device" tick.

With it on, a password alone gets no session from a device the site does not know.

| Method | Who | Notes |
|---|---|---|
| `getTrustedDeviceSettings`, `listMyDevices` | session / admin | `mode`, `max_per_user` (5), `idle_days` (90), `max_age_days`, `exempt`, `current_device` |
| `getDeviceChallenge` → `enrolDevice` → `confirmDeviceCode` ○ | **no session** | Enrolment. The device signs a challenge (`key_x`, `key_y`, `signature`, `device_uid`, `device_name`); `enrolDevice` answers `mode`, `step`, `match_code`, `email_hint`, `expires_in`; the emailed code goes back through `confirmDeviceCode`. `device_limit`, `no_email`, `wrong_code`, `enrolment_expired` |
| `getDeviceEnrolmentStatus` ○ | **no session** | `enrol_token`; `state`, `match_code` — poll while an admin approves |
| `trustThisDevice` ○ | session | Three calls: `password` and the device's key (answers `trust_token`, `methods`), then a second check. A new key makes an entry (refused while Registered devices is on: a new device is registered at sign-in); the key of the browser's own entry trusts that entry in place (`in_place: true`, `trusted_until`), only for the entry the session is bound to while Registered devices is on. `already_trusted`, `device_mismatch`, `trust_unavailable` |
| `endDeviceTrust` ○ | session / admin | Ends trust, keeps the entry, signs nobody out. A person: `id_device` of their own entry (or none = the session's device). An admin: any `id_device`, or `id_user` for all of a person's. `ended` |
| `renameMyDevice`, `removeMyDevice`, `removeMyOtherDevices` ○ | session | `removeMyDevice` answers `this_device` so the UI can warn you are removing the one you are using |
| `adminRemoveAllDevices` ○ | admin | `confirm`, `include_mine`; `removed`. Everyone signs in again |
| `setDeviceExempt` ○ | admin | `id_user`, `exempt`; excuses an account from the device gate. Needs `current_password`, and **an admin cannot excuse their own account** (`cannot_excuse_self`) |

### Access keys: the project admin's side

An access key lets an AI tool or a script sign in as a person without a password (how a tool uses one,
and every refusal a key meets: `/jet-api-v3` → [access-keys.md](../../jet-api-v3/references/access-keys.md);
a person's own key methods are there too). Off until a project admin switches it on. Project admins only
(`Admin privileges required` for anyone else), and closed to a session made from an access key
(`access_key_closed`). Checked on a Gen7 server on 8 Dec 2026 (engine extension 1.167.0), except what ○ marks.

| Method | Params | Answer |
|---|---|---|
| `getAccessKeySettings` | none | `on`, `who` (who may hold keys), `who_choices`, `max_keys` (5 active keys a person), `days_default` (90), `calls_per_minute` (300 a key), `levels` (the levels a key may have in this project, such as `["read"]`), `active_keys`, `people_with_keys` |
| `setAccessKeySettings` ○ | `on` (0 or 1) and/or `who` (`admins`, `admins_local` or `everyone`), then the admin's password and a second check | `changed` (in words), `keys_ended`, and the settings as above. Narrowing `who` **ends at once** every key of a person who may no longer hold one; they get a notice. Sending none of the settings: `nothing to change: send on, who and/or max_level` |
| `adminListAccessKeys` | none | `keys`: every person's active keys and those that ended in the last 90 days (at most 500), each as a person's own list shows it plus `id_user`, `username` and `person`; and the settings as above |
| `adminCancelAccessKey` ○ | `public_id` | `cancelled: true` and `key` (`cancelled: false`, "This key had already ended." for an ended one). Its session keys stop at their next call, and the owner is told (not when the admin cancels a key of their own) |
| `adminGetAccessKeyActivity` | `public_id`; `days` (1 to 400, default 30) | As the owner's `getMyAccessKeyActivity`, with every form named and every address shown. `not_found`, "Access key not found." for an unknown `public_id` (checked) |

- `who`: `admins` (project admins only, the default), `admins_local` (also app managers who have Forms,
  Access, Records or Data on an app), `everyone` (every active account). A project admin may always hold keys.
- Changing the settings is confirmed as making a key is: call 1 with `on` / `who` and the `password` in
  the body answers `step: second_step` and an `ak_token`; call 2 (`ak_token`, `send_code=email`) emails a
  code; call 3 sends `ak_token` with `code`, `totp_code`, `recovery_code` or a passkey. **Leave this to the
  admin in JET7**: it needs their password and their second check, which never pass through an AI.
- When the person has no second check that works, `createAccessKey` and `setAccessKeySettings` answer
  `code: confirm_unavailable` with `reason`: `no_email` ("This needs a second check. No code can reach you, as your account has no email address: set up two-step sign-in.")
  or `no_mail_server` ("This needs a second check. No code can reach you: set up two-step sign-in, or have a project admin set the project's mail server.");
  also `setup_first` and `no_account`. Go by `reason`; the sentence changed in engine extension 1.174.1 ○.
- A person's key never appears in any answer, only its `public_id` and a description of it.
