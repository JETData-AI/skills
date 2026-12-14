# jet-start: Building something new

> Part of the `jet-start` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Building something new

First, check the ask has an outcome in it at all. **Can they name what breaks today, who it breaks for, and roughly what it costs?** If not — "we need an attendance app" names a tool, not a pain — load [`/jet-discovery`](../../jet-discovery/SKILL.md) first. It hands back a problem statement with the evidence attached, which is what the build needs to recognize the right shape.

When the ask is an outcome — "I need a form that captures inspections with photos and approvals" — that's a guided flow, not a lookup. Load [`/jet-new-app`](../../jet-new-app/SKILL.md). It recognizes the app's shape, interviews for the details that shape needs, confirms a field blueprint before writing anything, then chains the skills below in order: [`/jet-api-v3-admin`](../../jet-api-v3-admin/SKILL.md) for the forms and fields, [`/jet-api-v3`](../../jet-api-v3/SKILL.md) to prove records flow, then optionally [`/jet-automation`](../../jet-automation/SKILL.md) and [`/jet-custom-ui`](../../jet-custom-ui/SKILL.md) + [`/jet-brand`](../../jet-brand/SKILL.md) + [`/jet-ui-quality`](../../jet-ui-quality/SKILL.md).

When the ask is a question — "what's a subform?", "can JET do file uploads?" — load [`/jet-faq`](../../jet-faq/SKILL.md).

The recipe below is the API contract those steps run on.

### Concrete end-to-end recipe — Inspections + Photos (form ↔ subform)

Tie together the renamed V3 surface in one runnable shell flow. Each step verifies before moving on.

```bash
# HOST = base URL including the deployment path segment.
# Examples: https://jet.your-company.example/JET, https://apps.your-company.example/ims
HOST="https://jet.your-company.example/JET"
API_V3="$HOST/api_v3/api.php"
PROJECT="myproject"

# 0. Auth
SK=$(curl -sX POST "$API_V3" \
  -F "method=authenticate" -F "project=$PROJECT" \
  -F "username=admin_user" -F "password=$ADMIN_PW" \
  | python -c "import sys,json;print(json.load(sys.stdin)['session_key'])")

call() { curl -sX POST "$API_V3" -F "method=$1" -F "project=$PROJECT" -F "session_key=$SK" "${@:2}"; }

# 1. Create owning form
INSP=$(call createForm -F "form_name=Inspections" -F "form_type=form" \
  | python -c "import sys,json;print(json.load(sys.stdin)['id_form'])")

# 2. Add fields on owning form
call createFieldMapping -F "id_form=$INSP" -F "field_name=Site_Name"    -F "field_label=Site Name"    -F "field_type=text"
call createFieldMapping -F "id_form=$INSP" -F "field_name=Inspect_Date" -F "field_label=Inspection Date" -F "field_type=date"
call createFieldMapping -F "id_form=$INSP" -F "field_name=Status"       -F "field_label=Status"       -F "field_type=dropdownprepopulated" -F "dropdowndata=Pending,Approved,Rejected"

# 3. Create photo subform (id_parent_form links it to the owning form)
PHOTOS=$(call createForm -F "form_name=Inspection Photos" -F "form_type=subform" -F "id_form=$INSP" \
  | python -c "import sys,json;print(json.load(sys.stdin)['id_form'])")

call createFieldMapping -F "id_form=$PHOTOS" -F "field_name=Caption" -F "field_label=Caption" -F "field_type=text"
call createFieldMapping -F "id_form=$PHOTOS" -F "field_name=Photo"   -F "field_label=Photo"   -F "field_type=camera"

# 4. (Admin) Wire a trigger that pings n8n when status flips to Approved
call createTrigger -F "id_form=$INSP" -F "trigger_name=Notify on Approved" \
  -F "event_type=update" -F "action_type=httpRequestPOST" \
  -F "action=https://n8n.example.com/webhook/inspections/?id={id_record}&status={Status}" \
  -F "conditions='{Status}'=='Approved'" -F "action_schedule=now" -F "history_status=1"

# 5. (Partner-app) Add an inspection record
ROW=$(call createRecord -F "id_form=$INSP" \
  -F "Site_Name=Acme HQ" -F "Inspect_Date=2026/05/19" -F "Status=Pending" \
  | python -c "import sys,json;print(json.load(sys.stdin)['id_row'])")

# 6. Attach 2 photo subform rows (sets the hidden link to ROW automatically)
call createSubformRecord -F "id_form=$INSP" -F "id_subform=$PHOTOS" -F "Form_Site_Name=Acme HQ" \
  -F "Caption=Front gate" -F "Photo=@/path/to/gate.jpg"
call createSubformRecord -F "id_form=$INSP" -F "id_subform=$PHOTOS" -F "Form_Site_Name=Acme HQ" \
  -F "Caption=Loading dock" -F "Photo=@/path/to/dock.jpg"

# 7. List the inspection with its photos
call getSubformRecords -F "id_form=$INSP" -F "id_subform=$PHOTOS" \
  -F "Form_Site_Name=Acme HQ"
# → { "form_records": [ { "id_row": ROW, "Site_Name": "Acme HQ", ..., "subform_records": [ {...}, {...} ] } ] }

# 8. Approve — fires the trigger
call updateRecord -F "id_form=$INSP" -F "id_row=$ROW" -F "Status=Approved"

# 9. Verify trigger fired (history_status=1 above)
call getTriggerHistoryByForm -F "id_form=$INSP" -F "limit=5"

# 10. Clean up (cascade deletes the linked subform rows)
call deleteRecord -F "id_form=$INSP" -F "id_row=$ROW"
```

What this exercises in one pass: owning-form + subform creation, the `id_parent_form` linkage, `Form_<field>` filter on subform reads, `createSubformRecord` linking by `Form_*` lookup, trigger `httpRequestPOST` with `{id_record}` and `{Field}` templates, cascade on parent delete. If any step's response is not `{"status":"success", ...}`, stop and inspect — don't continue with bad state.
