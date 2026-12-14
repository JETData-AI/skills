# jet-api-v3: Other methods

> Part of the `jet-api-v3` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Other methods

### `httpRequest`

Proxy outbound HTTP from JET server. Useful for fetching or posting to external APIs.

**GET (default):**
```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=httpRequest" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "url=https://example.com/api/data"
```

**POST with custom headers + body:**
```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=httpRequest" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "url=https://api.example.com/items" \
  -F "request_method=POST" \
  -F 'headers={"Authorization":"Bearer xxxxx","Content-Type":"application/json"}' \
  -F 'body={"name":"item1","qty":3}'
```

**Params:**

| Param | Notes |
|-------|-------|
| `url` | Target URL (required). |
| `request_method` | `GET` (default) or `POST`. Other verbs are rejected with `"Supported methods: GET, POST"`. Use snake_case `request_method`. |
| `headers` | Optional JSON object of HTTP headers forwarded to the outbound request (e.g. `Authorization`, `Content-Type`). Applies to both GET and POST. |
| `body` | Optional request body, sent on POST. The receiver parses it per the `Content-Type` you set in `headers` — e.g. `Content-Type: application/json` delivers a JSON body. |

**Response:** Raw response from the external API (NOT wrapped in JSON).

For trigger-context outbound calls, the `httpRequestPOST` trigger action also exists (see `/jet-api-v3-admin`). Inside a `custom_UI` app you can `fetch()` external APIs directly — JET auto-injects `window.session_key` and `window.project`.

### `getUserObjectActivity`

Get current user's recent activity log.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getUserObjectActivity" \
  -F "project=myproject" \
  -F "session_key=$SK" \
  -F "limit=20"
```

### `getUnreadCounts`

Aggregate unread counts across all rooms for current user.

```bash
curl -X POST "{host}/api_v3/api.php" \
  -F "method=getUnreadCounts" \
  -F "project=myproject" \
  -F "session_key=$SK"
```

### `getProjectLogo`

The project's logo, as the sign-in page shows it. **No session**: only `project`. The answer is the
image itself with its own `Content-Type`, not JSON, so point an `<img>` at it or save the bytes. A
project with no logo answers HTTP 404 with the text `Image not found.`. On both engines.

```bash
curl -s -X POST "{host}/api_v3/api.php" -F "method=getProjectLogo" -F "project=myproject" -o logo.png
```
