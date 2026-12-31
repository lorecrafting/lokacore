# Build: the sentence

Every condition, every event a rule waits for and every list of steps is drawn as sentences, on a page and in the plain
form alike. [`say.ts`](../../../kernel/ts/play/say.ts) makes them from the patterns in
[`say_words.ts`](../../../kernel/ts/play/say_words.ts); `sentence.tsx` draws them and `sentencepick.tsx` changes them.
`say.test.ts` walks the schema and fails on a condition, event or step with no pattern, or with a field its pattern does
not say.

- **A rule** reads `When`, `Only if`, `Then`, in that order, then `Once`, `Not again for`, `After`.
  `Only if` always stands; with no condition it reads `Always`. A definition that extends another and
  writes no part of its own reads `As in its pattern`.
- **Build's voice** (loka-mgcff.18; `voice.test.ts` reads every page of the sample world for it). A sentence never says
  its own page's kind or name (`A transport.`, `It is called …` only while its pencil is open), a key or `~`. Weight is
  in kg from 1000 g; a length of time in its largest whole unit, days too; `once` and `twice`; a range of one number is
  that number; a short pool is in capitals (`HP`). A light says how long it burns, a detail is called what the player
  reads. What begins a sentence has a capital, a value too.
- **Words.** A thing is said by its name; one with no name by its key, spaces for `_`. An open filter reads as
  the widest word (*anyone*, *any room*). A word that can change carries a faint rule and is an inline link; the
  sentence's first other words are its verb.
- **A press** on a word opens its picker under its line, one at a time; a second press shuts it. A pick is one write,
  and closes it. A field that may stay open offers its widest word too; a part the sentence does not say yet is `＋
  <part>`. Of parts that exclude each other, writing one takes the others away in the same write.
- **The verb's picker** has a search field over groups, each entry as it would read. It offers only what the compiler
  takes in that place (`rules.ts` `offered`; after a wait or `After`, `waits`, with the reason above the list), plus the
  present one. A switch keeps the fields both take; a reference starts at the first the file may name. A rule's event
  that needs a room (`entity_entered_room`, `rested`) starts at the Book's room. The action a rule waits for is picked
  by its name from every area, a built-in command's left out, or is `anything` (loka-mgcff.35).
- **Conditions** join by `and…` and `or…` after the last line. A group reads `one of these:`, `all of these:`, `none of
  these:` or `not all of these:`, its lines set in; one two groups deep shows its first line and `+N more`. `Not` turns
  a line round, `Remove` takes it away, and a group left with one line is that line.
- **Steps** stand in the order they run, each with `Move up`, `Copy` and `Remove` while open; `Add step` asks which
  first. A `narrate` step's words are written under it, in `text.json` when it names a key. A `wait` reads *later, after
  …* under a dashed rule: the steps below it run then.
- **Other unions** (a check, an item's location) keep the plain form's *Picks*; a picked
  branch's fixed field is not drawn again under them (loka-hcnlh.57).
- **List items** (loka-hcnlh.158, audit F4.8). Another list's item is headed by its tag (`type`, `kind`), else its
  name or title, else the definition it names (an offer reads its item's key); only an item with none of these reads
  its place (`0`). A list's add button is `Add <one>`, the list's field made singular by its ending (`Add offer`), so
  a verb field reads as its stem (`modifies` → `Add modify`); a list under an author's key (a map entry, a schedule
  hour) reads `Add item`.
- **Check and failure.** On a scripted action a check and its failure outcome come and go
  together: the write that adds `check` also writes the failure outcome (its words `~`), the one
  that removes `check` removes it; one `/change`, one Undo. An action whose `extends` parent may
  hold either is left as written. A failure outcome added or removed by hand against its check is rewritten silently
  to match, with no reason shown.
- **One definition's fields.** Once an action has `command` or `outcomes`, its `Add…` offers
  only that definition's fields; a new action, with neither, is offered both.
