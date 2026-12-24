# loka-hcnlh.184.20: a plain name for every field, independent review

- PR #951, branch `builder/last-20`, reviewed at `b3e6ae3154356645f139217c8ccbcbfe4565306d` (its own commits only, from `1372bfa72`).
- Governing: [build-open-page.md](../design/build-open-page.md) (last step), [builder-words.md](../design/builder-words.md) (last entries), [book-ui.md](../system/book-ui.md) (generic sheet, "A block").
- CI at the head: `ci`, `book-e2e` and `graph-diff` green.
- First verdict: **CHANGES REQUIRED** (B1, test only; the page is right today).

## Must be true

1. Every caption, unit and choice word says what the engine does with the field.
2. `offered` hides only what the engine refuses, and a value already in the file stays shown.
3. No older, better name is lost, and no two fields side by side share a name.
4. A Checks row says whose line is missing, once.
5. What is written is unchanged: the engine's word, never the shown one.
6. A test fails when a field has no name, or a choice is offered or worded wrongly.

## Findings

- **B1 (blocker, test only)** `mobile/app/author/captions.test.ts:61-74`, for `picks` in `mobile/app/author/build/form.tsx:263-267`: the test calls `choice` and `offered` and never draws the options that use them. Three breaks of `picks` each pass every author test. Without the `offered` filter, a fact's `scopes` offers party and realm again, which the engine refuses. Without `o === value`, a file that holds `realm` shows no option selected. Without the field argument, a conversation's `entry` reads `yes` and `no`, the "plain no" the test's own `Breaks` line says it catches. One test that draws a fact's scope (once holding `realm`) and a dialogue's `entry` holds all three.
- **S1 (should-fix)** `mobile/app/author/build/checks.tsx:160-170`: a reaction with an unwritten `narrate` line has the Checks row `steps › 1 › text`, the schema's words, against "never its schema's" in `book-ui.md:1448`. The same tail shows for an action (`What happens › When it works › Then › 1 › text`), an answer (`Answers › go › Then › 1 › text`) and a service (`What it gives › text`). Reactions read so before this PR. The schema walk skips these places (`SAID` in `captions.test.ts`), so nothing reports them.
- **N1 (nit)** `mobile/app/author/settings.test.ts`: this PR deletes the test of the names on leading and travelling answers. With `transition` captioned `Who` every author test now passes; the new walk asks only that a name exists. Also unnoticed: `instance` said as `each player`, `union` as `only these`, `entry: true` in the words of `false`, a cutscene's `narrate` step as `A question`.
- **N2 (nit)** `mobile/app/author/build/thingcaptions.ts:170`: `npc_pair` reads `One for each two people`. The engine keeps one per ordered pair (`kernel/ts/src/mechanics/fact.ts:34`): what A holds toward B is not what B holds toward A.
- **N3 (nit)** `docs/system/book-ui.md:1448` says every field of every kind has a plain name. The parts nested in a behaviour's rules keep the file's words, as `builder-words.md` says; name the exception here too.
- **N4 (nit)** `mobile/app/author/build/form.tsx:164`: a named field no longer shows its description beside it, so newly named ones lose help the name does not carry. `Wrong answers allowed` on a riddle no longer says that blank means no limit, or that the last wrong answer closes the choice for good. `Add…` still says it.

## Evidence

- Author tests 1365 of 1365 and `tsc` clean before any break; the tree clean after each.
- Names, units and choice words compared with the schema descriptions and `kernel/ts/src`: only N2 is inexact. `offered` hides party and realm on facts alone, and the engine refuses both.
- Old names against new: no better one shadowed. No two fields of one schema node share a name.
- Checks rows computed for every text field: `theirs` loses and repeats nothing.
- 16 breaks planted. Caught, 8: a dropped caption, swapped scope words, `offered` always true, the shown word written, `theirs` off, exits not `theirs`, and `tagName` off for an answer's test and for a fact's value. Not caught, 8: B1's three and N1's five.
- Not run: the live page, browser suites, a phone, a screen reader. Names were compared within one schema node, not across a whole drawn page. The PR body's own planted breaks were not re-run.

## Re-check

At `73993322378f6b0017d50b9210fa0a9263667009`: step 20's own changes since `b3e6ae315`, and the merge of `builder/world-19` in `checks.tsx` and `onward.test.ts`.

- **B1 closed.** `generic.test.ts` draws a fact's scope, once holding `realm`, and a conversation's `entry`. Each of the three breaks of `picks` turns it red.
- **S1 closed.** Drawn again: `Then › 1 › Words`, `What happens › When it works › Then › 1 › Words`, `Answers › go › Then › 1 › Words`, `What it gives › Words`. By the schemas, `text` is the only typed line in a step or a benefit without a name of its own, so `inSentence` covers them all.
- **N1 closed.** Each of the five wrong words turns `captions.test.ts` red. **N2, N3 closed.** **N4 left** by choice: `Add…` still says it.
- **The merge** keeps both sides: a settings row leaves out `World`, a root file's row has its names, and an author's key or an exit still says whose line it is. The dropped `Name` of a pool named no field: the schema gives a pool none.
- **N5 (nit)** `mobile/app/author/build/checks.tsx` (`theirs`, `s !== 'world'`): does nothing for the settings, where `world` has a name already, and every touched test passes without it. Elsewhere it is wrong: an answer the author keys `world` would lose its key from its row. Delete it.
- Touched test files 842 of 842 and `tsc` clean. 14 breaks planted: 13 caught, the other is N5's.
- No CI at this head: it was not pushed when checked.

Final verdict: **APPROVE WITH NOTES**
