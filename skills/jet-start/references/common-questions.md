# jet-start: Common questions and which skill answers them

> Part of the `jet-start` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Common questions → which skill

| User asks... | Skill to load |
|--------------|---------------|
| "I need an app that tracks X" / "build me X" | jet-new-app (guided: interview, blueprint, build) |
| "What is JET?" / "What's a subform?" / "Can JET do X?" | jet-faq |
| "How do I authenticate?" | jet-setup (first time), then jet-api-v3 |
| "How do I add a record?" | jet-api-v3 (user-aware) or jet-api-v2 (anonymous) |
| "How do I create a new form?" | jet-api-v3-admin |
| "How do I add fields to a form?" | jet-api-v3-admin |
| "How do I build a custom HTML form?" | jet-custom-ui + jet-brand + jet-ui-quality |
| "The UI looks machine generated" / "button casing is inconsistent" | jet-ui-quality |
| "Layout shifts when a modal opens" / "need a styled dropdown or date picker" | jet-ui-quality |
| "Why isn't my trigger firing?" | jet-automation (check event_type, action_type, conditions; `testTrigger` shows the verdict for one record) |
| "Test this automation before it runs for real" / "what would it delete or send?" | jet-automation (the dry run, `testTrigger`) |
| "Which engine version does this server run?" / "does it have method X?" | jet-start (Version check: `getApiInfo`) |
| "Filter on two fields at once" / "count or sum without reading every record" | jet-api-v3 (`queryRecords`, `aggregateRecords`) |
| "Undo a delete" / "export or bulk-change a very large form" | jet-api-v3 (the record Trash and jobs) |
| "A file link answers 403" | jet-api-v3 (the file gate) |
| "Create a user account by API" / "make someone app manager of one app" | jet-api-v3-admin (`createUser`, app managers) |
| "Restore a deleted form" | jet-api-v3-admin (the Trash for forms) |
| "How do I get records owned by current user?" | jet-api-v3 |
| "Custom form not rendering my JavaScript" | jet-custom-ui (confirm the form is `form_type=custom`, then check JS delivery) |
| "Custom form save fails on big payload" | jet-custom-ui (payload size cap) |
| "My app shows a raw error after it reloads" / "my custom page works on its own but not inside JET" | jet-custom-ui (the page runs in a frame) |
| "Need brand colors / typography" | jet-brand |
