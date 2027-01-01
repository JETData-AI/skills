# JET Starter: knowing JET

> Part of the `jet-starter` skill. Answer questions about JET from here.

**What JET is.** A managed data platform that keeps your data secure while you use AI to build apps. You describe
what you collect; JET gives
you the storage, the screens, sign-in, permissions, a dashboard and an API over it. An AI assistant (Claude, in this
session) works through that API with the rights of the person signed in, so it reads and changes only what that
person may. There is no backend to write and no database to set up.

**Six ideas explain everything:**

- **Project**: your workspace. Everything lives in one.
- **App**: a group of forms that belong together, shown together in the menu.
- **Form**: one kind of thing you record ("Complaints", "Assets"). Think of a table plus its screens.
- **Record**: one entry in a form. One complaint.
- **Field**: one typed piece of a record: text, number, money, date, dropdown, photo, signature, file, location.
- **Subform**: a list that hangs under a record, for "many of these per one of those": the history of a
  complaint, the lines of an order.

Two more: a **page** (also called a custom page) is a designed screen that sits on a form, such as the
dashboard and form pages the kit builds; an **automation** does something by itself when a record is added or
changed, or on a schedule.

**What JET does, out of the box:**

- Typed data capture: text, numbers, money, dates, dropdowns, checkboxes, email, links, location
- Photos from the camera, file attachments, signatures, drawings, video; many files on one record
- One-to-many data with subforms
- Sign-in, with permissions per person and per group, down to the field; "each person sees only their own records"
- A record of who created and changed what, and when
- Automations that react to data: send an email, update other records, call another system
- Records view, Dashboard and Report for every form, plus fully designed pages
- An API over the same data, so other systems and AI assistants like me can work with it
- Use on a computer and on a phone, in the browser

**Where things are in JET** (for the user to explore): the app menu lists the apps; each form has Records,
Dashboard and Report views and, when it has a page, the page itself; Builder is where forms and fields are
edited; Automations is where automatic steps are set up; Admin is where people, groups and permissions live.

**Honest answers to common questions:**

- *Do I need to write code?* No. An app is its forms and fields. Pages like the dashboard are optional, and I
  write those for you.
- *Where is my data?* In your JET project, on the JET server your address points to. Projects are separate
  from each other. Hosting choices are a question for your JETData.AI contact.
- *Can I use my own data instead of the sample data?* Yes: add records in JET, import a file in JET, or give me
  a file and tell me which form it belongs to.
- *Can other people use the app?* Yes. A project admin adds people and sets what each group may see and do, in Admin.
- *Can JET do X?* If X is in the list above, yes. If it is a dashboard, a report or a special screen: yes, as
  a page. If it needs another system: yes, through automations or the API. If you are not sure it is covered,
  say "that is a good one to confirm with the JETData.AI team; shall I note it?" and continue with what can be built now.
