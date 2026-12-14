# jet-start: Common questions and which skill answers them

> Part of the `jet-start` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Common questions → which skill

| User asks... | Skill to load |
|--------------|---------------|
| "I need an app that tracks X" / "build me X" | jet-new-app (guided — interview, blueprint, build) |
| "What is JET?" / "What's a subform?" / "Can JET do X?" | jet-faq |
| "How do I authenticate?" | jet-setup (first time), then jet-api-v3 |
| "How do I add a record?" | jet-api-v3 (user-aware) or jet-api-v2 (anonymous) |
| "How do I create a new form?" | jet-api-v3-admin |
| "How do I add fields to a form?" | jet-api-v3-admin |
| "How do I build a custom HTML form?" | jet-custom-ui + jet-brand + jet-ui-quality |
| "The UI looks machine generated" / "button casing is inconsistent" | jet-ui-quality |
| "Review this screen" / "what's wrong with this UI?" / "does this look finished?" | jet-ui-review |
| "Layout shifts when a modal opens" / "need a styled dropdown or date picker" | jet-ui-quality |
| "Why isn't my trigger firing?" | jet-automation (check event_type, action_type, conditions; on a Gen7 server `testTrigger` shows the verdict for one record) |
| "Test this automation before it runs for real" / "what would it delete or send?" | jet-automation (the dry run, `testTrigger`, on a Gen7 server; a scratch record on JET 6.1) |
| "Have AI fill in a field when a record is saved" / "classify or summarise with a model" | jet-automation (the Ask AI step, action type `askAI`, on a Gen7 server) |
| "Is this a JET 6.1 or a Gen7 server?" | jet-start (Version check), then jet-automation (Engine differences) and each API skill's "On a Gen7 server" |
| "Filter on two fields at once" / "count or sum without reading every record" | jet-api-v3 (`queryRecords`, `aggregateRecords`, on a Gen7 server) |
| "Undo a delete" / "export or bulk-change a very large form" | jet-api-v3 (the record Trash and jobs, on a Gen7 server) |
| "A file link answers 403" | jet-api-v3 (the file gate, on a Gen7 server) |
| "Create a user account by API" / "make someone app manager of one app" | jet-api-v3-admin (`createUser`, app managers, on a Gen7 server; `importUsers` or the JET UI on JET 6.1) |
| "Restore a deleted form" | jet-api-v3-admin (the Trash for forms, on a Gen7 server) |
| "How do I get records owned by current user?" | jet-api-v3 |
| "Custom form not rendering my JavaScript" | jet-custom-ui (confirm the form is `form_type=custom`, then check JS delivery) |
| "Custom form save fails on big payload" | jet-custom-ui (payload size cap) |
| "My app shows a raw error after it reloads" / "my custom page works in JET but not in the Gen7 screens" | jet-custom-ui (On a Gen7 server: the page runs in a frame) |
| "Need brand colors / typography" | jet-brand |
