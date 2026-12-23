# jet-automation: Conditions

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Conditions: the expression language

A boolean expression. True → actions run. Empty → run on every matching event.

**Operators:** `==` (equal), `!=` (not equal), `<` `>` `<=` `>=` (numeric/time), `AND` and `OR` (also
spelled `&&` and `||`), and brackets to group them. Operands may be quoted (`'...'`) or bare; quote
text, leave numbers bare.

**"and" and "or" inside a value.** From engine extension 1.195.0 the words `AND` and `OR` (any case,
with a space on each side) are logic only outside quotes and outside a `{Field}` name. Inside quotes
the value is compared as written: `'{Department}'=='Research and Dev'` matches that department and
`!=` leaves it out. Write a quote that belongs to the value with a backslash: `'Children\'s and Youth'`.
Before 1.195.0 every " and " and " or " is logic, also inside quotes, so such a value never matches
with `==` and always does with `!=`. A condition whose quotes do not pair up cannot be evaluated and
counts as not met, with `==` and with `!=` alike (seen on engine extension 7.235.0). On an earlier engine it
may count as met with `!=`: pair the quotes.

**Arithmetic on field values works inside a condition.** `{Qty}*{Price}>100` is evaluated with the
stored values. Write a numeric field as `(float)'{Field}'` whenever it can be empty or hold text:
an empty bare `{Field}` leaves a dangling operator and the engine then skips the automation without a
history row, while `(float)''` counts as 0. These shapes work: `A OR B`, `(A AND B) OR C`, `A AND (B OR C)`,
`(float)'{Qty}'*(float)'{Price}'>=(float)'{Limit}'`, `&&`, `||`. Check deeper nesting with `testTrigger` before relying on it.

**Functions:**
- `ischanged('{Field}','{Field_old}')`: true when the value changed (new vs. previous). Runs on every save path, with the stored previous values.
- `toTime('...')`: parse a time or date string for comparisons. Runs on every save path and in `testTriggerCondition`.

**Who is saving (engine extension 1.168.0 or later).** `{siteusergroups}` holds the permission groups of
the person whose save started the automation: the group names in name order, joined by commas with no space.
Test for one group as a whole name, in a condition or a step:
`in_array('Managers', explode(',', '{siteusergroups}'))`

- Only the groups the account is in. Being a project admin adds none.
- A comma inside a group's name is written as `‚` (U+201A, a low comma), so a name never splits: write the
  name with that sign when you test for such a group. A group whose own name holds `‚` is left out.
- It is read when the automation runs. A step that waits runs as the person who saved, with the groups they
  have then. `testTrigger` fills it with the groups of the admin who runs the test.
- It is empty for a share-link submit and a static-key (V2) save (nobody is signed in), for an account that is
  switched off, and when the groups cannot be read. So test for a group, never for the absence of one.
- JET fills these values itself: `{siteusername}`, `{siteusernameunencoded}`, `{siteuseremail}`, `{sitename}`
  and `{siteusergroups}`. A form field or a posted key with one of those names (any letter case) does not
  fill them, in a save or in `testTrigger`'s `test_data`.

**Examples**
```
ischanged('{Status}','{Status_old}') AND '{Status}'=='Approved'
ischanged('{ApprovedFinal}','{ApprovedFinal_old}') AND '{Status}'!='Rejected'
toTime('{ClockOut}')>toTime('05:00 PM')
'{Region}'=='SG' AND ('{Status}'=='A' OR '{Status}'=='B')
(float)'{Qty}'*(float)'{Price}'>=(float)'{Limit}'
```
Validate syntax with `validateTriggerCondition` (admin API) before saving.

**The condition is checked when it is saved.** `createTrigger`, `updateTrigger`, `importTriggers`, `validateTriggerCondition` and `testTriggerCondition` all run the same check, and refuse a condition the engine could never run instead of storing it:

- The text must read as one complete expression. `== 5` is refused with `The condition cannot start with a comparison sign such as == or >: put a field, text or number in front of it.` and `'{Status}' == ` with `The condition is not one complete expression: it stops before the expression is complete. Check for a missing or extra sign, bracket or quote`.
- A condition is an expression and nothing else: values, operators, brackets, casts such as `(float)`, and the helper functions (`ischanged`, `toTime`, `isequal`, `sysdate`, the date and amount helpers, plain text, number and date functions). No variables, assignments or second statements. Anything else answers `This condition uses something automations do not allow (...)`.
- Quote text references: `'{Status}' == 'Open'`. An unquoted `{Status} == "Open"` fails the test exactly as it fails in a running automation.

## Trigger condition syntax

Conditions evaluate against record field values. Format:

```
'{FieldName}'==''             // empty check
'{Status}'=='New'              // equality
'{Score}'>'80'                 // comparison (digit-only values compare as numbers)
'{Type}'=='A' && '{Score}'>'50'  // AND
'{Type}'=='A' || '{Type}'=='B'   // OR
```

**Rules:**
- **Compare on codes, not free text.** Use a field with fixed values, such as `'{Dept_Code}'=='RND'`. Before engine extension 1.195.0, choose values without the words `and` and `or`
- `AND` / `OR` and `&&` / `||` both work; brackets group (check deeper nesting with `testTrigger`)
- Arithmetic on numeric fields works: write them as `(float)'{Qty}'` so an empty value counts as 0
- Field references in `{curly braces}`, inside single quotes as in the examples (`'{Status}'`)
- String literals in `'single quotes'`
- Values implicitly compared as strings (numeric comparison still works for digit-only values)
- Operators: `==`, `!=`, `>`, `<`, `>=`, `<=`, `&&`, `||`
- Validate via `validateTriggerCondition` before saving
