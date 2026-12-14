---
name: jet-setup
description: 'First-time JETData.AI environment setup. Captures host, project, and user credentials into a project-local `.env`, then verifies the credentials work via V3 authenticate. On a Gen7 project with access keys switched on, it signs in with an access key instead: the person runs jet-key (scripts/jet-key.py) in a terminal of their own and `.env` holds no password. Triggers automatically when `.env` is missing, when JET environment variables are unset, or when an auth call fails. Treat this skill as a knowledge file: adapt the conversation to context, don''t run a fixed script. [v1.12.0 · JET 6.1 + Gen7]'
metadata:
  version: "1.12.0"
  package: "jet-skills-standard"
  package_version: "3.4.0"
  released: "2026-12-11"
  jet_api: "v3"
  jet_verified: "6.1 + Gen7"
  version_check: "jet-start"
---

# JET Setup

> **Skill version 1.12.0** · package `jet-skills-standard` 3.4.0 · released 2026-12-11. Verified against **JET 6.1** (API v3, checked 2026-11-23) and **Gen7** (engine extension 1.98.0, checked 2026-11-23; the passkey rule at 1.178.0, 2026-12-11). Detect the engine before relying on version-specific behaviour: see the engine check directly below.

> **Which engine — check this before anything version-specific.** A major version of `7` proves
> **Gen7** (Gen7 server releases are numbered `7.0.x`). A `6.1.5` proves **nothing**: every Gen7
> server built before that release reports `6.1.5` as well, because Gen7 began as the 6.1 core plus
> an engine extension rather than a renumbered release. `{host}/version.txt` answers **403 on a
> hardened server** (both of the servers checked on 2026-11-23 did), so expect no version at all.
>
> Settle it with one **unauthenticated** call — no username, no password, no session:
> `POST {host}/api_v3/api.php` with `method=getApiInfo` and `project={project}`.
> `"Session key is required"` → **Gen7**. `"Invalid or missing method parameter"` → **JET 6.1**.
> Full check, and what the two engines differ on: [`/jet-start`](../jet-start/SKILL.md) → Version check.


Capture JETData.AI config into project-local `.env` and verify it. Use judgment about phrasing and order — the goal is a working `.env` and a successful auth, not a fixed script.

## When this skill activates

Activate (with or without explicit invocation) when ANY of:

- `.env` missing in current working directory
- Required env vars unset (`JET_HOST`, `JET_PROJECT`, and `JET_USERNAME`, `JET_PASSWORD` unless `.env` says `JET_AUTH=jet-key`)
- A JET API call returned auth error (`Invalid session`, `Invalid credentials`), or `jet-key` stopped with exit 4 (no usable key)
- User explicitly asks to set up or change JET configuration

## First question: an access key or a password?

Ask how the person signs in before asking for anything else:

- **With an access key** (Gen7, in a project where a project admin has switched access keys on). The
  person makes the key in JET7 and hands it to `jet-key`, a small program in this skill's folder. No
  password is stored anywhere and you never see the key. Prefer it for an AI tool where the project allows it.
  Follow "Sign in with an access key" below.
- **With a username and password**: follow "What needs to land in `.env`" below.

Not sure? Access keys need a Gen7 server (the engine check above) and the project's access keys switched
on. Ask the person to open JET7 and look under Profile: if there is no **Access keys** page, use the
password setup.

## Sign in with an access key (Gen7, access keys switched on)

1. **Find jet-key.** It is `scripts/jet-key.py` in this skill's folder, next to this file. Give the person
   its full path. It needs Python 3.8 or later and nothing else. Below, `jet-key` means
   `python3 <full path>/jet-key.py` on macOS and Linux and `python <full path>/jet-key.py` on Windows;
   jet-key prints its own full command in its messages.
2. **Host and project.** Ask for `JET_HOST` and `JET_PROJECT` exactly as in the table below. Run the
   engine check: a JET 6.1 server has no access keys, so use the password setup there.
3. **The person makes a key in JET7**: Profile > Access keys > New key, with a name (the tool's name is a
   good one), a level and an end date. JET7 shows the key once.
4. **The person signs in, in a terminal of their own**, from the project folder:

   ```
   python3 <full path>/jet-key.py login <JET_HOST> <JET_PROJECT>
   ```

   (On Windows: `python` instead of `python3`.)

   They paste the key at jet-key's hidden prompt. A terminal of their own means a separate terminal
   window: not a command you run for them, and not a `!` command in the chat. jet-key takes a key only
   at a hidden prompt in a real terminal, and stops anywhere else.
5. **Write `.env` with no password:**

   ```
   JET_HOST=https://jet.your-company.example/JET
   JET_PROJECT=<project>
   JET_AUTH=jet-key
   ```

   `JET_AUTH=jet-key` tells every JET skill to make calls through jet-key and never through
   `authenticate`. There is no `JET_USERNAME` and no `JET_PASSWORD`. If `.env` still holds them from an
   earlier setup, ask the person whether to remove them.
6. **Verify.** Run `jet-key status` (the key's name, level and end date) and one read,
   `jet-key call getUserInfo`. Tell the person the key's level: a key at level Read only reads and changes
   nothing, and Read only is the level a key gets.
7. Then do "Record the JET version" and "`.gitignore`" below as for a password.

**The key never passes through you.** Never ask for an access key in the chat, and never use one that
appears there, on a command line or in a file. Tell the person that copy is exposed, that they should
cancel it in JET7 (Profile > Access keys) and make a new one. jet-key trades a key twice at login, so the
key that was pasted no longer works anywhere; the key jet-key keeps sits in `~/.jet-key`, readable by that
person only.

| `jet-key login` exits | Meaning | Next step |
|---|---|---|
| 0 | Signed in | Step 5 |
| 3 | Access keys are switched off in this project | **Fall back to the password setup below.** A project admin can switch them on in JET7 |
| 4 | The key is not right, or has ended | The person makes a new key in JET7 and signs in again. If jet-key says a copy was used, tell the person to check Profile > Access keys |
| 5 | The server could not be reached safely | Check the host. jet-key always checks the server's certificate and has no way to skip that |
| 6 | The key folder is not a safe place | jet-key's words name what it found and where. A project marker (`.git`, `.env`, `package.json`) in a folder below the home folder: leave `JET_KEY_HOME` unset, or set it to a new folder directly in the home folder. A synced folder (OneDrive, Dropbox, iCloud, Google Drive): a folder outside it. The home folder itself is a git repository: on Windows use the password setup; on macOS and Linux set `JET_KEY_HOME` to a folder outside the home folder that only the person uses. A file system that keeps no permissions (a Windows drive under WSL): a folder on a local Linux or macOS file system |
| 2 | Already signed in, or not run in a real terminal | `jet-key status --refresh`, or run login in a terminal window |

Finished with the key: `jet-key cancel` ends it in JET and forgets it on this computer.
`forget` only forgets it here: the key still works until it is cancelled in JET7. How to call the API
with a key: [`/jet-api-v3`](../jet-api-v3/SKILL.md) → [access-keys.md](../jet-api-v3/references/access-keys.md).

## What needs to land in `.env`

| Variable | Purpose | Notes |
|----------|---------|-------|
| `JET_HOST` | Full URL with path prefix, no trailing slash | e.g., `https://jet.your-company.example/JET` |
| `JET_PROJECT` | Project name as shown in JET admin | Case does not matter; **surrounding whitespace does** — trim it |
| `JET_USERNAME` | User account for the AI agent to act as | Best practice: dedicated AI user (e.g., `ai_acme_agent`) for clean audit trail |
| `JET_PASSWORD` | Password for that user | Treat as opaque — never validate, never echo |
| `JET_V2_KEY_FORM_<id>` | V2 API keys (one per form) | Optional. Generated UI-only via JET admin (no API endpoint exists) |
| `JET_VERSION` | JET version of the server, for example `6.1.5` | Optional but recommended. Filled by the version check below; the skills use it to decide how to apply (`/jet-start`, Version check) |
| `JET_AUTH` | `jet-key` when the person signs in with an access key | Only on the access-key way (Gen7). Then there is no `JET_USERNAME` and no `JET_PASSWORD` |

`JET_HOST` is the full URL of the JET deployment up to and including its path segment, for example
`https://jet.your-company.example/JET`. The JETData.AI team gives each partner the address and the
account separately; ask for them rather than guessing a host.

Ask the partner which host their project lives on — host role (sandbox vs production) varies per deployment.

Session keys are **transient**. Recompute each Claude Code session via `authenticate`. Never persist to `.env`.

## Security rules (non-negotiable)

These apply during onboarding AND in any future skill invocation:

1. **Never echo the password value back to chat.** Not full, not partial, not length+first-char, not "starts with X" — no leaks of any kind.
2. **Never include password in code examples, comments, or commit messages.** Use `${JET_PASSWORD}` placeholder.
3. **Never log password anywhere except `.env`.** Not chat history, not debug output, not external files.
4. **Never store credentials in `~/.claude/` or other global locations.** `.env` lives at the project root only. (jet-key's own folder `~/.jet-key` is kept by jet-key, never by you.)
5. **If user pastes password mid-chat outside onboarding flow:** warn them to rotate immediately and offer to update `.env`.
6. **Read `.env` values as opaque.** Don't trim, transform, or pre-validate format — let the auth API surface real errors.
7. **Treat the chat input as the user's hand.** When they paste a password, write it directly to `.env` and confirm with a non-sensitive diagnostic only (e.g., "saved, length 14 chars").
8. **An access key is never yours to hold** (Gen7). Never ask for one, never write one to `.env` or any file, never put one on a command line. One pasted into the chat is exposed: tell the person to cancel it in JET7 and make a new one. Never open, list, copy or read `~/.jet-key` (or the `JET_KEY_HOME` folder): only jet-key reads it. Never run `jet-key session` on its own: the session key it prints lands in the chat transcript; put it straight into a variable, and only for a tool that must call the API itself.

## Verify the captured credentials

Always run this after writing `.env`. Auth success is the ground truth that setup worked.

```bash
curl -sX POST "${JET_HOST}/api_v3/api.php" \
  -F "method=authenticate" \
  -F "project=${JET_PROJECT}" \
  -F "username=${JET_USERNAME}" \
  -F "password=${JET_PASSWORD}"
```

Parse the response:

| Outcome | Indicator | Next step |
|---------|-----------|-----------|
| Success | Response contains `session_key`, and no `passkey_required: true` (Common errors below) | Done. Mention `user_type` returned (admin vs user) so user knows their access level. |
| Bad credentials | `"Invalid credentials"` or `status: error` | Re-prompt password (don't show old). Check the username's casing — it must match the account exactly. |
| Wrong project | Auth response is `status: error` and credentials are known to be correct | Re-confirm `project` value with user. Case-sensitive, must match the project exactly as named on the JET deployment. |
| Network/DNS | Connection refused, timeout, DNS failure | URL/host is wrong, server is down, or firewall blocks. Confirm host in browser. |

Don't write `.env` and stop. Always close the loop with the auth check.

## Record the JET version

After the auth check succeeds, read the server's JET version once and store it as `JET_VERSION` in `.env`:

```bash
curl -s "${JET_HOST}/version.txt"          # for example 6.1.5; a 403 or an HTML page means it is not public
```

If the file is not public, try `method=getApiInfo` with the new session (servers with the JET7 engine
extension answer `api_version`), else ask the user. Leave `JET_VERSION` unset rather than guess. The
skills are verified on 6.1; `/jet-start` (Version check) says what to do on other versions. With an
access key, read it through jet-key: `jet-key call getApiInfo`.

## `.gitignore`

After successful auth, ensure `.env` is gitignored:

- If `.gitignore` exists and contains `.env` → fine
- If exists without `.env` → append the line
- If absent → create with `.env`, `.env.*`, `!.env.example`, `.claude/`, plus OS noise (`.DS_Store`, `Thumbs.db`)

## Re-onboarding

When user invokes this skill explicitly (vs auto-trigger), assume they want to reconfigure. Show the current **non-sensitive** values (host, project, username — never password) and ask which they want to change. Walk through only the changed values; re-run auth at the end. With `JET_AUTH=jet-key`, show `jet-key status` instead; a new key means the person runs `jet-key login` again after `jet-key cancel`.

If they're switching projects mid-session: ask whether to overwrite `.env` or save the new config to a separate file. Most common case is overwrite.

## Common errors

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `Invalid credentials` | Username typo, password typo, or wrong case | Re-prompt password, verify username |
| `"Project database not found"` | The `project` value has a leading or trailing space, or names a project that does not exist | Trim the value. Case does not need to match. The param name is `project` exactly — `id_project` and other variants are not read. |
| `"Invalid credentials"` with the right password | Username case does not match | The **username is case-sensitive** (unlike `project`) — enter it exactly as created |
| Connection refused / timeout | Host URL wrong, server down | Confirm by opening host in browser |
| `403 Forbidden` | Network or firewall blocking | Check user's network policy |
| `authenticate` succeeds with `passkey_required: true`, then every call answers `second_step_needed` or `second_step_setup_needed` (`reason: passkey_required`) | Gen7 (engine extension 1.178.0 or later): the project makes its admins use a passkey, and a script cannot | Do not retry. Sign in with an access key (above), or ask for an account that is not a project admin |
| `.env` write permission denied | Working directory not writable | Have user `cd` to a writable path first |

## Cross-references

- [`/jet-start`](../jet-start/SKILL.md) — decision tree for picking the right API after setup
- [`/jet-api-v3`](../jet-api-v3/SKILL.md) — typical first calls (records CRUD)
- [`/jet-custom-ui`](../jet-custom-ui/SKILL.md) — building custom HTML forms
