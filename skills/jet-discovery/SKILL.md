---
name: jet-discovery
description: 'Finds the real problem behind a request before anything gets built. Use when someone describes an app in solution shape ("we need an attendance app", "build us a dashboard", "can you make a system for this") while what actually breaks today, who it breaks for, and what it costs are all still unstated. Also use when a brief arrives as a feature list, when a stakeholder cannot say what hurts, or when a scope has to be written from an unclear ask. Owns the problem: whether it is real, whose it is, and what it costs. Delegates the app itself to jet-new-app. NOT app creation: load this when the ask has no outcome in it yet, not when someone already knows what they need built. [v1.9.0 · any JET version]'
metadata:
  version: "1.9.0"
  package: "jet-skills-standard"
  package_version: "3.4.0"
  released: "2026-12-11"
  jet_api: "none"
  jet_verified: "any"
  version_check: "jet-start"
---

# JET Discovery — find the problem before building the answer

> **Skill version 1.9.0** · package `jet-skills-standard` 3.4.0 · released 2026-12-11. Applies to any JET version (no API calls depend on it).

A solution is an answer to a problem. When the problem is unstated, nobody can judge whether the answer is right — including the person who asked for it.

This skill owns one thing: **establishing that a problem is real, whose it is, and what it costs.** It does not decide what to build. That judgement belongs to [`/jet-new-app`](../jet-new-app/SKILL.md), which needs a stated outcome to recognize an archetype.

## When to use this

One question decides it:

> **Can they name what breaks today, who it breaks for, and roughly what it costs?**

**No** → load this skill.
**Yes** → they have an outcome. Go straight to [`/jet-new-app`](../jet-new-app/SKILL.md).

Most requests arrive already shaped as a solution, because naming a tool is easier than naming a pain. "We need an attendance app" is a solution. "Payroll is wrong most months because attendance is recapped by hand from paper sheets, and it costs the finance lead a day each cycle" is a problem — and only the second one says what the app would have to change.

Do not load this when someone already describes an outcome: "I need to track customer complaints through a status lifecycle, each with an owner" is ready for [`/jet-new-app`](../jet-new-app/SKILL.md). Running an excavation there is a tax on someone who has already done the thinking.

## How this skill works

You are interviewing, not collecting requirements. Five rules carry the whole method.

**Ask one question per turn.** Never batch. Each answer decides the next question — that is what makes this an excavation rather than a form. A list of seven questions gets seven shallow answers.

**Ask about the past, not about opinions.** "When did that last happen — walk me through that day" surfaces facts. "Do you think this is a big problem?" surfaces politeness. People guess badly about what they need and remember accurately what they did.

**When the answer is a solution, dig behind it.** "What made you picture it that way?" or "if that already existed, what would have been different on the day it last went wrong?" The second one is stronger, because it forces a concrete scene.

**Treat hedges as assumptions, not facts.** "Usually", "probably", "it should", "I think", "more or less" — that is an assumption dressed as a fact. Write it in the assumptions list and keep going. Do not challenge it in the moment; that turns an interview into a cross-examination and people stop volunteering.

**Check whose problem it is.** The person answering may not be the person who feels the pain — someone relaying a colleague's or a customer's complaint is giving second-hand evidence. That still counts, but say so in the write-up, and ask whether the person who lives it can be reached. One account from the person doing the work beats three descriptions of it.

Run the conversation in whatever language the other person is using.

## What to dig for

Not a checklist to run top to bottom. Follow whichever line the last answer opened.

| Axis | What to ask for | Why it earns its place |
|---|---|---|
| Who | The specific role that feels it — not "users", not "the team" | A problem nobody owns is a problem nobody will confirm |
| Last occurrence | When it last happened, told as a story | Turns an opinion into evidence |
| Current workaround | What they do about it today | People only invent workarounds for real problems — and the workaround is usually the spec |
| Cost | Hours, money, error rate, frequency | Converts "it's a hassle" into something a build can be measured against |
| Why now | What changed that makes this urgent | A problem with no trigger has no budget and no deadline |
| Cost of doing nothing | What happens if this is never fixed | The fastest test of whether the pain is real |
| Prior attempts | What was tried, and why it stopped working | Stops the build repeating a dead end |

The workaround axis is the highest-yield one. Whatever spreadsheet, WhatsApp group, or paper form they invented is a working prototype of the app, built by the person who has the problem.

## When to stop

Stop when you can name **one specific incident, one specific person, and one specific cost.** That is bedrock — every claim above it now rests on something.

"I don't know" is not a failure. It is an assumption to record and move past. Some of the best discoveries end with a short list of things nobody can answer yet, which is far more useful than a confident guess.

Do not stop merely because you have enough to write a scope. Enough-to-scope and actually-found-the-problem are different points, and the gap between them is where wrong apps get built.

## What to hand over

When digging is done, deliver all four in one message.

**1. The problem statement**

> [Role] cannot [do what] when [situation], because [cause]. It costs [number] per [period]. Last occurrence: [the specific incident].

If it contains no number, the digging is not finished.

**2. Assumptions, and the cheapest way to test each**

A table of: the assumption | what breaks if it is wrong | how to check it. Every check should be a conversation, a spreadsheet, or an hour of watching someone work. If the cheapest test you can think of is "build it and see", that assumption has not been thought about yet.

**3. Scope**

What solving this actually requires, and an explicit out-of-scope list. Keep it inside what JET does — [`/jet-faq`](../jet-faq/SKILL.md) answers what the platform can and cannot do, and a scope that promises something outside that envelope is a scope that fails at build time.

**4. A recap to confirm**

Five sentences maximum, in the other person's language, written to be sent back with "have I understood this correctly?" Wrong understanding is cheap to fix here and expensive to fix after a build.

## Discovery does not always end in an app

Three endings are all successes:

- **Build it** → hand the problem statement to [`/jet-new-app`](../jet-new-app/SKILL.md), which recognizes the archetype and interviews for the fields that shape needs.
- **Don't build it** → the pain is real but the fix is a process change, a conversation, or a spreadsheet that already exists. Say so. An app added to a broken process makes the process broken and expensive.
- **Not yet** → the pain is claimed but unevidenced. Name the cheapest test and stop there.

A discovery that always ends in "yes, let's build" has stopped being a discovery. The cost of that arrives later, as an app that gets opened twice and then quietly abandoned — which is far more expensive than the conversation that would have prevented it.

## Handing over to the build

[`/jet-new-app`](../jet-new-app/SKILL.md) starts from a stated outcome. The problem statement is that outcome, with the evidence attached.

Pass the cost figure across explicitly. It is the acceptance criterion: the smoke test in Phase 5 proves records flow, but the number from discovery is what proves the app did the job. "The recap that took a day now takes ten minutes" is a finished app. "`createRecord` returned success" is a working form.

## Red flags — stop and dig again

- A feature was proposed before the problem statement existed
- The problem statement contains no number
- "Users want it", "to be more efficient", "so it's tidier" — nobody is named
- Every answer arrived in a single turn, which means the questions were batched
- A hedge was written down as a fact
- The stated problem is the requested solution rephrased as an absence: "the problem is they don't have a dashboard"

That last one is the most common and the hardest to catch. It reads like a problem statement and carries no information — the test is whether it survives deleting the proposed solution from the sentence.

## Cross-references

- [`/jet-new-app`](../jet-new-app/SKILL.md) — takes the problem statement and builds the app
- [`/jet-faq`](../jet-faq/SKILL.md) — what JET can and cannot do, for scoping
- [`/jet-setup`](../jet-setup/SKILL.md) — credentials, needed before building but not before discovery
- [`/jet-start`](../jet-start/SKILL.md) — conventions that apply across every skill
