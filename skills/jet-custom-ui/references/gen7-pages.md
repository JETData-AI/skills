# jet-custom-ui: On a Gen7 server: how a page runs

> Part of the `jet-custom-ui` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## On a Gen7 server

A JET server runs one of two engines, JET 6.1 or Gen7 (`/jet-start` → Version check: `getApiInfo`
answers on Gen7). On a Gen7 server the same `custom_UI` is stored and pushed the same way, but the
Gen7 screens show it differently: **the page runs in a frame inside the Gen7 screen**, delivered by
a POST. Most pages need no change. A few habits break, and one of them (reloading) breaks badly.

Checked on a Gen7 server on 9 Nov 2026 (engine extension 1.48.0): the API round trips over HTTP, and a
test page opened inside the Gen7 screen in a real browser (headless Chrome), reading back what ran.

### What is the same

- `createCustomForm`, `updateCustomForm`, `getCustomForm`, and `form_type: "custom"` deciding what is
  shown. Storage is byte-faithful: a 2,603-byte page and pages of 0.3, 1.5, 4 and 12 MB all read back
  identical. `getCustomForm` answers `{"status": "success", "data": {"id_form": ..., "form_name": ..., "form_type": "custom", "custom_UI": "..."}}`.
- `window.session_key` and `window.project` are there, and `fetch()` to the API works.
- Inline `<script>`, `<script src="data:...">`, an external `<script src="https://...">` and an
  `onclick` attribute all ran. `localStorage` and `sessionStorage` work.
- The back pattern: a state pushed by the page and a `history.back()` raised `popstate` **in the page**,
  and the Gen7 screen stayed where it was.
- **In the JET mobile app a custom form still opens the JET 6.1 way** (the WebView, the
  `window.active_function` bridge), also on a Gen7 server. Everything above this section applies
  there unchanged. (From the engine's change record; not exercised on a phone in this check.)

### What is different in the Gen7 screens

| Topic | JET 6.1 | Gen7 screens |
|---|---|---|
| Where the page runs | As the page itself | In a frame: `window.top !== window`. The page's own address is the API endpoint (`{host}/api_v3/api.php`), so never build a URL from `location.href` |
| **Reloading** | Reloads the page | **Breaks it.** See below |
| Relative URLs | Relative to the JET page | `<base href="/JET/">` (the deployment path) is put first in your `<head>`, so `api_v3/api.php` and `uploads/...` resolve as they always did. Do not add a `<base>` of your own |
| Globals | `session_key`, `project` | The same two, plus **`jetHost`**: the base URL (`https://jet.your-company.example/JET`). `project` is the site name in lower case |
| The session in the page | The user's session | A session **of its own** for the same user, good for 2 hours. Signing out of the Gen7 screen does not end it, and it does not renew itself |
| Charset | Not inherited: declare it | Served as `text/html; charset=utf-8`. Keep the `<meta charset>` anyway, for JET 6.1 and the mobile app |
| A plain link (`<a href>`) | Navigates the page | Handed to the Gen7 screen: an address of this site's Gen7 screens opens there, anything else opens in a new browser tab. Your page stays |
| Files under `uploads/` | Fetched by the link alone | Behind the file gate (`/jet-api-v3`). The cookie is set when the page is served, so `<img src="uploads/...">` and download links work. It lasts 12 hours |
| Caching | Per the shell | `Cache-Control: no-store`: the whole page is downloaded on every open |
| Size of the page | The whole view | The work area of the Gen7 screen, exactly: 1288 x 659 in a 1414 x 800 window in the check. The screen around it does not scroll |
| Who may write a page | An admin | A project admin. An app manager cannot create a custom page |
| A form name in use | Accepted | Refused: `The app Sales already has a custom page named Orders (form 12). Choose a different name.` |

**Never reload the page from inside it.** The Gen7 screen hands your page to the frame with a POST
that carries the session. `location.reload()`, `location.href = location.href`, or a `<form>` that
submits to the page's own address asks for the page again without that POST. Checked: after
`location.reload()` the frame showed the raw text
`{"status":"error","message":"Invalid or missing method parameter"}` and the app was gone until the
user opened it again from the menu. Re-read your data and re-render instead:

```js
// Not this:  location.reload();
async function refresh() {
  state.records = (await jetV3('getRecords', { id_form: FORM_ID, limit: 100 })).data || [];
  render();
}
```

**Call the API through `jetHost`.** It is set on Gen7 and not on JET 6.1, so one line serves both:

```js
const JET_HOST = (typeof jetHost === 'string' && jetHost) || getMeta('jet-host');   // Gen7, else the meta tag
const r = await fetch(JET_HOST + '/api_v3/api.php', { method: 'POST', body: fd });
```

A relative `fetch('api_v3/api.php', ...)` works on both as well. Both forms were checked on Gen7.

**Keep the page's session alive if the page stays open.** The key in `session_key` runs out two hours
after the page was opened, whatever the user does in the meantime. A dashboard left on a wall
screen, or a long form, should renew before then and use the new key:

```js
setInterval(async () => {
  const d = await jetV3('renewSession', {});
  if (d.status === 'success') window.session_key = d.session_key;   // the old key stops working at once
}, 90 * 60 * 1000);
```

When a call answers `Session timeout` or `Session has been revoked`, say so and ask the user to open
the app again from the menu. Never show a sign-in form of your own.

**Links.** A plain left click on an `http` or `https` link is passed to the Gen7 screen, which opens
it (in the screen for one of its own addresses, otherwise in a new tab). Left to the browser as
before: a click your own code handles (`preventDefault`), a link with `target="_blank"` or a named
target, a `download` link, and `mailto:` or `tel:`. A `#fragment` link scrolls within the page
(checked: the page stayed, its hash changed). To move between views of your own app, render in
place; do not navigate the frame.

**Device features.** Inside the frame, camera, microphone, location, screen capture
(`getDisplayMedia`) and clipboard write were all reported as allowed to the page; the browser still
asks the person each time. Pop-ups (`window.open`), `alert` / `confirm`, form posts and downloads are
allowed. Navigating the top window is not for a custom page: use a link.

**A Home button.** A page built for the JET mobile app often carries a Home control that sends the
page to the JET shell. Inside the Gen7 screen the screen's own menu does that job, and sending the
frame anywhere replaces your app with whatever answers. Show such a control only outside the frame:

```js
const inGen7Screen = typeof jetHost === 'string' && window.top !== window;   // true only in the Gen7 frame
if (inGen7Screen) document.getElementById('btn-home').hidden = true;
```

**Storage is shared.** The page runs on the server's own origin, so `localStorage` and
`sessionStorage` are shared with the Gen7 screens and with every other custom page on that server.
Prefix every key with your app's name, and never call `localStorage.clear()` or
`sessionStorage.clear()`.

**A page that is always downloaded whole.** With `no-store`, a 2 MB single-file app is 2 MB on every
open. The server checked stored and served a 12 MB page, so the limit is no longer what stops you:
the wait is. Keep the page lean, or move large libraries to external files the browser can cache.

**What the user sees when the page cannot be shown.** The frame carries a short sentence instead of
your page: `You do not have access to this app.`, `This app is not available.`, or
`This app has no page yet. An administrator can add one in the form builder.`

**How the Gen7 screens list a custom form.** One with fields of its own opens on its page and offers
its records as a second view. One with no fields is a page only, which suits a dashboard over other
forms' records.

### How the page is served: `renderCustomUI`

This is the call the Gen7 screen makes, and the first read path for someone who is not an admin: any
session that may view the form gets the page.

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=renderCustomUI" -F "project=myproject" -F "session_key=$SK" -F "id_form=42"
```

The answer is the HTML itself, not JSON, with this added right after your `<head>` tag (or at the very
start of a page that has no `<head>`):

```html
<base href="/JET/"><script>var session_key = "<a key for this page>"; var project = "myproject"; var jetHost = location.origin + "/JET";</script>
```

Headers: `Content-Type: text/html; charset=utf-8`, `Cache-Control: no-store`, and
`Content-Security-Policy: frame-ancestors 'self'`, so the page can be framed by its own server and by
nothing else. A session that is not valid answers JSON (`{"status":"error","message":"Invalid session key"}`);
the other refusals are the short sentences above, as HTML. With `link_helper=1`, which the Gen7 screen
always sends, the link handling described above is added too, and from engine 1.97.0 the AI helpers
(Asking the AI from a page, below). With `theme=light` or `theme=dark`, which the Gen7 screen also
sends, one more script follows the globals: it sets `window.jetTheme` and `data-theme` (see Dark and light below).

Use it to check a deploy the way a user's browser will receive it: the page comes back with the
globals in place. To prove the page really works, open it in the Gen7 screen: only that runs it in
the frame.

### Asking the AI from a page: `jetAskAI`

From engine 1.97.0 a page the Gen7 screen opens gets three functions. Test for them
(`typeof jetAskAI === 'function'`): they are not there on JET 6.1, nor on an older Gen7 engine.

- **`jetAskAI(options)`** calls `askAI` and, when the profile reads records, calls `askAIStep` until
  the question ends (`/jet-api-v3` → More record-level methods). Options: `profile`; `prompt`, or
  `template` with `vars` (an object); `id_form` and `id_row` for a record; `onProgress(state)`, called
  with the first answer and after every step of a question that reads records; `signal`, an `AbortSignal` whose abort stops the
  question with `cancelAI`. It reads `window.session_key` at every call, so a key the screen renews in
  place is used at once.
- It **resolves** with the last state. Check `state`: only `done` carries `text`; `failed`,
  `cancelled` and `stopped` carry `code` and `message`. For a profile that does not read records it
  resolves with the plain `askAI` answer, which has no `state`.
- It **rejects** with an `Error` whose `answer` is the server's answer when `askAI` or a step call is
  refused: a daily limit, for instance (`answer.limit`, `answer.retry_after`). When a step call fails
  it sends `cancelAI` first, so no question stays open.
- **`jetShowAnswer(element, text)`** puts the answer in as text (`textContent`, line breaks kept).
- **`jetShowReads(element, reads)`** replaces the element's content with a table of the server's reads
  (class `jet-ai-reads`): step, records or summary, form, "12 of 340" records, whole or part.

```js
const stop = new AbortController();            // a Stop button calls stop.abort()
jetAskAI({ profile: 'attendance_ai', prompt: 'Who was late three times this month?', signal: stop.signal,
           onProgress: s => { statusEl.textContent = 'Step ' + s.step + ' of ' + s.max_steps; } })
  .then(s => {
    if (s.state && s.state !== 'done') { statusEl.textContent = s.message; return; }   // failed, cancelled or stopped
    jetShowAnswer(answerEl, s.text);
    if (!s.state) return;                        // a profile that does not read records: text only
    jetShowReads(readsEl, s.reads);
    if (s.figures_checked === false) noteEl.textContent = 'Not from the records: ' + s.unverified_figures.join(', ');
    if (s.complete === false) noteEl.textContent += ' The AI did not see every matching record.';
  })
  .catch(e => { statusEl.textContent = e.message; });
```

Never put an AI answer into the page with `innerHTML` or through a Markdown renderer: the text can
hold whatever a record holds. If the page formats the answer itself, escape the whole text first.

### A page that stays open for hours: `issuePageKey`

`renderCustomUI` gives the page a key when it opens, and that key runs out two hours later, under
someone still working in the page. The Gen7 screens ask for a fresh one each time they swap their
own key, and after someone signs in again, and put it in the page's `window.session_key` in place.
**So read `window.session_key` at the moment of each call; do not copy it into a variable when the
page loads.** A page that keeps its first key stops working after two hours.

A page can also ask for itself:

```bash
curl -s -X POST "{host}/api_v3/api.php" \
  -F "method=issuePageKey" -F "project=myproject" -F "session_key=$SK" -F "id_form=42"
# {"status":"success","session_key":"...","expires_in":7200,"renewable_until":1795456192}
```

Any session that may view the form, which must have a page (`This form has no page` otherwise).
Nothing is revoked: the caller's own key keeps working. The new key carries the sign-in's time, so
it ends where the sign-in ends (12 hours), never later. 60 an hour per person (engine 1.84.0).

### Seeing a page before it is saved: `previewCustomUI`

The live preview beside the Page source editor. It takes the **unsaved** page and answers it as a
page, the way `renderCustomUI` answers a saved one, with nothing of the caller's in it.

- POST field `source` (the page, at most 4 MB), and `theme` = `light` or `dark`. Project admins only.
- The answer is `text/html` with `Content-Security-Policy: sandbox allow-scripts`, so the browser
  gives it an origin of its own: no cookies, no storage, no access to the JET screens.
- **`session_key` is an empty string** in a preview, so **API calls and the project's files do not
  work in it**. `window.jetPreview` is `true`: test it and show sample data instead of calling.
- It gets `<base>`, `project`, `jetHost` and, with `theme`, `jetTheme` and `data-theme`, as a
  saved page does. Stores nothing and audits nothing (engine 1.72.0).

### Before you ship to a Gen7 server

1. No `location.reload()`, no navigation of the page to itself or to the JET shell, no `<form>` posting to its own address.
2. No URL built from `location.href` or `location.pathname`. API calls go through `jetHost` or a relative path.
3. No `<base>` tag of your own.
4. A page that can stay open for two hours renews its session, and handles `Session timeout` with a sentence, not a sign-in form.
5. Storage keys carry your app's name; nothing clears storage wholesale.
6. The page is laid out for the frame it gets (`100%` of its own window), at phone width too.
7. The four-part back button is still there, for the JET mobile app.
8. It was opened once inside the Gen7 screen, not only as a file.
9. Dark styles, if any, sit under `:root[data-theme="dark"]` only, never under `prefers-color-scheme`; styled buttons carry `appearance: none`.
10. Every icon from the server's font is in `/JET7/assets/fonts/icons-used.txt`.

### Symptoms on a Gen7 server

| Symptom | Cause | Fix |
|---|---|---|
| The app area shows `{"status":"error","message":"Invalid or missing method parameter"}` | The page reloaded or navigated to itself | Remove the reload; re-render from data. The user opens the app again from the menu |
| API calls start failing with `Session timeout` after a long sitting | The page's own session is two hours old | `renewSession` on a timer, and a plain message when it has run out |
| An image or a download answers 403 | The file gate cookie ran out (12 hours), or the link is not under this site | Call `issueFileAccess` (`/jet-api-v3` → the file gate) |
| A link does nothing, or opens a new tab instead of replacing the page | Links are handed to the Gen7 screen | Render in place for your own views; use `target="_blank"` when a new tab is what you want |
| The app works on its own but is cut off or scrolls twice inside the screen | It was laid out for the whole window | Lay it out for the frame: `height: 100%` on `html` and `body`, one scrolling region |
| Another app's data shows up, or a setting keeps vanishing | Two pages share a storage key, or something cleared storage | Prefix keys; never `clear()` |
| The page is a white panel inside a dark screen | The page has no dark styles | Add them under `:root[data-theme="dark"]`, or link `/JET7/css/tokens-page.css` |
| The page turns dark inside a light screen in the JET mobile app | Dark styles under `prefers-color-scheme`, or the page links the screens' `tokens.css` | Move them under the attribute; link `tokens-page.css` |
| In dark, buttons show a grey box behind your colours | The browser's own button styling | `appearance: none` on styled buttons |
| An icon shows as its name (`door_open`) in plain text | The icon is not in the server's trimmed font | Pick one from `icons-used.txt`, or ask for it to be added |
