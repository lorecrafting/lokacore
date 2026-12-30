---
name: build-world
description: Build or change part of a Loka cartridge (rooms, people, items, quests, conversations) from the owner's card or prompt. Use when asked to build story content by prompting; not for engine work.
---

# Build a part of the world

The owner's side is [Prompting a world](../../../docs/guides/prompting-a-world.md): the card, and what it means. You build the
structure; the owner writes every word the player reads.

## Rules

- Every player-facing line is `~`. Never suggest wording inside a file.
- Existing mechanics only. If the card needs a new one, stop and offer the closest thing that exists.
- `cartridges/prologue/`: only when the owner asks for it in this session. Never stage, commit, push or quote it.
- First say the plan and the gaps in plain words, and wait for a yes. Ask what the card leaves open: may the quest's
  item be dropped or given away, what if the player leaves a talk unanswered, where does "changes later" show.
- Search the reference pages, never read them whole: `docs/reference/source-kinds.gen.md` (fields),
  `docs/reference/vocabulary.gen.md` (conditions and steps), `docs/guides/dialogue-cookbook.md` (talk patterns),
  the "Smallest sampler" table in `docs/guides/writing-the-game.md` (an example of each kind).

## Order

Prefix each command with `mise exec --`. `<dir>` is `cartridges/<name>`; `$T` is your scratch folder.

1. **Beats:** write the card's beats, plants and pays to `<dir>/outline.json`
   (`{"parts":[{"title","beats":[{"n","title","nodes","seeds","pays"}]}]}`, a node is `rooms/<key>`).
2. **Scaffold:** `bin/loka new cartridge <dir>` for a new world, then `bin/loka new <kind> <name> ... <dir>`, several pairs in one
   call. It writes both exits, the layout and the capabilities. Edit its files; don't write them from nothing. The
   first room's key is always `start`.
3. **Compile after each step:** `mix loka.compile <dir> $T/w.json --allow-placeholders`, then `mix loka.lint <dir>`.
4. **Compare with the card:** `bin/loka story <dir> > $T/s.json`, then `jq .outline,.report $T/s.json`. No beat `missing`,
   nothing in `unpaid`, `unseeded` or `unreachable` that you cannot explain. The map:
   `jq -r '.map[]|"\(.key) \(.at.x),\(.at.y) \([.exits[]|"\(.dir)>\(.to)"]|join(" "))"' $T/s.json`
5. **Play every path:** one command file each for the intended way, the wrong order, refusing, coming back later, and every
   "must never" line. `bin/loka play $T/w.json <file>` (the compiled file, not `<dir>`). Read the output to the end
   state: a quest that cannot finish prints no error. To tell `~` lines apart, play a scratch copy whose `~` are replaced by
   their own keys.
6. **Roam:** `bin/loka roam <dir> --runs 40 --steps 400`. The defaults are too short to finish a quest. It finds faults, not
   dead ends, so it never replaces step 5.

## Traps the compiler does not catch

- **Given away too early.** A person who can receive the quest's item (`capacity`) also takes it by plain Give, before the
  quest starts, and it is gone. Put `"give_allowed": false` on the item, then play giving it early.
- **The hand-in breaks itself.** `bin/loka new quests` writes the objective "hold the item". With `hand_over` the item is gone
  before a reaction's `quest.resolve` looks for it, and it faults. Use a dialogue of its own for the hand-in with
  `"quest": "<quest>"` on the dialogue. That resolves on every choice in it, so give it the hand-in choice only.
- **The item locks the talk.** An item in a dialogue's `roles` makes every choice in that dialogue need it. Name it only in
  the hand-in dialogue.
- **Scene choices change their ids** when the owner writes the words. Wire quests and reactions to a choice in a JSON
  dialogue, never to one in a `.scene`.

## Hand back

- The map, the beats with their state, and each path played with how it ended. Say what you did not play.
- The lines to write, from `bin/loka lines <dir> --csv`, with two more columns: what the line is for, and what it must link
  (`must link: bell`, for a thing the player reaches through a link in the words).
- `bin/author.sh <dir>` opens it in Build. Only one of you changes a file at a time.
- Where you got stuck, one line each: that is how this page gets better. A trap that lint learns to catch leaves this page.
