# jet-api-v3: Field types

> Part of the `jet-api-v3` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Field types reference

Internal name = exact `field_type` string used in `createFieldMapping` (Admin API). Categories below cover the field types you will typically use. Check `field_type` against this reference before sending: the server refuses an unknown string (`Unknown field type: ...`).

### User input (14)

| Internal name | Display | Write format | Validation (V3) |
|---------------|---------|--------------|-----------------|
| `text` | Text | `"Hello World"` | None |
| `textarea` | Textarea | `"Line 1\nLine 2"` | None |
| `numeric` | Number (validated) | `"42"`, `"-999.99"` | Numeric format |
| `email` | Email | `"user@example.com"` | RFC pattern |
| `currency` | Currency | `"15000.50"` (no symbols) | Numeric format |
| `dropdown` | Dropdown (dynamic) | `"Option Value"` | None: users can add freely |
| `dropdownprepopulated` | Dropdown (static) | `"Option A"` | Validated against `dropdowndata` if set |
| `date` | Date | `"2026/04/26"` | `YYYY/MM/DD` |
| `datetime` | DateTime | `"2026/04/26 10:50"` | `YYYY/MM/DD HH:MM` |
| `time` | Time | `"10:50 AM"` or `"14:30"` | Format checked |
| `gps` | GPS | `"1.3521,103.8198"` | Lat,lng format |
| `url` | URL | `"https://example.com"` | URL format |
| `barcode` | Barcode | `"10923810950912"` | None |
| `checkbox` | Checkbox | `"X"`/`"O"`/`"1"`/`"0"`/`"true"`/`"false"` | Validated against this set |

### Media (9)

| Internal name | Display | Read format |
|---------------|---------|-------------|
| `signature` | Signature | An `<img src="uploads/<stored name>" ...>` inside `<center>`: read the `src` |
| `freeDrawing` | Free Drawing | Same as signature |
| `camera-low` | Camera (low res) | Same as signature |
| `camera` | Camera (standard) | Same as signature |
| `camera-hight` | Camera (high res) | Same as signature. The type name is spelt `camera-hight`; `camera-high` is not a type |
| `file` | File Upload | An `<a href="uploads/<stored name>" ...>` link: read the `href` |
| `resource` | Resource Room (multi-file storage) | `"resource-XXXXXXXXXXXX"` (room ID auto-generated on `createRecord`). Use `uploadResourceFile` to add files into the room: see [files-and-rooms.md](files-and-rooms.md). |
| `videoUpload` | Video Upload | Same as file |
| `videourl` | Video URL | Plain URL string as sent (e.g. `"https://youtube.com/watch?v=xyz"`). UI wraps in `<iframe>` for display. |

### Special (1)

Field type that auto-generates a backend room ID on `createRecord` and stores it as the field value:

| Internal name | Display | Read format |
|---------------|---------|-------------|
| `discussion-room` | Discussion Room | `"room-XXXXXXXXXXXX"`, auto-generated on `createRecord`. Drive the thread with the methods in [discussion-rooms.md](discussion-rooms.md) (post / list / search / edit / delete messages). |

(The `resource` room field type is in **Media** above: it auto-generates `"resource-XXXXXXXXXXXX"`.)

### System / auto (13, and `id_row`), read-only

Auto-populated by the server on add/update. Treat these as outputs: values you send for them are not stored. Two exceptions: the owner (below) and the two location fields (after the table).

| Internal name | Display field | Description |
|---------------|---------------|-------------|
| (auto) | `id_row` | Unique record ID |
| `userInsert` | `Created_By` | Creator name (`"FirstName LastName"`) |
| `userUpdate` | `Last_Updated_by` | Last editor name |
| `timestamp` | `Time_Created_Client` | Creation time on the device, when the app sends `device-time` (`YYYY/MM/DD HH:MM:SS`); otherwise the server's time (engine extension 1.186.0 or later) |
| `lastupdated` | `Time_Updated_Client` | The same for the last update |
| `timestampserver` | `Time_Created_Server` | Server-side creation timestamp |
| `lastupdatedserver` | `Time_Updated_Server` | Server-side update timestamp |
| `gps-insert` | `GPS_Created` | GPS at record creation |
| `gps-update` | `GPS_Updated` | GPS at last update |
| `ipInsert` | `IP_Created` | IP at creation |
| `ipUpdate` | `IP_Updated` | IP at last update |
| `dropdownowneruser` | `owner` | Record owner (`"FirstName LastName"`). A new record without one belongs to its creator; a value naming one active person changes the owner when the value changes |
| `dropdownownergroup` | `owner` | Owning permission group, by name (`"Role 1"`). Not filled in by the server: the caller sends the group name |
| `autoincrement` | any name | A per-form counter the server sets on `createRecord` |

From engine extension 1.177.0, `gps-insert` and `gps-update` take the device's position from the
POST key `device-location` (`latitude,longitude`) on `createRecord`, `updateRecord` and `createSubformRecord`, never
from a value sent under the field's name.
