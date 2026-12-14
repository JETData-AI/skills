# jet-automation: Conditions

> Part of the `jet-automation` skill. Back to [SKILL.md](../SKILL.md), which holds the rules that apply to every call and the list of the other reference files.

## Conditions: the expression language

A boolean expression. True → actions run. Empty → run on every matching event.

**Operators:** `==` (equal), `!=` (not equal), `<` `>` `<=` `>=` (numeric/time), `AND` and `OR` (also
spelled `&&` and `||`), and brackets to group them. Operands may be quoted (`'...'`) or bare; quote
text, leave numbers bare.

**Arithmetic on field values works inside a condition.** `{Qty}*{Price}>100` is evaluated with the
stored values. Write a numeric field as `(float)'{Field}'` whenever it can be empty or hold text:
an empty bare `{Field}` leaves a dangling operator and the engine then skips the automation without a
history row, while `(float)''` counts as 0. Verified on 6.1.5 by firing each shape with a true and a
false record: `A OR B`, `(A AND B) OR C`, `A AND (B OR C)`, `(float)'{Qty}'*(float)'{Price}'>=(float)'{Limit}'`,
`&&`, `||`. Deeper nesting was not tested.

**Functions:**
- `ischanged('{Field}','{Field_old}')`: true when the value changed (new vs. previous).
- `toTime('...')`: parse a time or date string for comparisons.

| Function | Gen7 | JET 6.1 |
|---|---|---|
| `ischanged()` | Runs on every save path, with the stored previous values | Runs on form UI saves and static-key API writes. On session-API writes it does not run: the condition counts as not met |
| `toTime()` | Runs on every save path and in `testTriggerCondition` | Same split: on session-API writes the condition counts as not met, and `testTriggerCondition` answers "Condition evaluation failed". Compare a zero-padded 24-hour text instead (`'{ClockOut}'>'17:00'`) |

**Examples**
```
ischanged('{Status}','{Status_old}') AND '{Status}'=='Approved'
ischanged('{ApprovedFinal}','{ApprovedFinal_old}') AND '{Status}'!='Rejected'
toTime('{ClockOut}')>toTime('05:00 PM')
'{Region}'=='SG' AND ('{Status}'=='A' OR '{Status}'=='B')
(float)'{Qty}'*(float)'{Price}'>=(float)'{Limit}'
```
Validate syntax with `validateTriggerCondition` (admin API) before saving.

**Gen7 checks the condition when it is saved.** `createTrigger`, `updateTrigger`, `importTriggers`, `validateTriggerCondition` and `testTriggerCondition` all run the same check, and refuse a condition the engine could never run instead of storing it:

- The text must read as one complete expression. `== 5` is refused with `The condition cannot start with a comparison sign such as == or >: put a field, text or number in front of it.` and `'{Status}' == ` with `The condition is not one complete expression: it stops before the expression is complete. Check for a missing or extra sign, bracket or quote`.
- A condition is an expression and nothing else: values, operators, brackets, casts such as `(float)`, and the helper functions (`ischanged`, `toTime`, `isequal`, `sysdate`, the date and amount helpers, plain text, number and date functions). No variables, assignments or second statements. Anything else answers `This condition uses something automations do not allow (...)`.
- Quote text references: `'{Status}' == 'Open'`. An unquoted `{Status} == "Open"` fails the test exactly as it fails in a running automation.

On **JET 6.1** the save stores the condition as given, and one the engine cannot run is skipped on every run with no reason logged. There, `validateTriggerCondition` plus a real test write is the check.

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
- `AND` / `OR` and `&&` / `||` both work; brackets group (one level verified)
- Arithmetic on numeric fields works: write them as `(float)'{Qty}'` so an empty value counts as 0
- Field references in `{curly braces}`, inside single quotes as in the examples (`'{Status}'`)
- String literals in `'single quotes'` 
- Values implicitly compared as strings (numeric comparison still works for digit-only values)
- Operators: `==`, `!=`, `>`, `<`, `>=`, `<=`, `&&`, `||`
- Validate via `validateTriggerCondition` before saving
