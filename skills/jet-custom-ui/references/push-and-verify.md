# jet-custom-ui: Pushing a page and verifying it

> Part of the `jet-custom-ui` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Meta tag config (deploy-time values)

For values that vary between deployments (host, form ID, V2 API key), use meta tags rather than hardcoding:

```html
<head>
  <meta name="jet-host" content="https://your-server.example.com/JET">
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

const HOST = (typeof jetHost === 'string' && jetHost) || getMeta('jet-host');
const FORM_ID = getMeta('jet-form-id');
```

Use this pattern for V2 anonymous flows (no `window.session_key`), or for testing the HTML outside JET.
**Everyone who opens the page can read a key in it.** Give that key only the right the page uses: Add only
for a form that submits.
Inside the Gen7 screen, prefer the injected `jetHost` ([gen7-pages.md](gen7-pages.md)).

## Push custom_UI via API: full pattern

```bash
#!/bin/bash
# push.sh: push custom_UI HTML to a JET form
set -e
source .env

FORM_ID="${1:-42}"
HTML_FILE="${2:-app.html}"

# 1. Auth. Fill in YOUR_PASSWORD when you run this; never save the script with the password in it
SK=$(curl -sX POST "${JET_HOST}/api_v3/api.php" \
  -F "method=authenticate" \
  -F "project=${JET_PROJECT}" \
  -F "username=${JET_USERNAME}" \
  -F "password=YOUR_PASSWORD" \
  | sed -n 's/.*"session_key":"\([^"]*\)".*/\1/p')

if [ -z "$SK" ]; then
  echo "Auth failed"; exit 1
fi

# 2. Check the size against your server's request limit (confirm it with your JET admin)
SIZE=$(wc -c < "$HTML_FILE")
SIZE_LIMIT="${JET_SIZE_LIMIT:-1000000}"
if [ "$SIZE" -gt "$SIZE_LIMIT" ]; then
  echo "WARNING: HTML is $SIZE bytes, over the size limit ($SIZE_LIMIT bytes)"
fi

# 3. Stop on an empty file: an empty custom_UI empties the page
[ "$SIZE" -gt 0 ] || { echo "HTML file is empty"; exit 1; }

# 4. Keep a dated copy of the live page before replacing it, and stop if that fails
BACKUP="backup-form-${FORM_ID}-$(date +%Y%m%d-%H%M%S).json"
curl -sSX POST "${JET_HOST}/api_v3/api.php" \
  -F "method=getCustomForm" -F "project=${JET_PROJECT}" -F "session_key=${SK}" \
  -F "id_form=${FORM_ID}" > "$BACKUP"
if grep -Eq '"status": ?"success"' "$BACKUP"; then
  echo "Copy saved: $BACKUP"
elif grep -q 'Form is not a custom form' "$BACKUP"; then
  rm "$BACKUP"; echo "Not a custom page yet: nothing to copy"
else
  echo "Copy failed, nothing pushed"; exit 1
fi

# 5. Push, and say so only when the server accepted it
RESULT=$(curl -sX POST "${JET_HOST}/api_v3/api.php" \
  -F "method=updateCustomForm" \
  -F "project=${JET_PROJECT}" \
  -F "session_key=${SK}" \
  -F "id_form=${FORM_ID}" \
  -F "custom_UI=<${HTML_FILE}")
echo "$RESULT" | grep -Eq '"status": ?"success"' || { echo "Push failed: $RESULT"; exit 1; }
echo "Pushed."
```

Run: `./push.sh 42 app.html`

**Verify: two checks, both scriptable.**

1. **Content stored:** `getCustomForm(id_form)` returns the stored HTML. Byte-compare it with your source. If the compare fails, check your client's encoding first; see the note below. Keep your own source file as the master copy.
   From engine extension 1.193.0 the read is exact, every character included. An earlier engine shows every 〈 (U+3008) as `<` and every 〉 (U+3009) as `>` when reading; the save and the page users see are not affected, so there a byte compare fails on those characters only. Do not save that changed copy back: the `<` and `>` then stay for good, and a word between them may become an unknown tag that hides the word. Write such a bracket as `&#12296;` and `&#12297;` in the page source.
2. **Form set to render it:** `getForms` reports each form's `form_type`. A deploy is only complete when the target form reads back `form_type: "custom"`: that is the condition under which JET renders `custom_UI` instead of the default record grid. Assert both in your deploy script; a successful `updateCustomForm` alone only proves the HTML was stored.

```js
const form = (await jetV3('getForms', {})).forms.find(f => String(f.id_form) === String(FORM_ID));
if (form.form_type !== 'custom') throw new Error('form will render as a record list, not the custom UI');
```

**Push as multipart, or your line endings change.** JET stores `custom_UI` as it receives it:
send `\n` and `\n` comes back, send `\r\n` and `\r\n` comes back, even mixed within one file. But
`application/x-www-form-urlencoded` is *specified* to convert every newline to `\r\n` before encoding,
so a push through a browser `<form>`, `URLSearchParams`, or any helper that form-encodes an object
arrives already converted. The stored file gains one byte per line, and a byte-compare against your LF
source fails on a deploy that was actually fine. Multipart (`-F`, or `FormData` with a `Blob`) sends
the bytes untouched, which is what the `push.sh` above does.

This matters beyond the checksum: line breaks inside a multiline template literal are part of the
string value, so converted endings put a literal `\r` into your app's text. If you must use a
form-encoded path, normalise both sides before comparing:

```js
const same = stored.replace(/\r\n/g, '\n') === source.replace(/\r\n/g, '\n');
```

**Read the stored page back after every push**, and open the form once in the Gen7 screen on first
deploy. JET stores the page as sent, so anything that does not run failed or was blocked in the
browser, and the browser console says what and why.
