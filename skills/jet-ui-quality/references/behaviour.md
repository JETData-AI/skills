# jet-ui-quality: Behaviour: slow reads, refresh, help text, the laws of UX

> Part of the `jet-ui-quality` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## A slow read has to say so

The Doherty row in the Laws table gives the thresholds. Three apps built to this
file carried a skeleton and no words, because the rule was stated and no pattern
came with it, and a skeleton says "something is coming" for about two seconds
before it starts to say "this is broken".

**On JET this is not an edge case.** Reading a form past a few hundred rows
crosses a latency cliff: the same call that answers in about 100ms on a small
form takes **13 to 14 seconds** on a larger one, and neither `limit` nor a
narrowing filter changes it. A partner's real form will be on the far side of
that cliff. Measured on a live deployment: `getRecords` with `limit=1` on a large
form, 13.83 seconds.

So the loading state escalates on a timer rather than sitting still:

```js
function startLoading(el) {
  el.hidden = false;                       // skeleton immediately
  const t1 = setTimeout(() => say(el, 'Loading records'), 1000);
  const t2 = setTimeout(() => say(el,
    'Still loading. Large forms can take about fifteen seconds.'), 4000);
  return () => { clearTimeout(t1); clearTimeout(t2); el.hidden = true; };
}
```

- **Under 400ms**: the skeleton alone. Words that flash and vanish are worse than
  silence.
- **Past 1s**: name what is loading.
- **Past 4s**: say how long it may take, so the wait stops looking like a hang.
  A number the user can compare against is what turns waiting into patience.
- **Announce it once** with `role="status"`, so a screen reader is told too.
- **Never leave the skeleton alone past ten seconds.** At that point silence is
  indistinguishable from a dead page, and the user reloads and pays the cost
  twice.

## A list that reads server data carries a refresh

Records change behind the user's back: someone else edits a row, an automation
writes one. A screen with no way to re-read leaves the only recovery as a full
page reload, which inside a JET WebView loses the view the user was on.

- **A refresh control in the header actions**, not buried in a menu.
- **It says when it is working.** The icon spins, or a short status sits beside
  it, so a slow read does not look like a dead button. Feedback inside 100ms.
- **It reports the result**: a toast on failure that names what failed and what
  to do, never a silent no-op.
- **The header keeps one shape across views.** If the left slot swaps a logo for
  a back button, both occupy the same box, or every navigation nudges the title
  sideways. Anything the header states must belong to the view being shown: a
  list total left standing on a detail screen is describing something the user
  is no longer looking at.

```html
<div class="hdr-actions">
  <span class="status" id="fresh" hidden>Updating</span>
  <button class="icon-btn" id="refresh" aria-label="Refresh orders">
    <span class="material-symbols-rounded">refresh</span>
  </button>
</div>
```

`.hdr-actions` already carries `margin-left: auto` in `jet-brand`, so it is the
one element that pushes right. A second block also claiming `margin-left: auto`
in the same bar fights it.

## Explanatory text earns its place or moves into help

A dashboard collects sentences: a caption under the title, a note under the
figures, a subtitle on every card. Each was written for a good reason and
together they crowd the data. Measured on one screen: four explanatory
paragraphs, of which two restated the heading directly above them.

Three questions, in order:

1. **Does it restate the title?** "Won revenue across 156 orders" under a card
   titled "Category mix" is the title again. Delete it.
2. **Does it change how the number is read?** "Aug is still in progress",
   "Revenue counts won orders only", "Darker means more revenue". Keep these:
   without them the reader draws the wrong conclusion.
3. **Is it methodology?** "Each change compares against the 223 orders in the 12
   months before this one" answers a question only some readers ask. Put it
   behind a small help affordance next to the figure it explains, not in the
   flow of the page.

The help affordance is a button with an accessible name, not a `title`
attribute, and it opens a popover. One per screen area, not one per number.

## Laws of UX as build constraints

A named law is not an instruction. These numbers are.

| Constraint | Law |
|---|---|
| Nav, menu, or dropdown: max 7 items. Beyond that, group or add search | Hick, Choice Overload |
| Max 4 items per visual group. Max 7 fields per form section | Miller (Cowan revision) |
| A value needed on this screen is shown on this screen, never recalled from the previous one | Working Memory |
| Every interactive element has a 44x44 hit area, desktop included | Fitts |
| A destructive action is never adjacent to the primary action. Minimum 8px, preferably a different region | Fitts |
| Feedback within 100ms. Loader past 400ms. Progress plus text past 1s. Never a blank frame | Doherty |
| One dominant element per view. One primary button per view | Von Restorff |
| Most important item first, second most important last | Serial Position |
| Any flow longer than 2 steps shows progress, starting partly filled | Goal-Gradient |
| Unfinished work stays visible: drafts, half-filled forms, incomplete records | Zeigarnik |
| Inputs accept messy input and normalize it: phone with spaces, dashes, or a leading plus; dates in several formats; email trimmed and case-insensitive. Output is strictly formatted | Postel |
| Removing a step means naming who absorbs the complexity, the system or the user. Never silently the user | Tesler |
| One grouping mechanism per group. Not card plus border plus tint plus large gap together | Gestalt (Proximity, Common Region, Similarity) |
| Success and confirmation states are designed, not leftover | Peak-End |
| First use is never gated behind a tutorial. The interface teaches in place | Paradox of the Active User |
| Important messages are never styled like an ad: not a full-width colored banner across the top, not a narrow column down the side. People skip anything shaped like advertising | Selective Attention |
| Remove elements until removing one more breaks the task | Occam |

"It looks good" is not evidence that it works. Attractive interfaces mask
usability problems during testing (Aesthetic-Usability Effect).

## Jakob's Law: strange on the surface, conventional in the mechanics

If the user has to relearn how to operate it, that is not bold, that is a bug.

**Never invent** (both registers): logo top left navigates home; primary nav
across the top or in a left sidebar; form submit at bottom right with cancel to
its left; modal closes via X at top right plus Esc plus overlay click; a
magnifier means search; standard icons for account, cart, settings, and delete;
back returns to the previous state, not to home.

**Free to invent**: color, typography, texture, motion, illustration, spacing
rhythm, and composition within a section.
