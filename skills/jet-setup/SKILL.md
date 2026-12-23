---
name: jet-setup
description: 'First-time JETData.AI environment setup. Captures host, project, and user credentials into a project-local `.env`, then verifies the credentials work via V3 authenticate. Triggers automatically when `.env` is missing, when JET environment variables are unset, or when an auth call fails. Treat this skill as a knowledge file: adapt the conversation to context, don''t run a fixed script. [v1.13.3 · Gen7]'
metadata:
  version: "1.13.3"
  package: "jetdata"
  package_version: "3.6.1"
  released: "2026-12-23"
  jet_api: "v3"
  jet_verified: "Gen7"
  version_check: "jet-start"
---

# JET Setup

> **Skill version 1.13.3** · released 2026-12-23. Checked against **Gen7** up to engine extension 1.186.0. To read the server's engine extension version, see [`/jet-start`](../jet-start/SKILL.md) → Version check.

Capture JETData.AI config into project-local `.env` and verify it. Use judgment about phrasing and order: the goal is a working `.env` and a successful auth, not a fixed script.

## When this skill activates

Activate (with or without explicit invocation) when ANY of:

- `.env` missing in current working directory
- Required env vars unset (`JET_HOST`, `JET_PROJECT`, `JET_USERNAME`, `JET_PASSWORD`)
- A JET API call returned auth error (`Session timeout`, `Invalid session key`, `Session has been revoked`, `Invalid credentials`)
- User explicitly asks to set up or change JET configuration

## What needs to land in `.env`

| Variable | Purpose | Notes |
|----------|---------|-------|
| `JET_HOST` | Full URL with path prefix, no trailing slash | e.g., `https://jet.your-company.example/JET` |
| `JET_PROJECT` | Project name as shown in JET admin | Letter case does not matter; surrounding whitespace does, so trim it |
| `JET_USERNAME` | User account for the AI agent to act as | Best practice: dedicated AI user (e.g., `ai_acme_agent`) for clean audit trail. Case-sensitive before engine extension 1.182.0 |
| `JET_PASSWORD` | Password for that user | Treat as opaque: never validate, never echo |
| `JET_V2_KEY_FORM_<id>` | V2 API keys (one per form) | Optional. A project admin makes each key, in the form's API key dialog or with `regenerateFormApiKey` (`/jet-api-v2`) |
| `JET_VERSION` | The server's engine extension version, for example `1.178.0` | Optional but recommended. Filled by "Record the engine version" below; the skills use it to decide how to apply (`/jet-start`, Version check) |

`JET_HOST` is the full URL of the JET deployment up to and including its path segment, for example
`https://jet.your-company.example/JET`. Whoever runs your JET server gives you the address and the
account; ask for them rather than guessing a host.

Ask the user which host their project lives on: whether a host is a sandbox or production varies per deployment.

Session keys are **transient**. Recompute each Claude Code session via `authenticate`. Never persist to `.env`.

## Security rules (non-negotiable)

These apply during onboarding AND in any future skill invocation:

1. **Never echo the password value back to chat.** Not full, not partial, not length+first-char, not "starts with X": no leaks of any kind.
2. **Never include password in code examples, comments, or commit messages.** Use `YOUR_PASSWORD` placeholder.
3. **Never log password anywhere except `.env`.** Not chat history, not debug output, not external files.
4. **Never store credentials in `~/.claude/` or other global locations.** `.env` lives at the project root only.
5. **If user pastes password mid-chat outside onboarding flow:** tell them to change it right away and offer to update `.env`.
6. **Read `.env` values as opaque.** Don't trim, transform, or pre-validate format: let the auth API surface real errors.
7. **Treat the chat input as the user's hand.** When they paste a password, write it directly to `.env` and confirm with a non-sensitive diagnostic only (e.g., "saved to .env").

## Verify the captured credentials

Always run this after writing `.env`. Auth success is the ground truth that setup worked.

```bash
curl -sX POST "${JET_HOST}/api_v3/api.php" \
  -F "method=authenticate" \
  -F "project=${JET_PROJECT}" \
  -F "username=${JET_USERNAME}" \
  -F "password=YOUR_PASSWORD"
```

Run it with `YOUR_PASSWORD` replaced by the password stored in `.env`, read in the shell at that moment. Never print the value, and never write it into any other file.

Parse the response:

| Outcome | Indicator | Next step |
|---------|-----------|-----------|
| Success | Response contains `session_key`, and no `passkey_required: true` (Common errors below) | Done. Mention `user_type` returned (admin vs user) so user knows their access level. |
| Bad credentials | `"Invalid credentials"` or `status: error` | Re-prompt password (don't show old). On an engine before 1.182.0, also check the username's capitals. Stop after two tries and ask the person: repeated failures pause sign-in for a while. |
| Wrong project | Auth response is `status: error` and credentials are known to be correct | Re-confirm `project` value with user. Letter case does not matter, but the spelling must match the project as named on the JET deployment, with no leading or trailing space. |
| Network/DNS | Connection refused, timeout, DNS failure | URL/host is wrong, server is down, or firewall blocks. Confirm host in browser. |

Don't write `.env` and stop. Always close the loop with the auth check.

## Record the engine version

After the auth check succeeds, read the server's engine extension version once with `getApiInfo` and
store its `ext_version` as `JET_VERSION` in `.env`:

```bash
curl -sX POST "${JET_HOST}/api_v3/api.php" \
  -F "method=getApiInfo" \
  -F "project=${JET_PROJECT}" \
  -F "session_key=YOUR_SESSION_KEY"
```

`YOUR_SESSION_KEY` is the `session_key` in the answer to the auth check.

If the answer is the error `Invalid or missing method parameter`, or a success without `ext_version`, the server is not Gen7: stop and tell the user, because these skills do not fit it. If there is no answer, ask the user, and leave `JET_VERSION` unset rather than guess. `/jet-start` (Version check) says how to apply the
skills on a build older or newer than the one they were verified on.

## `.gitignore`

After successful auth, ensure `.env` is gitignored:

- If `.gitignore` exists and contains `.env` → fine
- If exists without `.env` → append the line
- If absent → create with `.env`, `.env.*`, `!.env.example`, `.claude/`, plus OS noise (`.DS_Store`, `Thumbs.db`)

## Re-onboarding

When user invokes this skill explicitly (vs auto-trigger), assume they want to reconfigure. Show the current **non-sensitive** values (host, project, username; never password) and ask which they want to change. Walk through only the changed values; re-run auth at the end.

If they're switching projects mid-session: ask whether to overwrite `.env` or save the new config to a separate file. Most common case is overwrite.

## Common errors

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| `Invalid credentials` | Username or password typo (before 1.182.0, also the username's capitals) | Re-prompt password, verify username |
| `"Project database not found"` | The `project` value has a leading or trailing space, or names a project that does not exist | Trim the value. Case does not need to match. The param name is `project` exactly; `id_project` and other variants are not read. |
| `"Invalid credentials"` with the right password | Before engine extension 1.182.0: the username's capitals do not match | Enter the username exactly as created; from 1.182.0 capitals do not matter |
| Connection refused / timeout | Host URL wrong, server down | Confirm by opening host in browser |
| `403 Forbidden` | Network or firewall blocking | Check user's network policy |
| `authenticate` succeeds with `passkey_required: true`, then every call answers `second_step_needed` or `second_step_setup_needed` (`reason: passkey_required`) | Engine extension 1.178.0 or later: the project makes its admins use a passkey, and a script cannot | Do not retry. Ask for an account that is not a project admin |
| `.env` write permission denied | Working directory not writable | Have user `cd` to a writable path first |

## Cross-references

- [`/jet-start`](../jet-start/SKILL.md): decision tree for picking the right API after setup
- [`/jet-api-v3`](../jet-api-v3/SKILL.md): typical first calls (records CRUD)
- [`/jet-custom-ui`](../jet-custom-ui/SKILL.md): building custom HTML forms
