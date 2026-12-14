# jet-custom-ui: On a Gen7 server: dark and light

> Part of the `jet-custom-ui` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## On a Gen7 server

### Dark and light: following the Gen7 theme

The Gen7 screens offer Light, Dark and the device's theme (the person's choice, kept in their browser). A custom page
is its own document in a frame and inherits none of the screen's styles, so a page that does nothing stays light: a
white panel inside a dark screen. Since engine extension 1.56.0 (JET7 7.34.0, 10 Nov 2026) the engine tells the page
the theme in force, and the page decides what to do with it. Checked in a real browser on a Gen7 server.

What the page gets, only in the Gen7 screens:

| Name | What it is |
|---|---|
| `window.jetTheme` | `'light'` or `'dark'`, exactly these two values: the theme in force when the page was served (for the device's theme, what the device shows now). Absent on JET 6.1, in the JET mobile app, and when the page is served without a theme |
| `data-theme` on `<html>` | The same value, set before your first script runs, so your styles apply on the first paint with no light flash. The screens use the same attribute name, so their selectors work in your page |
| `jet-theme` event on `window` | Fired when the theme changes while the page is open (the person switched it, or the device changed under the device's theme). `event.detail.theme` is the new value; `jetTheme` and the attribute are already updated. No reload: a half-filled form keeps its state |

A page that ignores all three looks exactly as before: the attribute alone sets no colour. Nothing is applied to
existing pages; each owner adds dark styles when they want them.

**Write dark styles under the attribute, never under the media query:**

```css
:root { --bg: #FFFFFF; --text: #1A1D26; color-scheme: light; }
:root[data-theme="dark"] { --bg: #0E1117; --text: #E7EAF0; color-scheme: dark; }
body { background: var(--bg); color: var(--text); }
```

On JET 6.1 and in the JET mobile app nothing sets the attribute, so the same page stays light inside their light
screens. `@media (prefers-color-scheme: dark)` would make the page dark inside a light screen on every phone set to
dark. Checked: the page served without a theme, with the device in dark, has no attribute, no `jetTheme`, and a white
background.

**Or link the Gen7 tokens instead of copying them:** `/JET7/css/tokens-page.css` holds every token of the Gen7 screens
(`--color-bg`, `--color-surface`, `--color-surface-2`, `--color-border`, `--color-text`, `--color-text-muted`, the chip
pairs, the shadows and the rest), light by default and dark **only** under `:root[data-theme="dark"]`, with
`color-scheme` to match, plus the `@font-face` rules for the self-hosted fonts and the `.material-symbols-rounded`
class. It is made from the screens' own token file at every release, so a page that links it stays in step with the
screens. The dark values are in `/jet-brand` → Dark theme.

```html
<link rel="stylesheet" href="/JET7/css/tokens-page.css">
```

Never link `/JET7/css/tokens.css`, the screens' own file: it also follows the device by itself, which is the failure
the rule above prevents. On a JET 6.1 server the file does not exist (the link fails quietly and your own fallbacks
apply): give every `var()` a fallback, or keep a copy of the light values in the page.

**Fonts.** Same origin, no third-party request, may be linked as they are: `/JET7/assets/fonts/dm-sans-latin.woff2`,
`/JET7/assets/fonts/space-grotesk-latin.woff2`, `/JET7/assets/fonts/material-symbols-rounded.woff2`
(`tokens-page.css` declares all three). The token names, the page file and these three paths are a contract: they are
not renamed without a note here.

**Icons: Material Symbols Rounded, trimmed.** The screens use the Rounded family (the older demo pages use Outlined;
the server hosts Rounded only). The hosted font holds only a stated list of icons; any other name shows as its name
in plain text. The list is published at `/JET7/assets/fonts/icons-used.txt`, kept in step with the font by the release
build, and it only grows: a name once in it stays. Before you use an icon from the server's font, find it there; if a
page needs one that is missing, ask for it to be added to the page icon set (the build keeps that set in the font
from then on), or load the icon another way. The list on 10 Nov 2026 (527 names):

```text
2d, 360, accessibility, accessible, account_balance, account_circle, account_tree, ad, add, add_box, add_business,
add_circle, admin_panel_settings, air, analytics, anchor, android, animation, apartment, api, apps, archive,
arrow_back, arrow_downward, arrow_drop_down_circle, arrow_forward, arrow_upward, article, assignment, attach_file,
attachment, audio_file, auto_awesome, auto_fix_high, automation, autoplay, backup, badge, barcode, barcode_scanner,
block, bolt, bookmark_add, bookmarks, box, broken_image, browse, bubble, bubbles, bug_report, build, business, cached,
calculate, calendar_month, call, camera, cameraswitch, campaign, cancel, capture, card_membership, cards, category,
chat, chat_bubble, check, check_box, check_circle, checklist, chevron_left, chevron_right, chips, circle, class,
clear, clear_all, close, cloud_off, cloud_upload, code, code_off, commit, compare, compare_arrows, compress, computer,
conditions, construction, contact_page, contacts, content_copy, contract, cookie, copy_all, create, css, csv,
currency_exchange, cut, cycle, dark_mode, dashboard, dashboard_customize, data_object, database, dataset, delete,
delete_forever, delete_sweep, description, design_services, desk, details, detector, devices, dialogs, dictionary,
directions, directions_car, dns, domain, done, done_all, door_open, download, downloading, draft, drafts,
drag_indicator, draw, drive_file_move, drive_file_rename_outline, dropdown, dry, east, eco, edit, edit_document,
edit_note, edit_square, eject, email, emergency, enable, encrypted, engineering, ent, equal, error, event, event_note,
exit_to_app, expand_less, expand_more, explicit, exposure, extension, extension_off, eyebrow, face, fact_check,
feedback, file_copy, files, filter, filter_alt, filter_alt_off, filter_list, finance, fingerprint, fit_screen, flag,
flight, flip, flood, floor, folder, folder_open, folder_shared, folder_zip, format_bold, format_clear, format_h2,
format_italic, format_list_bulleted, format_list_numbered, format_paint, format_underlined, forum, forward,
forward_to_inbox, fullscreen, function, functions, gate, gavel, gesture, gif, grade, gradient, grid_view, group,
group_add, group_work, groups, hardware, hd, height, help, hide, highlight, history, history_off, home,
home_repair_service, host, hourglass_empty, hourglass_top, how_to_reg, html, http, https, hub, iframe, image, inbox,
info, input, insights, install_desktop, inventory, inventory_2, iso, javascript, join, keep, key, keyboard,
keyboard_arrow_down, keyboard_arrow_up, keyboard_double_arrow_left, keyboard_double_arrow_right, label, lan,
landscape, language, laptop, layers, leaderboard, library_add, license, light, link, link_off, list, lists,
local_shipping, location_on, lock, lock_open, lock_person, login, logout, looks, loop, lowercase, mail,
manage_accounts, manage_search, map, margin, mark_email_read, matter, medical_services, memory, menu, merge, message,
mobile, mode, money, monitoring, more, more_horiz, more_time, more_vert, mouse, move, move_down, move_to_inbox,
move_up, movie, moving, mp, my_location, nature, navigation, news, no_accounts, note, note_add, notes, notifications,
notifications_off, numbers, ods, odt, opacity, open_in_full, open_in_new, orders, outgoing_mail, output, overview,
pace, package, padding, pages, palette, park, passkey, password, pattern, pause, payments, pending, pending_actions,
people, percent, person, person_add, person_alert, person_check, person_off, person_search, phone, photo,
photo_camera, photo_library, php, picture_as_pdf, pill, pin, pinch, place, play_arrow, play_circle, playlist_add,
playlist_add_check, policy, poll, polyline, pool, post, power, power_settings_new, preview, print, priority,
priority_high, privacy, problem, progress_activity, psychology, public, qr_code, qr_code_2, qr_code_scanner, queue,
radio, radio_button_checked, radio_button_unchecked, receipt, receipt_long, redeem, refresh, reminder, remove,
reorder, repeat, replace_image, replay, report, report_off, request_quote, resize, restart_alt, restaurant, restore,
resume, room, route, router, rule, running_with_errors, save, scale, scan, scanner, schedule, schema, school, science,
score, screenshot, script, search, search_off, security, segment, select, send, serif, settings, shadow, shapes,
share, shield_person, shift, shopping_cart, short_text, sick, signature, skeleton, sleep, slideshow, smart_display,
smartphone, sms, sort, sort_by_alpha, source, space_dashboard, spellcheck, sql, square, stack, stacks, star, stars,
start, step, steps, sticky_note_2, stop, stop_circle, storage, store, storefront, straight, stream, style, subject,
subscriptions, summarize, support, support_agent, swap_horiz, switch, switch_off, switches, sync, system_update,
system_update_alt, tab, table, table_chart, table_rows, table_view, tablet, tabs, tag, target, task_alt, terminal,
timer, title, toast, today, toggle_off, toggle_on, token, toolbar, tooltip, touch_app, transform, translate, travel,
trending_up, trip, try, tsv, tune, tv, unarchive, undo, unfold_more, unpin, unsubscribe, update, upload, upload_file,
uppercase, variables, verified, verified_user, video_file, view_agenda, view_column, view_list, view_week, visibility,
visibility_off, warning, wash, watch, web, weight, widgets, width, window, work, workflow, workspaces, zoom_in,
zoom_out
```

**A styled `<button>` needs `appearance: none`.** In dark the browser paints its own background and border over the
button's styles. It does not show in light, so nobody meets it until a viewer picks Dark.

```css
button.kpi { appearance: none; -webkit-appearance: none; font: inherit; background: var(--color-surface-2); color: var(--color-text); border: 1px solid var(--color-border); }
```

**Following a change while open.** Styles under the attribute follow by themselves. Listen for the event only for what
CSS cannot reach (a chart drawn on a canvas, a map style):

```js
function paintChart() { chart.setColors(window.jetTheme === 'dark' ? DARK : LIGHT); }
window.addEventListener('jet-theme', paintChart);
paintChart();
```

Read the theme only through `window.jetTheme`, the attribute or the event. Do not read the screens' own storage key
or their root element: those are not an interface for pages and can change without notice. Do not declare a
`var jetTheme` of your own; `const jetTheme = window.jetTheme || 'light'` inside your own scope is fine.

How it reaches the page: the Gen7 screen adds `theme=light` or `theme=dark` to its `renderCustomUI` POST; the engine
accepts only those two exact values (anything else, or none, gives the page byte for byte as before) and adds one
script right after the session globals. Later changes arrive as a message from the screen, which that script accepts
only from the screen around the page and only from the same origin.
