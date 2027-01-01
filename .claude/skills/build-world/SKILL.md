---
name: build-world
description: Build or change part of a Loka cartridge (rooms, people, items, quests, conversations) from the owner's card or prompt. Use when asked to build story content by prompting; not for engine work.
---

# Build a part of the world

The owner's side is [Prompting a world](../../../docs/guides/prompting-a-world.md): the card, and what it means. You build the
structure; the owner writes every word the player reads.

## Rules

- Every player-facing line is `~`. Never suggest wording inside a file. The exception is the public example world,
  `cartridges/toolbox_showcase`: there you write the words, plain and short.
- Existing mechanics only. If the card needs a new one, stop and offer the closest thing that exists.
- `cartridges/prologue/`: only when the owner asks for it in this session. Never stage, commit, push or quote it.
- First say the plan and the gaps in plain words, and wait for a yes. Ask what the card leaves open: may the quest's
  item be dropped or given away, what if the player leaves a talk unanswered, where does "changes later" show.
- An area may not name another area's skills, statuses, items or rules, only its rooms. What two areas share moves to the
  root folders first, and its words must then be true in both.
- Search the reference pages, never read them whole: `docs/reference/source-kinds.gen.md` (fields),
  `docs/reference/vocabulary.gen.md` (conditions and steps), `docs/guides/dialogue-cookbook.md` (talk patterns),
  the "Smallest sampler" table in `docs/guides/writing-the-game.md` (an example of each kind).

## Order

Prefix each command with `mise exec --`. `<dir>` is `cartridges/<name>`; `$T` is your scratch folder.

1. **Beats:** write the card's beats, plants and pays to `<dir>/outline.json`
   (`{"parts":[{"title","beats":[{"n","title","nodes","seeds","pays"}]}]}`, a node is `rooms/<key>`).
2. **Scaffold:** `bin/loka new cartridge <dir>` for a new world, then `bin/loka new <kind> <name> ... <dir>`, several pairs in one
   call. It writes both exits, the layout and the capabilities. Edit its files; don't write them from nothing. The
   first room's key is always `start`, and `--from <room> <direction>` is for rooms only: people, items and an action's
   target land in `start`, so move each one. An action also adds a detail and a `<name>_done` fact: keep or remove them.
3. **Compile after each step:** `mix loka.compile <dir> $T/w.json --allow-placeholders`, then `mix loka.lint <dir>`.
4. **Compare with the card:** `bin/loka story <dir> > $T/s.json`, then `jq .outline,.report $T/s.json`. No beat `missing`,
   nothing in `unpaid`, `unseeded` or `unreachable` that you cannot explain (`~` means built, words missing). The map:
   `jq -r '.map[]|"\(.key) \(.at.x),\(.at.y),\(.at.z) \([.exits[]|"\(.dir)>\(.to)"]|join(" "))"' $T/s.json`
5. **Play every path:** one file each in `<dir>/paths/<name>.txt` for the intended way, the wrong order, refusing, coming
   back later, and every "must never" line. One command a line: a direction, `look`, `take X`, `drop X`, `give X to Y`,
   `talk Y`, `choose <choice id>`, `bye`, `inventory`, `journal`, or an action's alias and its target. `bin/loka play $T/w.json
   --path <file>` (the compiled file, not `<dir>`) prints each line's key, so `~` lines can be told apart. Read it to the end
   state: a quest that cannot finish prints no error, so end each file with `journal` and `expect <what it must print>`,
   such as `expect quest.bell_rope.name (resolved)`. Then `bin/loka check <dir>`: every path `ok`, and no `no path takes ...`
   you cannot explain. Keep the files: they are the tests for the next change
   ([form](../../../docs/guides/writing-the-game.md#keep-the-paths-you-play)).
   To see the links the words must hold, which `~` hides, compile a scratch copy:
   `cp -R <dir> $T/keyed && cd $T/keyed && find . -name '*.json' -exec perl -pi -e 's/"~"/"<$ARGV:$.>"/g; close ARGV if eof' {} +`.
6. **Roam:** `bin/loka roam <dir> --runs 40 --steps 400`. The defaults are too short to finish a quest. It finds faults,
   buttons that are refused and a page with nothing to press, not a quest that can no longer end, so it never replaces step 5.

## Traps the compiler does not catch

- **Bring something and hand it over:** copy [that pattern](../../../docs/guides/dialogue-cookbook.md#bring-something-and-hand-it-over)
  whole. Written any other way it has made quests no one can finish. `mix loka.lint` names the four known mistakes, so a finding
  that says "can never finish", "still looks for", "cannot accept the job" or "could never be picked" is a broken quest, never
  noise.
- **A person with a `capacity` can be filled up.** The player gives them anything, and the hand-in is closed for good. Lint
  counts only the things lying in rooms and free to take, not what other hand-ins bring, and is silent where a shop, a theft, a
  talk or a rule could empty them, so give nobody who is handed something a `capacity`.
- **An expedition, a patrol or an exchange ends its own quest.** The compiler refuses a rule that completes one
  (`quest.resolve`): wait for `quest_resolved` instead. An expedition may end early with `quest.fail`.
- **An empty talk stays open** after the player accepts or refuses, when both choices then disappear. Put `"then": "end"` on
  each.
- **A refusal with no reason.** An action refused by its `policy` needs a `reason`. Without one the player
  reads only "You can't do that now."
- **Scene choices change their ids** when the owner writes the words. Wire quests and reactions to a choice in a JSON
  dialogue, never to one in a `.scene`.

- **A state on a person.** A cure reaches only the event's own holder, and sends no event: to end a state on somebody else,
  put a second state on them and let a rule on that one cure the first. A sleeper must be blind, never deaf: a deaf one
  hears no noise and cannot be woken.
- **A locked exit carries no words.** The player reads "It's not yours.", so the room or the person there must say why.
- **A key a person holds is out of reach** to the compiler unless they hand it over in a talk; that it can be stolen does not
  count. And a talk whose `roles` name a thing its person holds cannot open once the thing is stolen. Leave it in the room.
- **Practice** counts only on a `check` with a `skill`, won or lost, a checked talk, and theft. Gathering, walking and plain
  actions teach nothing. Each `check` needs its own `key`; for one rule over many actions, let each emit the same event.
- **An untrained player fails the first check at rating 1 and passes the second.** It is not luck: say so in the lines.
- **An action is always listed**, refused or not, so its label must not name what has not been found yet.
- **A card nobody can open.** A detail's page opens only when it has an action, a `readable`, a bed or the like. Text that
  changes goes in the description's `variants`; a `readable`'s own text is fixed.
- **Two rules that write one thing at once** (a fact, a door) stop the game: let one write, and gate the other on it.
- **Never begin or end a state on `clock_hour` alone.** It fires once for a whole absence, at its last hour, so the hours
  between are missed. Hang it on a stop in somebody's `daily_schedule` (`entity_entered_room`) or on `after`.
- **Somebody who moves by the hour** needs a `room_line_variants` entry for every room but their first, or the page says only
  that they are here. `clock_hour` fires once however long the player was away: start from `entity_entered_room` instead.
- **A typed word is a plain word** (`aliases`): one with `_` in it reaches the author's page in Build as a file key.
- **Eaten and drunk things are gone for good.** Replenish cannot bring them back.
- **A JSON dialogue lists its choices by key**, in alphabetical order, so name the leaving one to sort last (`walk_on`).
- **A talk whose `roles` name a thing** opens only for a player who holds it, all of it. A hand-over inside a longer talk
  needs a dialogue of its own: a `has_item` policy, a key that sorts before the long one, and a `walk_on` whose `then` is it.
- **Some steps belong to rules, not actions:** stamping or adjusting a fact, and any state. Let the action emit an event and a
  rule on `action_completed` do them. One lesson to a choice.
- **A rule with `after` reads its `when` at the event**, not when it fires. To end a state in time, give it that `duration`.
- **A blind state on the player** (`asleep`) reads "too dark to see", and people seem to leave. To hold a player still, use a
  state that only `allows` `wait`.
- **Spare copies of a thing** go in one container in a sealed room; loose in the room they are lint findings. One
  rule must still name the room itself (a thing without a twin, lying there), or Build says the player cannot reach it.
- **A world on the real clock** (`time_policy` `real_elapsed`) refuses `wait` in a path file, and no path file can steal or
  light a lamp. Prove those ways in a kernel test, and say so.

- **A talk's choice can only** set or adjust a fact, teach, grant a topic and narrate. For a state or a door, let a rule on
  `check_passed`, `check_failed` or `fact_changed` do it; a thing done again and again needs a counting fact (`min`, `max`).
- **A checked choice ends the talk.** One ask with an easy and a hard form needs two choices and two stamps, or a failed hard
  ask also shuts the easy one.
- **A teacher with many lessons** crowds the page with what is not open yet: `hidden: true` on a skill lists it only when its
  `prerequisite` holds.
- **A state that changes nothing** is refused: give it a small `modifies`, or make it permanent. List who reads each state
  before you finish; one that nobody reads goes.

## Hand back

- The map, the beats with their state, and each path played with how it ended. Say what you did not play.
- The lines to write, from `bin/loka lines <dir> --csv`, with two more columns: what the line is for, and what it must link
  (`must link: bell`, for a thing the player reaches through a link in the words).
- `bin/author.sh <dir>` opens it in Build. Only one of you changes a file at a time.
- Where you got stuck, one line each: that is how this page gets better. A trap that lint learns to catch leaves this page.
