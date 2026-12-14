# jet-api-v3: Discussion rooms

> Part of the `jet-api-v3` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Discussion rooms (per-record chat threads)

Each record can carry a discussion thread — timestamped messages with author info, plus per-user unread tracking. Add a `discussion-room` field to a form and JET auto-generates a `room-XXXXXXXXXXXX` ID on `createRecord`; that ID is the room. The full message lifecycle — post, list, search, edit, delete — runs through the V3 API, so you can build a chat or comment UI on top of it.

### How it fits together

| Piece | What it is |
|-------|-----------|
| `discussion-room` field type | Add via `createFieldMapping`; auto-generates the room ID on `createRecord` |
| `room-XXXX` ID | Stored as the field's value; pass it as `id_discussion` to every call |
| Room-level methods | `getDiscussionRooms`, `getDiscussionUnreadCount`, `markDiscussionAsRead` |
| Message-level methods | `getDiscussionMessages`, `createDiscussionMessage`, `searchDiscussionMessages`, `updateDiscussionMessage`, `deleteDiscussionMessage` |

### Conventions for this section

> **Always send `id_discussion` on requests.** Responses include both `id_discussion` and the legacy `discussion_id` (same value) — read either, but send the request param as `id_discussion`. Message-level calls identify a message by `id_message`.

> **Message text.** **1000 characters is a hard limit** — 1000 is accepted, 1001 is rejected, on both
> `createDiscussionMessage` and `updateDiscussionMessage`. The rejection reads `"Failed to add message"`
> (or `"Failed to update message"`), which does not mention length, so guard the length client-side and
> show a counter rather than relying on the error to explain itself. **On a Gen7 server a longer message
> is accepted and cut:** 1001 and 1500 characters both answer `Message added successfully` and are stored as their first
> 1000 characters. The counter is the only guard there. A literal `+` in the text is stored as-is — send it directly. Messages are stored as sent — escape them when rendering into HTML so user content displays as text.

### `getDiscussionRooms`

List the discussion rooms on a form. Always pass `id_form`.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getDiscussionRooms" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_form=42"
```

**Response:**
```json
{
  "status": "success",
  "discussions": [
    { "id_discussion": "room-ABC123", "discussion_id": "room-ABC123", "id_form": "42", "field_name": "Chatroom", "form_name": "Customers", "message_count": "5" }
  ],
  "total": 1
}
```

### `createDiscussionMessage`

Post a message to a room. Requires add permission on the owning form.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=createDiscussionMessage" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_discussion=room-ABC123" \
  -F "message=Looks good to me"
```

**Response:** `{ "status": "success", "message": "Message added successfully", "id_message": 8 }`

### `getDiscussionMessages`

List messages in a room, newest first. Supports `limit`, `offset`, and `order` (`asc`/`desc`, default `desc`). Each message carries author info.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getDiscussionMessages" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_discussion=room-ABC123" \
  -F "limit=20" \
  -F "order=desc"
```

**Response:**
```json
{
  "status": "success",
  "messages": [
    { "id_message": "8", "id_discussion": "room-ABC123", "discussion_id": "room-ABC123", "id_user": "5", "username": "john_doe", "first_name": "John", "last_name": "Doe", "from_user_full_name": "John Doe", "message": "Looks good to me", "date_created": "2026/04/26 10:30:00" }
  ],
  "total": "1"
}
```

### `searchDiscussionMessages`

Search message text. Pass `search_term`; scope to one room with `id_discussion` (results are limited to rooms the caller can access). Supports `limit`/`offset`.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=searchDiscussionMessages" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_discussion=room-ABC123" \
  -F "search_term=approved"
```

### `updateDiscussionMessage` / `deleteDiscussionMessage`

Edit or remove a message by `id_message`. The message author or an admin may do this; other users are refused.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=updateDiscussionMessage" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_message=8" \
  -F "message=Updated text"
```

### `getDiscussionUnreadCount` / `markDiscussionAsRead`

Per-user unread tracking for badge UX. `getDiscussionUnreadCount` returns `{ unread_count, id_last_read, last_read_id }` for a given `id_discussion`. Unread is per user and counts messages from others — a user's own posts are not counted as unread for them. Call `markDiscussionAsRead` with the same `id_discussion` when the user opens the room.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getDiscussionUnreadCount" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "id_discussion=room-ABC123"
```
