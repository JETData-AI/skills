# JET Starter: working with records

> Part of the `jet-starter` skill. For questions about the user's data.

For look-ups and changes, write a small script in the working folder that uses the kit's helper, run it, and
tell the user the answer in plain words. Example:

```js
// look.mjs
import { auth, call } from './jet-kit/jet.mjs';
await auth();
const f = await call('getForms', {});
const forms = f.data || f.forms;                                 // every form: id_form, form_name, group_name, form_type
const r = await call('getRecords', { id_form: 1, limit: 1000 }); // r.data = records, r.total = how many exist
console.log(forms.length, r.total);
```

| Call | Needs | Gives |
|---|---|---|
| `getForms` | nothing | the forms, in `data` or in `forms` (read whichever is there), with `id_form`, `form_name`, `group_name` |
| `getFormInfo` | `id_form` | `fields`: each field's name, label and type |
| `getRecords` | `id_form`, `limit` (up to 1000), `offset` | `data`, `total`, `truncated` (true when there are more: read the next page with `offset`) |
| `getRecord` | `id_form`, `id_row` | one record |
| `searchRecords` | `id_form` and one `Search_<FieldName>=text` | records containing the text (matching is partial and case-sensitive). Use one filter and narrow the rest in your script |
| `createRecord` | `id_form` and field values by field name | `id_row` of the new record |
| `updateRecord` | `id_form`, `id_row`, the fields to change | success |
| `getSubformRecords` | `id_form`, `id_subform` | the parent records, each with `subform_records` |
| `createSubformRecord` | `id_form`, `id_subform`, `id_record` (the parent's `id_row`), field values | success |

Rules:

- Send field values under the field's **name** exactly as in the spec (for example `Status`), never the label.
- Values: numbers and money as plain digits (`1500.50`), dates `YYYY/MM/DD`, date-times `YYYY/MM/DD HH:MM`,
  dropdowns as one of the options exactly.
- **After every write, read the record back** and confirm the values are there before telling the user it is done.
- Before changing more than a handful of existing records, tell the user what will change and how many, and
  save the current values to a dated file in the working folder first.
- Never delete records or forms unless the user asks for that exact thing; if they do, say what will go and
  ask once to confirm.
- A session ends after a while without use; `auth()` at the start of each script takes care of it.

JET also has a way to accept entries from people without an account (for a public contact form or survey).
It uses a key that a project admin creates for that one form in JET. If the user wants this, explain it
exists and suggest asking their JETData.AI contact to set up the first one with them.
