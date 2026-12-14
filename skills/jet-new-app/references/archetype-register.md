# jet-new-app: Archetype: register

> Part of the `jet-new-app` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Register

A master list of things that exist. Assets, inventory, staff directory, product catalogue. No lifecycle — that's what separates it from a Tracker.

**Core fields**

| `field_name` | `field_label` | `field_type` | Why |
|---|---|---|---|
| `Name` | Name | `text` | the human handle |
| `Code` | Code | `text` | asset tag / SKU / employee no. Set `is_unique` — a register with duplicates isn't a register |
| `Category` | Category | `dropdownprepopulated` | how they'll filter it |
| `Notes` | Notes | `textarea` | there is always a notes field |

Plus the four audit fields.

**Interview**

1. What are you keeping a list of? → `form_name`
2. Does each one have an ID or code you already use? → `Code`, `is_unique`
3. How do you group them? → `Category` options
4. What do you need to know about each one? → the rest
5. Photos or documents per item? → `camera` for a photo, `file` for a document, `resource` for a multi-file room

**Automations**

Usually none. A register records what is, it doesn't react. Don't add triggers to justify the section.

**UI**

Native list view with search is genuinely good for this. Custom UI only for a public-facing catalogue.
