---
name: jet-ui-review
description: 'Review a JET interface that already exists and report what is wrong with it, in severity order. Use when someone asks for a design review, a UI audit, a second opinion, a polish pass, or says a screen feels off, cluttered, unfinished, or hard to use, and when a build is functionally complete and you want to know what to fix before it ships. Runs three passes: a mechanical scan for rule violations, a walkthrough as four kinds of JET user, and a cognitive-load read. Produces findings with evidence and a fix for each. NOT the build-time rules themselves (use jet-ui-quality) and NOT brand tokens (use jet-brand). [v1.9.0 · any JET version]'
metadata:
  version: "1.9.0"
  package: "jet-skills-standard"
  package_version: "3.3.2"
  released: "2026-12-08"
  jet_api: "none"
  jet_verified: "any"
  version_check: "jet-start"
---

# JET UI Review — what is wrong with this screen?

> **Skill version 1.9.0** · package `jet-skills-standard` 3.3.2 · released 2026-12-08. Applies to any JET version (no API calls depend on it).

Review an interface that already exists and say what is wrong with it.

`jet-ui-quality` is what you follow while building. `jet-ui-review` is what you run
afterwards, on a screen that is already there. Craft states the constraint;
critique is the procedure that finds where the build missed it.

Load `jet-ui-quality` alongside this skill. Every rule referenced below lives there,
and this file deliberately does not restate the numbers.

## When to run it

- A build is functionally complete and you want to know what to fix before it ships
- Someone says a screen feels cluttered, unfinished, off, or hard to use, and cannot say why
- You inherited an app and need to know its state
- Before a client demo

Do not run it on something half-built. Missing states in an unfinished screen are
not findings, they are remaining work. Critique is for judging what is claimed to
be done.

## Scope it first

Ask two questions before looking at anything, and stop if you cannot answer them:

1. **Which screens?** A named list. "The whole app" produces a shallow review of
   everything and a useful review of nothing.
2. **Who uses this, and to do what?** A finding is only a finding relative to a
   task. A dense table is wrong for a phone in the field and right for a
   back-office reviewer comparing records.

Then run the three passes below in order. They are ordered by cost: the first is
mechanical and fast, the last needs judgment. Stop early and report if pass 1
turns up enough to keep someone busy.

## Pass 1: Mechanical scan

No judgment required. Each row is a rule from `jet-ui-quality` turned into something
you can look for directly. None of these are matters of taste.

**Open every hit before reporting it.** A search finds text, not meaning, and
this pass produces false positives in three predictable places: documentation and
code samples that quote the very thing being banned, comment and markup syntax
that resembles a banned character, and neutral values that only look like brand
colors. A scrim or a drop shadow written as black at low opacity is correct and
should not be tokenized. A count is a list of places to look, never a finding.

| Look for | How to find it | Why it matters |
|---|---|---|
| Em dash, en dash, double hyphen in UI copy or code | Search the source for the characters | Reads as machine generated |
| Emoji in the interface | Search for emoji in markup and strings | Icon system exists for this |
| Title Case or ALL CAPS on a button, label, tab, or heading | Read every label out of the markup | Looks like a different product |
| Native `select`, `date`, `time`, `datetime-local`, `number`, `file`, checkbox, radio | Search for `<select` and `type="` on inputs | Cannot be styled consistently, and the value format follows the browser |
| Missing `scrollbar-gutter: stable` | Search the stylesheet | The page shifts when a scrollbar appears |
| A modal that reflows the page behind it | Open one and watch the background | Same cause as above |
| Hardcoded color instead of a token | Search for `#` and `rgb(` outside the token block | A rebrand will miss it |
| A field name used as a label | Compare labels against `getFieldMappings` | `Site_Name` is a column, `Site name` is a label |
| `title` attribute used as a tooltip | Search for `title=` on non-`iframe` elements | Not keyboard or screen-reader accessible |
| Interactive element under 44px | Measure the smallest button and icon control | Hard to hit, on a phone especially |
| A box holding text narrower than about 8em at 360px | Measure the rendered boxes at a phone width; a flex or grid child with no `min-width: 0` beside a sibling set to `flex: none` is where to look first | The text stacks one character per line. Nothing overflows and the page does not scroll sideways, so a scroll check reports it clean |

**JET-specific checks.** These have no equivalent outside a JET app:

| Look for | Why it matters |
|---|---|
| An audit field rendered as an editable input (`Created_By`, `Time_Created_Server`, `owner`, and the rest) | The server owns those values; the input is a lie that will not save |
| A `checkbox` field sending the browser's `on` instead of `X` or `O` | Stores a value the form cannot read back |
| A `date` sent in any format other than `YYYY/MM/DD`, or `time` other than `HH:MM` | Rejected by validation, often silently in the UI |
| A subform list with no empty state | The most common empty screen in a JET app is a record with no child rows yet |
| A write with no confirmation that it landed | A record write returning success is not the same as the user knowing it worked |
| A custom UI whose back button is not wired | The device back button exits the form and loses the work |

## Pass 2: Walk it as four users

Pick the two or three that fit the app, walk the primary task end to end as each
one, and report what actually stops them. Name the screen and the step. A generic
worry is not a finding.

These four cover the ways JET apps are really used. An inspection app lives or
dies on the first; an approval queue on the second.

### The field user, on a phone, one-handed

Outdoors, possibly in gloves, possibly on bad signal, doing this thirty times a day.

Walk it and look for: controls too small or too close together to hit while
moving; anything that requires two hands or precise aiming; a form long enough
that losing signal loses the work; a photo or signature step that cannot be
retaken; text unreadable in daylight; no indication of what is saved and what is
not.

The question that matters: **can they finish one record without stopping?**

### The back-office reviewer, on a desktop, doing fifty in a row

Comparing records, approving, rejecting, correcting. Speed and scanning matter more
than beauty.

Walk it and look for: information that forces opening a record to see something
that should be in the list; no keyboard path through the queue; a filter or sort
that does not survive coming back from a record; bulk work that has to be done one
at a time; a destructive action sitting next to a routine one.

The question that matters: **is the tenth record faster than the first?**

### The first-timer

Has never seen this app and was given no training. Will guess, then give up.

Walk it and look for: an unlabeled icon carrying a meaning; a term from the
database rather than their job; no visible starting point; an action whose result
is not confirmed; no way back or undo; a form that only explains a rule after it
has been broken.

The question that matters: **is the first action obvious within five seconds?**

### The keyboard and screen-reader user

Tabs through everything, never sees a hover state, may be zoomed to 200%.

Walk it and look for: a focus indicator that is missing or invisible; a tab order
that jumps around the screen; a custom control that cannot be operated without a
mouse; a modal that does not trap focus or restore it on close; state carried only
by color; an image or icon button with no accessible name; contrast below the
threshold in `jet-ui-quality`.

The question that matters: **can the task be completed without a mouse?**

## Pass 3: Read the cognitive load

Cognitive load is the mental effort the screen demands. Three kinds, and they are
not equal:

- **The task's own difficulty.** Inherent to the work. You cannot remove it, only
  structure it: break it into steps, supply defaults, group decisions that belong
  together.
- **Effort the design added.** Unclear labels, competing elements, an unnecessary
  step, a pattern that behaves differently here than it did on the last screen.
  This is pure waste. Remove it wherever you find it, and it is what this pass is
  hunting.
- **Effort spent learning.** Someone building a mental model of the app. This one
  is worth protecting. Consistent patterns and feedback that confirms understanding
  are what turn a first-timer into the reviewer above.

Then walk the screen for the eight patterns below. They are the shapes that
added effort actually takes. Each has a fix, and the numbers behind them are in
the Laws of UX table in `jet-ui-quality`.

| Pattern | What it looks like | Fix |
|---|---|---|
| Wall of options | Ten or more choices at once with no hierarchy | Group them, mark the common one, reveal the rest on demand |
| Memory bridge | A value from step 1 needed at step 3 and no longer visible | Show it where it is needed, or keep it on screen |
| Hidden position | No indication of where the user is or how far through | Breadcrumb, active state, step count |
| Jargon barrier | A field or status named for the database, not the job | Rename to the word the user says out loud |
| Flat hierarchy | Every element has the same weight, nothing leads | One dominant element, two or three secondary, the rest quiet |
| Inconsistent pattern | The same kind of action works differently in two places | Standardize; same action type, same control |
| Split attention | Reading, deciding, and navigating demanded at once | Sequence it, one decision at a time |
| Context scatter | Information for one decision spread across screens or tabs | Bring it together where the decision is made |

A screen with none of these is not necessarily good, but a screen with three or
more is measurably hard to use, and the user will feel it as "confusing" without
being able to name it.

## Pass 4: What should be removed

The three passes above hunt for rules that were broken. This one hunts for
things that are individually correct and collectively too much, and it exists
because a screen can pass every earlier pass and still look unfinished. A board
reviewed with passes 1 to 3 came back clean while carrying **five distinct
non-neutral colours inside a single card**, because no rule was broken: each
coloured element was justified on its own.

Measure on the **rendered page**, not the source. The source shows what was
declared; only the screen shows what a user sees at once.

| Count | Where | Fails at |
|---|---|---|
| Non-neutral colours in one row or card | Pick the busiest one | more than 2 total, or more than 1 encoding |
| Chrome colours on the screen | Buttons, links, selection | more than 2 |
| Meanings per colour | Follow one hue across the page | any hue meaning two things |
| Colours in one chart | Per chart | more than one per series |
| Row height | A list row | outside 44 to 52px |
| Lines of content on a card | The tallest card | more than 3 |
| Rows visible at 900px tall | The main list | fewer than 8 |
| Type sizes in one view | Count distinct rendered sizes | any size not in the declared scale, counting `--fs-tick`, `--fs-axis` and `--fs-figure*` as part of it |
| Area fill opacity | Every filled region under a line | below 0.18, where colour lives only in the stroke |
| Explanatory paragraphs | Count them, then read each against the heading above it | more than 3, or any that restates its heading |
| Controls that do nothing | Follow every control to what it changes | a back control with nowhere to return to, a filter with one option |

Then ask the three questions no count answers:

- **What is this screen for, and does the loudest thing on it match?** If the
  boldest, largest or most saturated element is not the thing the user came to
  do, the emphasis is spent wrong.
- **Which element could go without changing what the user can do?** There is
  almost always one. Name it. That is a finding, not a suggestion.
- **Which of these colours means something?** A hue used for category, for
  status, and for branding in the same view has stopped carrying meaning.

Report these as **Damaging**, and phrase them as counts, because a count cannot
be argued with the way "it feels busy" can.

## Severity

Three levels. Assign one per finding, and do not score the screen as a whole:
a number invites arguing about the number instead of fixing the finding.

- **Blocking.** A user cannot complete the task, loses work, or cannot use the
  screen at all. Keyboard traps, data that silently fails to save, and a control
  that cannot be operated on the target device all sit here.
- **Damaging.** The task can be completed but the screen costs time, causes
  mistakes, or looks unfinished to a client. Most findings land here.
- **Worth fixing.** Real but survivable. Batch these; do not let them crowd out
  the two above.

If everything is Blocking, nothing is. Be willing to rank.

## Report format

One entry per finding. Keep it short enough that the whole review is read.

```text
[Blocking] Photo step cannot be redone
  Where:    Inspection detail, photo subform
  Who:      Field user
  Evidence: Once a photo is attached the control shows the filename with no
            remove or retake action. A blurred photo means deleting the row.
  Fix:      Add remove and retake to the attached state, per the file control
            in jet-ui-quality.
```

Then a short summary: how many findings at each severity, and the one thing to
fix first. Nothing else. No score, no grade, no praise section written to soften
the list.

Two rules that keep a review honest:

- **Every finding names a place and a consequence.** "The spacing feels off" is
  not a finding. "The submit and delete buttons are 4px apart on the record
  footer, and delete is unconfirmed" is.
- **Say what is already right, briefly, and only where it is true.** A reviewer
  who finds nothing good is not reading carefully, and a list with no credit in
  it gets defended against rather than acted on.

## What this skill will not do

- **Grade the screen.** A single score hides which finding matters.
- **Rewrite the interface.** Critique reports; fixing is a separate pass, run
  against `jet-ui-quality`.
- **Judge the brand.** Whether the palette is right is a `jet-brand` question,
  and on a client-branded app it is the client's call.
- **Invent a finding to fill a section.** A pass that turns up nothing is a
  legitimate result. Say so and move on.

## Cross-references

| Need | Skill |
|---|---|
| The rules being checked, and the fix for each | `jet-ui-quality` |
| Color, typography, icons, brand | `jet-brand` |
| Embedding the app inside a JET form | `jet-custom-ui` |
| Field types and what each one stores | `jet-api-v3-admin` |
| Reading and writing the records behind the screen | `jet-api-v3`, `jet-api-v2` |
