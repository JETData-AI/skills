# JET Starter: when something goes wrong

> Part of the `jet-starter` skill.

| What you see | Cause | What to do |
|---|---|---|
| `No .env file` / `.env has no value for ...` | Step 3 not finished | Create or complete `.env` (Step 3) |
| `Sign-in refused` | Wrong project ID, username or password | Check the project ID and the username (capital letters matter). Ask the user to sign in to JET in the browser to confirm the password, then give it again or retype it in `.env`. Stop after two refusals in a row: more wrong tries can lock the account for a while |
| `could not reach ...` or `not JSON` | The address is wrong, or no connection | Ask the user to open JET in the browser and copy the address from the address bar; put it in `.env` as copied. (`--check` prints the address the kit worked out from it) |
| `this account is not a project admin` | Building needs an admin account | The user asks their project admin or JETData.AI contact |
| `an app named "..." is already in this project` | The name is taken by an app this folder did not build | Choose another app name (and dashboard name) in the spec and run again. Use `--mine` only when the user confirms it is their own app, built earlier with this kit from another folder |
| A message about a device or a network not being approved | The project limits where sign-ins come from | The user asks their project admin to approve this computer, or their JETData.AI contact |
| `... is kept for JET's own use. Choose another name.` | A field name JET reserves | Rename the field in the spec (for example `Details`), run again |
| `The spec needs fixing` followed by a list | The kit's checks | Fix exactly the listed items |
| `PROBLEMS:` in the dry run | The sample data does not match the fields | Fix `seed()`: field names, dropdown options, date formats |
| `wrote N but read back M` | Records did not all arrive | Run the same command again later; if it repeats, tell the user and stop |
| The app opens on a table instead of the dashboard | The dashboard's name lacks the word "Dashboard" | Fix the name in the spec for a new app; for an existing one the user renames the page form in Builder |
| A button on the dashboard opens a new window that asks to sign in | The app was built with JET Starter 1.0.0 or 1.0.1 | Put the kit files of this version in `jet-kit` (Step 2 again; the specs and the records stay), then run `node jet-kit/kit.mjs <spec>.mjs --pages` once for each app (add `--mine` if the app was built from another folder) |
| The page shows "Could not load" | The session ended, or the user lacks permission on a form | Press Refresh; sign in again; a project admin checks the group's permissions |
| A line starting `Assertion failed` after the kit's normal output is complete | A quirk of Node.js on Windows when a program ends | Ignore it and do not show it to the user: if the lines before it are complete (`Connected ...`, or `DONE`), the step worked |
| Anything else | | Show the user the exact line, do not guess. Suggest they pass it to their JETData.AI contact |

Never work around a refusal by trying other accounts, other projects or other addresses.
