# jet-custom-ui: Pushing a page and verifying it

> Part of the `jet-custom-ui` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Meta tag config (deploy-time values)

For values that vary between deployments — host, form ID, V2 API key — use meta tags rather than hardcoding:

```html
<head>
  <meta name="jet-host" content="https://jet.your-company.example/JET">
  <meta name="jet-project" content="myproject">
  <meta name="jet-form-id" content="42">
  <meta name="jet-api-key" content="<v2-key-if-needed>">
</head>
```

Read in JS:

```js
function getMeta(name) {
  const el = document.querySelector(`meta[name="${name}"]`);
  return el ? el.content : '';
}

const HOST = getMeta('jet-host');
const FORM_ID = getMeta('jet-form-id');
```

Use this pattern for V2 anonymous flows (no `window.session_key`), or for testing the HTML outside JET WebView.

## Push custom_UI via API — full pattern

```bash
#!/bin/bash
# push.sh — push custom_UI HTML to a JET form
set -e
source .env

FORM_ID="${1:-42}"
HTML_FILE="${2:-app.html}"

# 1. Auth
SK=$(curl -sX POST "${JET_HOST}/api_v3/api.php" \
  -F "method=authenticate" \
  -F "project=${JET_PROJECT}" \
  -F "username=${JET_USERNAME}" \
  -F "password=${JET_PASSWORD}" \
  | python -c "import sys,json; print(json.load(sys.stdin).get('session_key',''))")

if [ -z "$SK" ]; then
  echo "Auth failed"; exit 1
fi

# 2. Verify size (default 1 MB on older servers, 10 MB+ on recent — confirm the limit with your JET admin)
SIZE=$(wc -c < "$HTML_FILE")
SIZE_LIMIT="${JET_SIZE_LIMIT:-1000000}"
if [ "$SIZE" -gt "$SIZE_LIMIT" ]; then
  echo "WARNING: HTML is $SIZE bytes — exceeds the size limit ($SIZE_LIMIT bytes)"
fi

# 3. Push
curl -X POST "${JET_HOST}/api_v3/api.php" \
  -F "method=updateCustomForm" \
  -F "project=${JET_PROJECT}" \
  -F "session_key=${SK}" \
  -F "id_form=${FORM_ID}" \
  -F "custom_UI=<${HTML_FILE}"

echo "Pushed."
```

Run: `./push.sh 42 app.html`

**Verify — two checks, both scriptable:**

1. **Content stored:** `getCustomForm(id_form)` returns the stored HTML. Byte-compare with source — the roundtrip is byte-perfect, trailing newline included, at every size tested (200 bytes to 270 KB). If the compare fails, suspect your client's encoding before suspecting the server; see the note below.
2. **Form set to render it:** `getForms` reports each form's `form_type`. A deploy is only complete when the target form reads back `form_type: "custom"` — that is the condition under which JET renders `custom_UI` instead of the default record grid. Assert both in your deploy script; a successful `updateCustomForm` alone only proves the HTML was stored.

```js
const form = (await jetV3('getForms', {})).forms.find(f => String(f.id_form) === String(FORM_ID));
if (form.form_type !== 'custom') throw new Error('form will render as a record list, not the custom UI');
```

**Push as multipart, or your line endings change.** JET stores `custom_UI` exactly as it receives it —
send `\n` and `\n` comes back, send `\r\n` and `\r\n` comes back, even mixed within one file. But
`application/x-www-form-urlencoded` is *specified* to convert every newline to `\r\n` before encoding,
so a push through a browser `<form>`, `URLSearchParams`, or any helper that form-encodes an object
arrives already converted — the stored file gains one byte per line and a byte-compare against your LF
source fails on a deploy that was actually fine. Multipart (`-F`, or `FormData` with a `Blob`) sends
the bytes untouched, which is what the `push.sh` above does.

This matters beyond the checksum: line breaks inside a multiline template literal are part of the
string value, so converted endings put a literal `\r` into your app's text. If you must use a
form-encoded path, normalise both sides before comparing:

```js
const same = stored.replace(/\r\n/g, '\n') === source.replace(/\r\n/g, '\n');
```

Opening the form once in JET WebView/UI is still worth doing on first deploy — the browser console is where you would see any sanitizer-blocked content.
