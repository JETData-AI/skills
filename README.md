# JET Starter skill 1.0.2

_Released 2027-01-01._

A guide to JETData.AI (JET) that lives inside Claude. It greets you, answers your questions about JET, compares
JET with the tools you use today, and builds your first working app in your own JET project: forms, sample data,
a dashboard and a page for each form, in about ten minutes.

This package is the same guide as the single file `JET-Starter-1.0.2.md`, as an installed skill: Claude loads
it by itself in any folder, and loads only the part each moment needs.

## What you need

- Claude Code, or the Code tab of the Claude desktop app
- Node.js 18 or newer (the "LTS" download from nodejs.org)
- Your JET demo account: server address, project name, username and password (in your JETData.AI welcome email)

## Install

| | Command, run in this folder |
|---|---|
| Windows (PowerShell) | `powershell -ExecutionPolicy Bypass -File setup.ps1` |
| macOS, Linux or Git Bash | `bash setup.sh` |

This copies the folder `skills/jet-starter` into `~/.claude/skills`. To install by hand, copy that folder there
yourself, keeping it whole. For one project only, add `-Target <project>\.claude\skills` (PowerShell) or
`--target <project>/.claude/skills` (bash).

## Start

Open a new, empty folder in Claude, start a new session and say **hello JET**. Claude asks your name and takes
it from there. Next time, open the same folder and say hello: it carries on where you stopped.

## What is inside

```
skills/jet-starter/
  SKILL.md        the guide's rules: the welcome, how Claude behaves, quick build and professional app
  references/     building an app step by step, knowing JET, comparing JET, working with records,
                  presenting a demo, your own page, when something goes wrong
  scripts/        the tested build kit (copied into your folder as jet-kit when you build)
```

If a tool offers to shorten the skill for you, decline: the reference files are the guide.

## Help

JETData.AI support, support@jetdata.ai (replies within 1 working day).
