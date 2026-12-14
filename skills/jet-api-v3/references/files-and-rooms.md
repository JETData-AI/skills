# jet-api-v3: Files: file fields and resource rooms

> Part of the `jet-api-v3` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## File attachment via file-type fields

Files attach **directly to a record field** via file-type fields. Add the field with the right `field_type` via `createFieldMapping`, then upload during `createRecord` or `updateRecord` using a multipart part with the field name.

```bash
# Upload during createRecord — Attachment is a field whose field_type is `file`
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createRecord" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42" \
  -F "Title=Q1 Contract" \
  -F "Attachment=@/path/to/document.pdf"
```

**Stored value (on read)** depends on the field type — the server wraps the URL in HTML for in-UI rendering:

| Field type | Use for | Stored wrapper |
|---|---|---|
| `file` | Generic file attachment | `<a href="uploads/YYYYMMDDHHMMSS_<name>.ext" target="_blank" download="<name>.ext"><name>.ext</a>` |
| `videoUpload` | Video file attachment | Same `<a href>` wrapper as `file` |
| `signature` | Drawn signature image | `<center><img style="max-height:200px" src="uploads/YYYYMMDDHHMMSS_<name>.png"></center>` |
| `freeDrawing` | Free-form drawing image | Same `<img>` wrapper as `signature` |
| `camera` | Phone camera capture | Same `<img>` wrapper |
| `camera-low` | Camera with low-res preset | Same `<img>` wrapper |
| `camera-hight` | Camera with high-res preset (typo intentional — NOT `camera-high`) | Same `<img>` wrapper |

Partner code parses the wrapper to retrieve the URL — read the `href` from `<a>` wrappers or the `src` from `<img>` wrappers. The relative path is served at `{host}/{relative_path}` (e.g. with `{host}=https://jet.your-company.example/JET`, the full URL becomes `https://jet.your-company.example/JET/uploads/20260524205130_document.pdf`).

`updateRecord` works the same way — pass the file part on update to replace the existing file in that field. Use this pattern when one record needs one file per field. For multi-file collections per record, use **resource rooms** below.

## Resource rooms (multi-file storage per record)

Per-record file rooms — many files under one room ID. Each record can have a resource room; uploads go into the room via `uploadResourceFile`. Useful when a record needs a collection of files (e.g. contract + appendices + invoices on a single customer record), as opposed to one file per field.

### How it fits together

| Piece | Role |
|---|---|
| `resource` **field type** | Add this field to a form (via Admin `createFieldMapping`). On `createRecord`, the server auto-generates a `resource-XXXXXXXXXXXX` ID and stores it as the field's value. That ID is the room. |
| `uploadResourceFile` | Multipart upload — puts a file INTO the room. The file is stored separately, not on the record. |
| `getResourceFiles` / `getResourceFile` | List/read files in a room. |
| `searchResourceFiles` | Filter files by name across one or more rooms. |
| `getResourceUnreadCount` / `markResourceAsRead` | Per-user unread tracking for the room. |
| `deleteResourceFile` / `deleteResourceFiles` | Remove files from a room. |
| `updateResourceFile` | Edit a file's metadata (description, display name) — not its content. |

### Lifecycle (createField → createRecord → uploadResourceFile → getResourceFiles)

```bash
# 1) Admin — add a resource field to the form
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createFieldMapping" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" -F "field_name=Files" -F "field_type=resource" -F "field_label=Files"

# 2) User — create a record. Server auto-generates the room ID and stores it as the field value.
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createRecord" -F "project=myproject" -F "session_key=$SK" \
  -F "id_form=42" -F "Title=Acme contract"
# Read the record back — Files field contains "resource-XXXXXXXXXXXX"

# 3) Upload files into the room (this is the ONLY way to put files into a resource room).
#    Sending a multipart file part to the resource field on createRecord does NOT put files in the room —
#    the field value just stays as the room ID. Use uploadResourceFile.
curl -X POST "{host}/api_v3/api.php" \
  -F "method=uploadResourceFile" -F "project=myproject" -F "session_key=$SK" \
  -F "id_resource_room=resource-XXXXXXXXXXXX" \
  -F "file=@/path/to/contract.pdf" \
  -F "description=Q1 contract"

# 4) List files later
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getResourceFiles" -F "project=myproject" -F "session_key=$SK" \
  -F "id_resource_room=resource-XXXXXXXXXXXX"
```

### Conventions for this section

> **Always send `id_resource_room` on requests.** Responses now include both `id_resource_room` and the legacy `resource_room_id` (same value) — read either, but send the request param as `id_resource_room`. Some methods require it (`"id_resource_room is required"`); others quietly fall back to an unscoped result if it's missing — so always pass `id_resource_room`. Same convention for files: send `id_file` on requests.

> **File URL base path.** `uploadResourceFile` returns `file_url` shaped `"uploads/YYYY/MM/{epoch}_{rand}_{orig}.ext"`. To fetch the file, compose the absolute URL as `{host}/api_v3/{file_url}` (note the `api_v3` segment — resource-room files are served under it). This differs from file-type-field URLs above, which are served at `{host}/{relative_path}` (no `api_v3` segment). With `{host}=https://jet.your-company.example/JET`, a resource-room file is at `https://jet.your-company.example/JET/api_v3/uploads/2026/05/...`, while a file-type-field upload is at `https://jet.your-company.example/JET/uploads/...`. Don't conflate the two.

### Choosing between file-type field and resource room

| Use case | Pattern |
|---|---|
| One file attached per field (signature, single document, one photo) | File-type field — see **File attachment via file-type fields** above |
| Multiple files attached to one record (contract bundle, photo gallery, project files) | Resource room — `resource` field type + `uploadResourceFile` |
| Reading file metadata in queries / listing all files for a record | Resource room (file-type fields don't expose listing methods) |

### `getResourceRooms`

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getResourceRooms" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42"
```

**Response:**
```json
{
  "status": "success",
  "resource_rooms": [
    { "id_resource_room": "resource-XYZ", "resource_room_id": "resource-XYZ", "id_form": "42", "field_name": "Files", "form_name": "Customers", "file_count": "3" }
  ],
  "total": 1
}
```

### `uploadResourceFile`

Multipart upload to a specific resource room.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=uploadResourceFile" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_resource_room=resource-XYZ" \
  -F "file=@/path/to/document.pdf" \
  -F "description=Q1 contract draft"
```

**Response:**
```json
{
  "status": "success",
  "message": "File uploaded successfully",
  "id_file": 10,
  "file_name": "1779628023_bjF47IrN_document.pdf",
  "file_url": "uploads/YYYY/MM/1779628023_bjF47IrN_document.pdf"
}
```

`file_name` and the last path segment of `file_url` are prefixed with `{epoch}_{8-char-random}_` for collision safety. To fetch the file: `GET {host}/api_v3/{file_url}` (see the URL-base-path note above).

> **Note:** the multipart `file` part has to target the `uploadResourceFile` method directly. Sending a multipart `<field_name>` part on `createRecord`/`updateRecord` where the field's `field_type=resource` does NOT populate the room — the field value just stores the auto-generated room ID. Use `uploadResourceFile` to put files into the room.

### `getResourceFiles`

List files in a room.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getResourceFiles" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_resource_room=resource-XYZ" \
  -F "limit=20"
```

**Response:**
```json
{
  "status": "success",
  "files": [
    {
      "id_file": "10",
      "resource_room_id": "resource-XYZ",
      "file_name": "1779628023_bjF47IrN_document.pdf",
      "file_path": "uploads/YYYY/MM",
      "id_user": "20",
      "description": "Q1 contract draft",
      "date_created": "2026-05-24 21:06:25",
      "file_url": "uploads/YYYY/MM/1779628023_bjF47IrN_document.pdf"
    }
  ],
  "total": "1"
}
```

### `getResourceFile`

Single file metadata.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getResourceFile" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_file=10"
```

### `updateResourceFile`

Update metadata only (`description`, `file_name`). Not the file content.

On a Gen7 server (engine extension 1.168.0 or later) `file_name` changes the name people see, `original_name`,
and never the name on disk: `file_name` in the file list stays the server's own. The new name keeps the file's
own extension (it is added when you leave it off) and is cleaned as an upload's name is; the answer adds
`original_name`. An empty name is refused: `"A file name cannot be empty."` ○ Only the person who uploaded the
file, or an admin, may change it.

### `deleteResourceFile` / `deleteResourceFiles`

Single delete via `id_file`. Bulk via `id_files`:

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=deleteResourceFiles" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_files=[10,11,12]"
```

**Format note:** `id_files` must be JSON array `[1,2,3]` or comma-separated `1,2,3`. Plain single number returns `"Invalid id_files format"` — for one file use `[10]`.

**Read the answer (Gen7, engine extension 1.100.2 or later):** `status` is `success` also when an id is not a file. The message is `"Nothing was deleted"`, `"2 of 3 deleted"` or, when every id was found, `"3 file(s) deleted successfully"`; compare `deleted_count` with what you sent and read `warnings` for the ids not found (code `not_found`). JET 6.1 answers `"0 file(s) deleted successfully"` and names none. One file you may not delete refuses the whole call before anything is removed. On a server before 1.100.2 each item is read as the number it starts with: send whole numbers only.

### `getResourceUnreadCount` / `markResourceAsRead` / `searchResourceFiles`

`getResourceUnreadCount` returns `{ unread_count, id_last_read, last_read_id }` for a given `id_resource_room` — useful for badge UX in custom UIs. Call `markResourceAsRead` with the same `id_resource_room` after the user opens the room. `searchResourceFiles` requires `search_term` and takes `id_resource_room` to scope — always pass `id_resource_room` (without it the search runs unscoped across rooms); returns the same file objects as `getResourceFiles`.
