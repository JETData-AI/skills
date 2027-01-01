# Changelog

All notable changes to the JETData.AI skills are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/).

## [3.6.2] - 2027-01-01

Imported, copied and duplicated automations keep their on/off state from engine extension 7.274.0.

### Changed

- `jet-automation`: `importTriggers`, `copyTriggers` and `duplicateTrigger` keep a paused automation paused from engine
  extension 7.274.0. The skill said that every copy is switched on, which holds only before that version.

### Added

- `jet-automation`: the values `importTriggers` takes for `is_active`, and the message for any other value.
- `jet-automation`: the answers of the three methods, with `inactive_count` and `is_active`, and the answer
  `2 of 3 imported` when an automation could not be stored.
- `jet-automation`: how to import into another project or form with the automations paused, and test them first.

### Skills

| Skill | Version |
|---|---|
| `jet-start` | 2.8.5 |
| `jet-setup` | 1.13.3 |
| `jet-faq` | 1.10.2 |
| `jet-new-app` | 1.12.3 |
| `jet-api-v3` | 2.10.1 |
| `jet-api-v2` | 2.9.1 |
| `jet-api-v3-admin` | 2.8.4 |
| `jet-automation` | 2.6.2 |
| `jet-custom-ui` | 2.6.4 |
| `jet-brand` | 1.11.2 |
| `jet-ui-quality` | 1.10.3 |

## [3.6.1] - 2026-12-23

Sharpens the automation and static-key delete guidance. Lines marked "seen on engine extension 7.235.0" were checked
on that version.

### Added

- `jet-api-v2`: a warning that `deleteRecord` with the main form's key deletes the main record whose id is sent,
  also when `child_form_id` is sent. To delete a subform row, use `searchAndDeleteChildRecords`.
- `jet-automation`: what run history says for each kind of step when a total cannot be worked out.
- `jet-automation`: how `testTrigger` answers for an automation on a schedule that reads such a total.

### Changed

- `jet-automation`: `stop_on_failure` takes `0` or `1`; `true` and `false` without quotes are read only inside
  `import_data`.
- `jet-automation`: `deleteRecord` on a subform row starts `onSubformRowChange` when it is called with the
  subform's own key.
- `jet-automation`: with `stop_on_failure=1`, a failed `moveRecord` step stops the later steps on a static-key
  save too.
- `jet-automation`: a condition whose quotes do not pair up counts as not met.
- `jet-start`: a server on 1.186.0 applies every rule except one that names a later engine extension version.
- `jet-api-v2`, `jet-api-v3`, `jet-start`: the examples of a server address show one path and the general form.

### Skills

| Skill | Version |
|---|---|
| `jet-start` | 2.8.5 |
| `jet-setup` | 1.13.3 |
| `jet-faq` | 1.10.2 |
| `jet-new-app` | 1.12.3 |
| `jet-api-v3` | 2.10.1 |
| `jet-api-v2` | 2.9.1 |
| `jet-api-v3-admin` | 2.8.4 |
| `jet-automation` | 2.6.1 |
| `jet-custom-ui` | 2.6.4 |
| `jet-brand` | 1.11.2 |
| `jet-ui-quality` | 1.10.3 |

## [3.6.0] - 2026-12-22

Adds what changed in the Gen7 engine extension from 1.189.0 to 7.211.0. The extension's numbering went from 1.207.0 to 7.208.0,
so any 7.x is later than every 1.x.

### Added

- `jet-automation`: `stop_on_failure` stops an automation at its first failed step (engine extension 7.211.0).
- `jet-automation`: what happens when `{total:<id_subform>:<field>}` cannot be worked out, and rows saved through the
  static-key API start `onSubformRowChange` (engine extension 1.189.0 and 1.190.0).
- `jet-api-v3`, `jet-start`, `jet-api-v2`: `getSubformRecords` paging, with `page`, `with_total=1` and response
  headers that say when the list is cut (engine extension 1.197.0).
- `jet-api-v3`: a form can ask scripts for a reason before a delete (engine extension 7.209.0).

### Changed

- `jet-automation`: a `sendNotification` step waits like the other waiting steps in an add or update automation
  (engine extension 1.196.0).
- `jet-automation`: the words `and` and `or` inside a quoted value of a condition are compared as written (engine
  extension 1.195.0).
- `jet-api-v2`: a filter value is compared as a number only in a Number or Currency field and as exact text in every
  other field (engine extension 1.192.0).
- `jet-api-v2`: text that holds the word `base64` is stored as text; only a value that starts with a file type and
  `;base64,` is a file (engine extension 1.191.0).
- `jet-custom-ui`, `jet-api-v3-admin`, `jet-start`: `getCustomForm` returns the page exactly as stored, the brackets
  U+3008 and U+3009 included (engine extension 1.193.0).
- `jet-start`: the version check explains the 7.x numbering and what a server later than 1.186.0 must check.
- `jet-api-v2`: the fields JET fills itself name the engine extension that fills them (1.147.0).
- `jet-api-v2`: `deleteRecord` with the main form's key deletes main-form records.
- `jet-automation`: the scheduling paragraph counts three record steps, as its list does; a total named by form
  name stores no total.

### Skills

| Skill | Version |
|---|---|
| `jet-start` | 2.8.4 |
| `jet-setup` | 1.13.3 |
| `jet-faq` | 1.10.2 |
| `jet-new-app` | 1.12.3 |
| `jet-api-v3` | 2.10.0 |
| `jet-api-v2` | 2.9.0 |
| `jet-api-v3-admin` | 2.8.4 |
| `jet-automation` | 2.6.0 |
| `jet-custom-ui` | 2.6.4 |
| `jet-brand` | 1.11.2 |
| `jet-ui-quality` | 1.10.3 |

## [3.5.0] - 2026-12-16

First public release. Written for JET Gen7, up to engine extension 1.186.0.

### Skills

| Skill | Version |
|---|---|
| `jet-start` | 2.8.3 |
| `jet-setup` | 1.13.3 |
| `jet-faq` | 1.10.2 |
| `jet-new-app` | 1.12.3 |
| `jet-api-v3` | 2.9.3 |
| `jet-api-v2` | 2.8.3 |
| `jet-api-v3-admin` | 2.8.3 |
| `jet-automation` | 2.5.3 |
| `jet-custom-ui` | 2.6.3 |
| `jet-brand` | 1.11.2 |
| `jet-ui-quality` | 1.10.3 |

### Packaging

- Claude Code plugin `jetdata`, installable from this repository.
- Agent Skills layout under `skills/`: Markdown only.
