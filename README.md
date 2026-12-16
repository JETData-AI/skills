# JETData.AI skills

Official skills for AI coding agents that build on [JETData.AI](https://jetdata.ai), the managed data platform that keeps your data secure while you use AI to build apps.

A skill is a folder of instructions and reference files that an agent loads when a task needs it. With these installed, an agent knows how to sign in to a JET project, read and write records, set up forms and fields, write automations, and ship a custom UI that follows the JET brand, without you pasting API documentation into the chat.

The skills are written for Gen7, the current generation of JET. The engine extension version (for example 1.186.0) is the build your server runs. Each skill whose content depends on the engine version names the version it was checked against, and `jet-start` reads the engine version of your server before relying on anything version-specific.

## Install

### Claude Code

Run this in a terminal:

```
claude plugin marketplace add JETData-AI/skills; claude plugin install jetdata@jetdata
```

Or, from inside a Claude Code session, send these one at a time:

```
/plugin marketplace add JETData-AI/skills
/plugin install jetdata@jetdata
```

The skills then appear as `jetdata:jet-start`, `jetdata:jet-api-v3` and so on.

### Other agents

The skills use the open [Agent Skills](https://agentskills.io) format: each folder under `skills/` is one skill. An agent that reads that format can load them from a copy of this repository; see your agent's own instructions for where skills go.

Tested with Claude Code.

## What is inside

| Skill | Use it when |
|---|---|
| `jet-start` | You are new to JET or unsure which API fits. Start here. |
| `jet-setup` | You need to connect a project and sign in for the first time. |
| `jet-faq` | You want a plain-language answer about what JET is and can do. |
| `jet-new-app` | You are building a new app on JET from scratch. |
| `jet-api-v3` | The app has signed-in users: record CRUD, search, subforms, files. |
| `jet-api-v2` | The form is public and anonymous: contact forms, surveys, embeds. |
| `jet-api-v3-admin` | You are creating or changing forms, fields and permissions. |
| `jet-automation` | You are writing or debugging an automation (trigger). |
| `jet-custom-ui` | You are building an HTML app that runs inside a JET custom form. |
| `jet-brand` | You are building any JET interface: colors, type, icons, voice. |
| `jet-ui-quality` | You are building UI and want it to hold up: states, copy, layout. |

## Example prompts

- "Which JET API should I use for a public feedback form, and how do I submit a record to it?"
- "Create a Customer Master form with name, email and phone fields, then add the four audit fields."
- "Write an automation that sets Priority to High when a ticket's Amount is over 10,000."
- "Build a custom form UI for the Customer Master form that follows the JET brand."

## What you need

- A JETData.AI project on a Gen7 server and an account in it. You sign in with your own account.
- A project admin account, signing in with a password, to create forms, fields, automations and custom pages.
- An agent that supports skills.

Your credentials stay in your own project's `.env` file, and API calls go from your machine to the JET server you configure. The skills are Markdown only: instructions and reference files, with no scripts or programs. Besides them the package holds the plugin's manifest files and its icon. The examples in them are `curl` calls to your own JET server.

## Troubleshooting

- **The agent does not seem to know JET.** Ask it to load `jet-start`, or name the skill you need.
- **Sign-in fails.** Load `jet-setup`. It explains each sign-in error and what to check.
- **A method behaves differently from the skill.** JET servers differ by engine version. `jet-start` has a version check; run it so the agent knows which version your server runs.

## Versions

Releases are tagged, and [CHANGELOG.md](CHANGELOG.md) lists what each one changed. The plugin version in `.claude-plugin/plugin.json` matches the release tag.

## Support

Open an issue in this repository to report a mistake in a skill or to ask for a new one. Fixes ship in the next release. For questions about your JET project or account, write to [support@jetdata.ai](mailto:support@jetdata.ai). To report a security problem, see [SECURITY.md](SECURITY.md).

## License

The skills are released under the [MIT License](LICENSE). The JETData.AI name and logo are trademarks of JETData.AI and are not covered by that license: use them only to build for or refer to JETData.AI.
