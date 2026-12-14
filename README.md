# JETData.AI skills

Official skills for AI coding agents that build on the [JETData.AI](https://jetdata.ai) data platform.

A skill is a folder of instructions and reference files that an agent loads when a task needs it. With these installed, an agent knows how to sign in to a JET project, read and write records, set up forms and fields, write automations, and ship a custom UI that follows the JET brand, without you pasting API documentation into the chat.

The skills cover JET 6.1 and Gen7. Each skill states the version it was verified against at the top of its `SKILL.md`.

## Install

### Claude Code

```
/plugin marketplace add JETData-AI/skills
/plugin install jetdata@jetdata
```

### Other agents

Any agent that reads the [Agent Skills](https://agentskills.io) format (Codex, Gemini CLI, GitHub Copilot and others) can use the `skills/` folder directly:

```
npx skills add JETData-AI/skills
```

## What is inside

| Skill | Use it when |
|---|---|
| `jet-start` | You are new to JET or unsure which API fits. Start here. |
| `jet-setup` | You need to connect a project and sign in for the first time. |
| `jet-faq` | You want a plain-language answer about what JET is and can do. |
| `jet-discovery` | You are working out what to build before building it. |
| `jet-new-app` | You are building a new app on JET from scratch. |
| `jet-api-v3` | The app has signed-in users: record CRUD, search, subforms, files. |
| `jet-api-v2` | The form is public and anonymous: contact forms, surveys, embeds. |
| `jet-api-v3-admin` | You are creating or changing forms, fields and permissions. |
| `jet-automation` | You are writing or debugging an automation (trigger). |
| `jet-custom-ui` | You are building an HTML app that runs inside a JET custom form. |
| `jet-brand` | You are building any JET interface: colors, type, icons, voice. |
| `jet-ui-quality` | You are building UI and want it to hold up: states, copy, layout. |
| `jet-ui-review` | A screen already exists and you want to know what to fix. |

## Example prompts

- "Which JET API should I use for a public feedback form, and how do I submit a record to it?"
- "Create a Customer Master form with name, email and phone fields, then add the four audit fields."
- "Write an automation that sets Status to Overdue when Due Date has passed."
- "Review this custom form UI against the JET brand and list what to fix first."

## What you need

- A JETData.AI project and an account in it. The skills do not include an account or any credentials.
- An agent that supports skills.

Your credentials stay in your own project's `.env` file. The skills send nothing anywhere on their own: every API call goes from your machine to the JET server you configure. `jet-setup` includes one Python script, `scripts/jet-key.py`, which signs requests with an access key on Gen7 servers. It uses the Python standard library only.

## Troubleshooting

- **The agent does not seem to know JET.** Ask it to load `jet-start`, or name the skill you need.
- **Sign-in fails.** Load `jet-setup`. It explains each sign-in error and what to check.
- **A method behaves differently from the skill.** JET servers differ by version. `jet-start` has a version check; run it and tell the agent which engine your server runs.

## Support

Open an issue in this repository for a mistake in a skill or a request for a new one. For questions about your JET project or account, contact JETData.AI through [jetdata.ai](https://jetdata.ai).

## Contributing

Issues and pull requests are welcome. Changes are reviewed and merged by the JETData.AI team.

## License

The skills are released under the [MIT License](LICENSE). The JETData.AI name and logos in `skills/jet-brand/assets/logos` are trademarks of JETData.AI and are not covered by that license: use them only to build for or refer to JETData.AI.
