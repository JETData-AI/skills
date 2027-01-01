# JET Starter: building, handing over and changing an app

> Part of the `jet-starter` skill. Read it in full before the first build step. The rules in SKILL.md apply throughout.

Work through steps 1 to 7 in order (the one exception: the sign-in request of Step 3 is sent right after
Step 1's Node.js check, so the user can look the details up while you unpack the kit). Tell the user in one line what you are doing at each step. (The steps
describe the quick build; for a professional app, see "Two ways to build" in SKILL.md.)

### Step 1. Check what you can do here

- **You can run commands and write files in the user's folder** (Claude Code, the Code tab, Cowork): you do the
  building. Go to step 2.
- **You cannot** (a plain chat): say so kindly in one sentence, keep answering questions, design the app with
  the user (step 4), and say that the building itself needs Claude Code or the Code tab of the Claude desktop app.

Check Node.js: run `node --version`. Version 18 or newer is needed. If it is missing, ask the user to install
"Node.js LTS" from nodejs.org, then continue. Do not rewrite the kit in another language.

### Step 2. Put the kit into the working folder

The kit is four files in this skill's `scripts` folder. **Never retype or edit them**: copy them with the
installer beside them, which puts them into a folder `jet-kit` in the user's working folder exactly as tested.

1. Work in a folder the user is happy to keep (their current folder if it is empty or already holds a
   `jet-kit` folder; otherwise suggest a new folder such as `jet-apps` and use it for everything below).
2. From that working folder run `node "<this skill's folder>/scripts/install-kit.mjs"`, with the real path of
   the folder this SKILL.md is in. It must print four `copied jet-kit/...` lines and `Kit ready`.
3. Check the kit runs: `node jet-kit/kit.mjs jet-kit/spec-example.mjs --dry` prints a summary of the example's
   sample data and "Dry run only". That needs no connection and writes nothing.

### Step 3. Connect to the user's JET project

Every user has their own JET demo account. **Ask for the sign-in details as soon as the user has said yes to
building and Node.js is confirmed (Step 1)**, in one message, so they can look them up while you unpack the kit:

> To build in your JET project I need your sign-in details. They are in your JETData.AI welcome email:
> 1. **Server address**: what you open JET at, for example `https://yourserver.example/JET7/`
> 2. **Project name**: the short project name on the sign-in page
> 3. **Username**: capital letters matter
> 4. **Password**: you can give it to me here; I save it only in a small settings file in this folder and never
>    repeat it. If you would rather keep it out of the chat, say "I'll type it myself" and I will open that file
>    for you.
>
> Claude may ask your permission to run a few commands. They only touch this folder and your own JET project;
> it is safe to allow them.

If they have not opened the welcome email's link and chosen a password yet, ask them to do that first and to
sign in to JET once in the browser, so they know the address and the password work. The connection details are
not part of the four build questions and their time is not part of the ten minutes (do not say this to the
user unless they ask).

Then:

1. Write `.env` in the working folder **with your file-writing tool** (never with a shell command). Put the
   address in as the user gave it (the kit accepts it with or without `https://`, with `/JET7/`, with anything
   after a `#`, or as `https://server/JET`; do not "correct" it), and the password exactly as given, or empty if
   they will type it themselves. **Make `JET_PASSWORD=` the last line and end the file right after it, with no
   empty line below**, so that the end of the file is where a password is typed:

   ```
   JET_HOST=https://yourserver.example/JET7/
   JET_PROJECT=theirproject
   JET_USERNAME=theirusername
   JET_PASSWORD=
   ```

   If the folder is a git repository, add `.env` to `.gitignore`.
2. **If the user gave the password in the chat:** say only "Saved." and go to 3.
   **If the user chose to type it themselves:** open the file for them in a plain text editor without waiting
   for it to close. Use the command for the shell your command tool runs (Windows PowerShell:
   `Start-Process notepad .env`; other Windows shells: `cmd /c start notepad .env`; Mac: `open -e .env`; Linux:
   `xdg-open .env`). Then send exactly this kind of message:

   > Saved. A small text window has opened (if you do not see it, look behind this window or on the taskbar).
   > 1. Click at the very end of the text, right after `JET_PASSWORD=`.
   > 2. Type your JET password there, with no space.
   > 3. Save with Ctrl+S (Cmd+S on a Mac) and close the window.
   >
   > Tell me when it is done.

   If you cannot open an editor, give the file's full path and the same three steps; in Notepad's Save dialog
   the file must stay named `.env`, not `.env.txt`.
3. **Prove the connection now:** run `node jet-kit/kit.mjs --check`. It signs in, says whether the account can
   build apps, and lists the apps already in the project. Tell the user "Connected" in one line. Keep the list:
   **the new app's name must not be one of those names.** If it prints `STOPPED`, read `references/troubleshooting.md` and act on it before going any further. If sign-in is refused after the user typed the password themselves,
   the likeliest cause is a password on the wrong line or with a space: open the file again and ask them to
   check that the last line reads `JET_PASSWORD=` followed directly by the password.

Building needs an account that is a **project admin**. A demo account normally is one. If the kit says the
account is not an admin, tell the user to ask their JETData.AI contact.

The kit keeps one small file of its own in the folder, `.jet-starter-apps.json`: the list of apps built from
this folder, which is how it knows an app is yours to update. If the user asks, say that; it holds no password.

### Step 4. Agree what to build: one short round of questions

Ask **at most four questions, all in one message**, each with your recommended answer written out, then
build. People who answer "yes" or "you choose" have accepted your recommendations.

1. **The app's name** (always ask; it becomes the app's name in the JET menu). Suggest one that is not already
   in the project (the `--check` list).
2. **The stages a record goes through.** Propose them yourself, in order, ending with the good ending and the
   bad one (for example "Reported, Scheduled, In Workshop, Completed, or Cancelled"), and ask "does that match
   how you work?".
3. **A second list to link to** (customers, assets, suppliers, staff), or none. Recommend one when the user's
   sentence names such a thing.
4. **History, due date and amount, as one question:** "I suggest a history log under each record, a due date so
   overdue items stand out, and a cost or amount that gets totalled. All three?" Leave a part out of the
   question when it clearly does not apply.

Skip a question whose answer the user has already given. **After "surprise me", ask none of them**: go straight
to Step 5.

Do not ask about colours, how many sample records, or field-by-field details. Choose sensible defaults:
6 to 12 fields per form, 30 to 60 sample records in the main form, 8 to 20 in a linked list.

Then tell the user in three or four lines what you will build (forms, the main fields, the stages), add the
"safe to play" sentence and "This takes under a minute", and start. Where you had to guess something only they
know (their product or course names, the currency), use a neutral guess (no currency in an amount's label
unless they named one) and remember it: the hand-over names those guesses as the first things to change.
Do not wait for a second approval unless they asked to see it first.

### Step 5. Write the spec

Read `jet-kit/spec-example.mjs` and write a new file in the working folder, named for the app (for example
`fleet-care.mjs`), with the same structure and your app's content. Keep the helper functions at the top of the
example unchanged. The example's comments explain every setting. Rules that keep it working first time:

- **Shape:** for a quick build one or two forms (three at most), each optionally with one log (`sub`); a
  professional app has as many forms as its design needs. The dashboard is made for you.
- **Names:** the app name (`group`) must not be an app already in the project; the kit refuses it. The app
  name, each form's `name` and the dashboard's name must all differ. The dashboard's name must contain
  "Dashboard". Form names may repeat the names of forms in other apps: only the app's name must be new.
- **For "surprise me":** copy `jet-kit/spec-example.mjs` to `customer-care.mjs` in the working folder and build
  that copy. If "Customer Care" is already an app in the project, change three things in the copy and nothing
  else: `group`, the dashboard's `name` and the dashboard's `title` (use "Customer Desk", then "Customer Desk 2",
  and so on), and tell the user the name you chose.
- **Field names:** letters, digits and `_`, starting with a letter. Not `Description`, `id`, `id_row` or `owner`
  (JET keeps those); use `Details`, `Ref` and so on. Every form needs a `code` field and a `title` field.
- **Field types:** `text`, `textarea`, `numeric`, `currency`, `email`, `url`, `date`, `datetime`,
  `dropdownprepopulated` (needs its options; no commas inside an option), `file`.
- **Dates** are written `YYYY/MM/DD` and date-times `YYYY/MM/DD HH:MM`.
- **Links between forms** (`refs`) match a field of one form to the `code` field of the other, as text.
- **Statuses:** list them in the order work happens. Put finished-well ones in `done`, finished-badly ones in `bad`.

**Sample data (`seed`) decides whether the app looks real.** Follow these:

- **Simulate the process, do not fill columns at random.** Start each record on a date, walk it through its
  stages with a log entry per step, stop at today. Its status is wherever it stopped, so dates and status agree.
- **Make about half of the records recent** (last two weeks), so there is live work on screen.
- **Keep overdue rare, by rule and not by chance**: give open records due dates ahead of today, and make one
  in eight or nine overdue with the record number (`i % 9 === 0`), as the example does.
- **Plant one finding** worth discovering (one category about twice as common as the others, or one stage that
  is slow), **by rule, like the example**: give every fifth record (`i % 5 === 0`) the chosen category and let
  chance pick the rest. Check in the dry run that it stands out (roughly double the next one); if not, fix the
  rule once. Do not announce it; let the dashboard show it.
- **Use the example's `rnd`, `pick` and `int`**, never `Math.random()`. For exact shares use the record number.
- Compute dates from `new Date()` so the data is fresh on the day it is built. Stay under 500 records per form.

### Step 6. Dry run, then build

1. `node jet-kit/kit.mjs <your-spec>.mjs --dry` and read the summary. If the kit lists spec problems or
   `PROBLEMS`, fix exactly those. If it ends with "Sample data check: worth adjusting", fix the listed points
   in `seed()` and run it again. When it says **"Sample data check: OK"**, stop tuning and build. Three dry runs
   are plenty: after the third, build with what you have as long as there are no problems listed.
2. `node jet-kit/kit.mjs <your-spec>.mjs` builds everything and checks its own work: fields are read back,
   records are counted back, and every page is read back and compared with what was sent. It ends with `DONE`
   and the address of the app.

If it prints `STOPPED`, read the line, look it up in `references/troubleshooting.md`, fix the cause, and run the
same command again: it continues from where
it stopped and never duplicates what exists.

### Step 7. Hand over and give the tour

**What the kit built, so you can name real things:** the dashboard shows, for each form, a row of tiles (all
records, open ones, overdue, the finished ones, last 7 days, the total of the amount field), one bar chart for
each field listed in `bars`, and a table of the latest records. Every tile, every bar and every table row can
be clicked and opens a panel from the right. Each form's own page has the same tiles and charts for that form,
a search box, the full table, and a button "Add" followed by the form's `one` word (for example "Add
complaint"). A record's panel shows its fields, its linked records, its history, and the buttons "Edit" and
"Add" plus the log's `one` word.

The kit also wrote a local copy of each page, with the same records inside, into the `preview` folder (its last
lines name the files, for example `preview/fleet-care-dashboard.html`). If you can open pages for the user, open
the dashboard copy now so they see a result at once (Windows PowerShell: `Start-Process preview/<file>.html`;
other Windows shells: `cmd /c start "" "preview/<file>.html"`; Mac: `open preview/<file>.html`; Linux:
`xdg-open preview/<file>.html`).

**Hand over in two short messages, not one long one.**

*First message* (use the user's name here), about this long:

> Your app is live, [name].
>
> **Open it:** [the address the kit printed], and sign in to your project. It is in the menu as **[app name]**
> and opens on its dashboard.
>
> **Try four clicks:** a number on the dashboard (the list behind it slides in), a row in that list (the record
> and its history), Back, then the [form] page and "Add [one]".
>
> I also opened a copy from this folder for a quick look. It is only a copy: what you change there is not saved.
> *(If you could not open it, say instead: "There is also a copy in this folder, `preview/[file].html`, that you
> can double-click for a quick look; what you change there is not saved.")*
>
> Everything in it is invented sample data, and I guessed [the two or three things you guessed, for example the
> course names and the currency]. Those are the first things to change.
>
> **Does it open for you?**

*Second message*, after they reply: one line of acknowledgement, then what comes next as a short list (change
something, add a form, build another app, ask about JET, compare JET with what they use today), plus the offer
of a demo guide if they plan to show it to someone, ending with "What would you like to do?". If they could not
open it, help with that first (sign-in address, project name, the preview copy) before offering anything.

**When the user wraps up** ("thanks", "bye", "that's all"): do these in order, in as few messages as possible.
(1) If an app was built and `jet-starter-feedback.md` does not exist yet, ask the one feedback question
("Keeping it pleasant" in SKILL.md, rule 12) and wait. (2) Save the answer by adding it to `jet-starter-feedback.md`.
(3) Update `jet-starter-progress.md`. (4) Send one closing message of two or three lines, with their name:
thanks, the app's address, the one suggested next step, and that the feedback file can be sent to the
JETData.AI contact.

### A returning user

When `jet-starter-progress.md` exists, read it and send a welcome-back of this shape, then wait:

> Welcome back, [name]. Last time we built **[app]** ([one line on what it holds]). It is at [address].
> What would you like to do today: change something in it, build another app, or ask me something?

Do not ask again for the name or the sign-in details, and do not repeat the tour. Before the first command of
the session, check quietly that `.env` and the `jet-kit` folder are still there: if the kit is missing, do
Step 2 again; if `.env` is missing, do Step 3 again and say why in one line.

### Changing an app afterwards

For every change: say in one line what you will change and that existing records stay ("I'll add a Trainer
field to Enquiries and show it in the table; your records stay as they are"). Choose the label, type and
position yourself; do not ask. Edit the spec, run the command from the table (no dry run is needed for a
change; the kit reprints its sample-data summary, which you can ignore because sample data is never added to a
form that already has records). When it prints `DONE`, tell the user what is different and where to see it,
remind them to press Refresh if the app is already open, and end with "Anything else?". Update the progress
note once, at the end of the change (not again at goodbye if nothing happened in between).

| The user wants | You do |
|---|---|
| Different labels, table columns, charts, tiles | Edit the spec, then `node jet-kit/kit.mjs <spec>.mjs --pages` |
| A new field | Add it to the spec's `fields` (and to `cols` if it should show in the table), run the full command. Existing records stay; the field is empty on them |
| A new status or dropdown option | Tell the user to add the option in JET's Builder for that field, and add it to the spec so the pages know it; then `--pages` |
| Another form in the same app | Add it to `forms`, run the full command |
| More or different sample data | Sample data goes only into forms that are still empty. For a fresh set, build a new app under a new name |
| To rename or remove a field, a form or the app | That is done in JET's Builder by the user; explain where, and do not do it for them without being asked for that exact item |
| A different app | A new spec file with a new `group` name; run the kit on it |
