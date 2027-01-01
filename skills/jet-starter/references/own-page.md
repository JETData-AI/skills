# JET Starter: a page of the user's own design

> Part of the `jet-starter` skill.

The kit's pages cover most needs; prefer adjusting the spec. For a bespoke page, start from a copy of
`jet-kit/page.html` and keep these rules, which are what make a page work inside JET:

- One HTML file with its styles and script inside. First line of the head: `<meta charset="utf-8">`.
- JET gives the page `window.project`, `window.session_key` and `window.jetHost`. Call the API at
  `jetHost + '/api_v3/api.php'` with a form post, and read `window.session_key` **at each call** (JET renews it).
  Never build a sign-in screen and never store a password in a page.
- Never reload the page from inside it (`location.reload()` breaks it). Read the data again and redraw.
- To open another JET page, use `goApp('#/app/<form id>')` from the kit page: it clicks a plain link, and JET opens the
  page in the same window. Never use `window.open` or `window.top.location` for a JET page: the first opens a new
  window that asks for the sign-in again, the second is blocked.
- Colours come from the theme variables the kit page uses (`--color-bg`, `--color-surface`, `--color-text`,
  `--color-primary`, `--chip-good-bg` and the others listed at its top), so the page follows light and dark.
- A detail view is a panel that slides in from the right, with Back and Close; every number on a dashboard
  opens the records behind it.
- Closing layers must work with the browser's and the phone's Back: push a history state when a panel opens,
  close it on `popstate`, and keep `window.active_function` pointing at the same back function, as the kit page does.
- No sideways scrolling at phone width.
- Save it with `updateCustomForm` (`id_form`, `custom_UI`) on a form made by the kit, then read it back with
  `getCustomForm` and compare, as `kit.mjs` does.
