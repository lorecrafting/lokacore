# Writing the game

The owner's loop for writing a cartridge by hand. Rules: [owner decision](../decisions/owner-decision-handwritten-prose-2026-10-31.md);
tool behaviour: [author preview](../system/cartridge.md#author-preview).
Asking an AI to build the rooms, people and quests for you: [Prompting a world](prompting-a-world.md).

## The short way: a first meeting, then a hub

The committed [`stranger_talk.scene`](../../cartridges/identity_sampler/scenes/stranger_talk.scene)
is a stranger who tells you their name. In your own cartridge (not `identity_sampler`, which keeps `stranger_talk`), write two files in `scenes/` instead:
the first meeting, which sets the fact `knows_name` (declared in `facts.json`), and the scene Talk
opens from then on, where the player comes back to the same choices.

```
stranger_first.scene            stranger_later.scene
npc: stranger                   npc: stranger
when: not knows_name            when: knows_name

* The stranger waits.           * The stranger waits.
- Ask their name                - Ask their name
  sets: knows_name                * "Tamsin," they say.
  * "Tamsin," they say.
```

1. Start the tools ([below](#start-the-tools)), save both files and talk to the stranger: the first
   Talk opens `stranger_first`, the next opens `stranger_later`.
2. Save a checkpoint in the notebook's Tools tab after each talk, then run `bin/loka check cartridges/<name>`:
   it prints `<checkpoint>: ok`, or the first step the game refused.
3. If Talk opens something you did not expect, type `stranger_first` or `stranger_later` into the
   Tools tab's Why reader: it names the rules that fired and the one that did not.

Replace the words with your own; everything else here is what each line may say.

## Start the tools

One command, from the repository root:

```sh
bin/author.sh cartridges/<name>
```

It starts the cartridge watcher (`bin/loka dev … --watch`) and the Book preview (`mobile/app`,
`npm run author`). Open http://localhost:19006/?dev=1: the Book fills the page, and its Build
switch turns on the editor ([Build](#build), below).
The globe at the left of the Book's toolbar switches worlds or makes a new one (blank, or a copy); `bin/author.sh` with no folder reopens the last world named that way, and on a first run (nothing remembered yet) it says so instead of failing silently. Ports: `LOKA_AUTHOR_PORT` (watcher, 19008), `LOKA_PREVIEW_PORT` (Book, 19006); if one is already taken, `bin/author.sh` names the process holding it. It wears the Book's light palette and type.

A dev save made before the Book kept its save across edits may still show "The save could not be opened": clear the preview's site data once (the browser's storage for http://localhost:19006) and it does not come back.

### On a phone (`--lan`)

`bin/author.sh cartridges/<name> --lan` also lets a phone on the same home network open the Book, over
https: the phone's browser opens the save only on a secure page. The first `--lan` run makes a small
certificate authority (CA) in `~/.loka/lan-ca` on this Mac, outside the repo; its key never leaves that
folder. It can vouch only for home-network addresses (10.x, 172.16-31.x, 192.168.x) and `.local` names,
so it cannot impersonate a real website. Each later run reuses it, so the phone installs it once.

The terminal prints the CA's SHA-256 fingerprint and, for each LAN address of this Mac, two links: `CA:
http://<address>:19005/loka-ca.pem?ca=<token>` and `Pair: https://<address>:19006/?dev=1&pair=<token>`.

Once per phone, install the CA. It travels over plain http, so compare the SHA-256 fingerprint the phone
shows with the one the terminal printed; if they differ, another device on the network answered instead:
do not install it (Android shows the fingerprint only after install, so remove it there).
- **iPhone or iPad:** open the CA link in Safari and allow the download. Open Settings, tap "Profile
  Downloaded", and check the fingerprint under More Details before you tap Install. Then go to Settings >
  General > About > Certificate Trust Settings and turn on full trust for "Loka LAN CA".
- **Android 11 or later:** open the CA link in Chrome to download it. Then go to Settings > Security >
  Encryption & credentials > Install a certificate > CA certificate, and choose the downloaded file
  (`loka-ca.pem`). Android shows no fingerprint before it installs, so check it straight after under
  Encryption & credentials > Trusted credentials > User, and remove the CA there if it differs. The menu
  names differ by maker (some put it under Security & privacy > More security settings); search Settings
  for "CA certificate".

Then open the Pair link on the phone: it is paired (a cookie; the token leaves the address bar). Any other
device gets 403 on every page and author request. The token is new each start, and after 8 hours with no
request from the phone the LAN side closes every open connection and refuses every new request until you
start again. If this Mac's address changes, restart `--lan`. Remove the CA from the phone (the same
Settings screens) when you stop using it. Use `--lan` only on a network you trust. The watcher and Metro
stay on this Mac alone.

## Build

Build, switched on in the Book, is the editor; its rules are [author mode](../system/build/README.md).
Its strip holds Hold, the last edit's timing, Undo and Checks. The notebook beside the page has the
cartridge's contents, the map, the story list and flow, and the Tools tab (checkpoints, game time,
the State, Why and Step readers, Numbers). Click a line's pencil, or double-click a line outside Build,
to edit it in place; a room, NPC, item or quest opens its sheet.

`]` and `[` walk the page's unwritten lines; `}` and `{` every editable line. **Cmd-K** is the palette
of everything you can do from where you are. **Cmd-E** opens the selection's source line, and
Alt-click any Book line, in `$LOKA_EDITOR` (default `code --goto`). **Cmd-Z** presses the strip's Undo.

Saves compile on their own: the page replays what you had done. A refused write says why and changes
nothing; **Undo** reverts it once.

## Write a scene

Edit `text.json` for any line the Book shows: the page updates as you save, no reload (a scene's words are in its `.scene` file instead, which reloads like JSON). Add a room,
NPC, item or quest as JSON ([Builders' Guide](../BUILDERS-GUIDE.md)); the page reloads and replays
what you had done. Write a conversation as `scenes/<key>.scene`; a committed one that compiles and is
walked is [`identity_sampler/scenes/stranger_talk.scene`](../../cartridges/identity_sampler/scenes/stranger_talk.scene):

```
npc: maud
when: met_maud

maud: line one
- choice one
  maud: line two
  gives: bowl
```

`when:` names a true/false fact; a choice is keyed by its words (`choice_one`). `gives:` hands
the player that item from the scene's NPC: the NPC must hold it (`"location": {"in": "npc", "npc":
"maud"}`, or moved there in play; otherwise the choice stays hidden and the compile warns) and
`cartridge.json` must name `containment` under `requires.capabilities`. What the scene cannot say (a keyword, a riddle) goes in
`dialogues/<key>.json` beside it. An error names the scene file and line.

Everything a scene names must exist: a fact in `facts.json`, an NPC, item or quest as its own JSON
file.

More lines a scene can hold:

```
npc: maud
with: bram

* line of narration
maud: line one
bram: line two
- choice one
  sets: door_open
  sets: mood calm
  * line of reply
- choice two
  quest: accept bridge_job
  bram: line of reply
```

- `with: bram` lets bram speak too. Bram must be in the room when the player chooses, or the choice
  is refused. The lines read as one passage; only the words say who speaks.
- `* words` is a line nobody says, joined like speech, above the choices or under one.
- `sets: door_open` sets a true/false fact to true; `sets: mood calm` sets the fact to that value
  (`true`, `false`, a whole number or a key).
- `quest: accept bridge_job` starts that quest when the player takes the choice.
- `quest: resolve bridge_job` ends the quest, with the choice as its outcome. Every choice in the
  scene must carry the same line, or the compile refuses it.

A choice can also say when it shows and where it goes next:

```
npc: maud
maud: ~
- choice one
  needs: met_maud
  once
  maud: ~
  - nested one
    needs: not door_open
    maud: ~
  - nested two
    maud: ~
- choice two
  then: branch_next
  maud: ~
- choice three
  then: end
  maud: ~
```

- `needs: met_maud` shows the choice only while that true/false fact is true; `needs: not met_maud`
  only while it is false. Anything richer (either of two facts, a number, an item) goes in a
  `policy` in `dialogues/<key>.json`.
- `once` hides the choice after the player takes it. It makes a fact of its own,
  `<key>_<choice>_done`; do not declare it.
- `once: sitting` hides the choice until the next time the player talks to this person. It works
  only on a choice that comes back to these choices: no `then`, not the only choice, not in a scene
  another scene leads to or one with nested choices above it, or the compile says why. When every
  choice is `once` or `once: sitting`, the last answer closes the talk and the build warns
  `SITTING_SPENT`.
- `asked` dims the choice after the player takes it; it stays usable. It makes a fact of its own,
  `<key>_<choice>_asked`; do not declare it.
- `then: branch_next` plays the dialogue `branch_next` next; `then: end` closes the talk. A choice
  with no `then` comes back to these choices, or closes the talk if it is the only choice. A nested
  choice with no `then` goes back to the choices above it, unless a choice here set the fact the
  `when:` reads: then going back closes the talk, and the build warns `RETURN_CLOSED`. A scene another scene's `then` leads to
  closes after a choice with no `then`, unless it has nested choices; write `then: <its own name>` to come back.
- Choices show in the order you write them. A choice's id comes from its words: moving a line or
  adding another leaves it alone, and rewording changes it. A reaction, a quest outcome and a `then`
  name it by that id.
- A `- ` indented under a choice's reply opens nested choices: its own dialogue, keyed
  `<key>_<choice>` (here `branching_choice_one`). The reply is what the player reads above them, so
  it must be written first, and the nested choices are shown next. Going back to a shallower `- `
  at the same indent as an earlier choice closes what is deeper. A choice has either nested
  choices or a `then`, not both. Indent with spaces; a tab is refused.
- A person can have several scenes: Talk opens the first by key whose `when:` holds, so give each
  but the last a `when:` (the recipe above). If it opens the wrong one, see
  [When Talk opens the wrong scene](#when-talk-opens-the-wrong-scene).
- A `needs:` under a `when:` or a choice that asks the opposite, on a fact the file never sets, gets
  a warning and still compiles: the compiler cannot see another file or a reaction changing that fact.

A JSON of the same key may add what a scene cannot say, but it may not write a field the scene
already writes (the prompt, the speaker, a choice's words): the compile names the field and asks you
to keep it in one place. A scene with nested choices cannot resolve a quest or take a keyword or
riddle from its JSON, since those dialogues do not lead on; give that its own scene.

### Write a cutscene

`scenes/<key>.cut` is a scene the player reads through, with no choices. Each paragraph is one page,
and one `---` closes the file:

```
line one
line two of the same page

next page

---
```

A `.cut` file cannot say what starts it, and a cutscene with no trigger never plays. Put that in
`scenes/<key>.json` beside it, or the compile refuses the file:

```json
{ "on": { "story_point": "bridge_done", "outcome": "carry" }, "control": "modal" }
```

`bridge_done` is a story point, and it has no file of its own: a choice names it. Any choice with no
`then` may, with or without a quest; reaching the point ends the talk, so the cutscene never plays
over open choices. Without a quest, write `once` under it and give the point one outcome, or the build refuses it. Take a scene
whose every choice ends the quest:

```
npc: maud
when: door_open

maud: line one
- carry
  quest: resolve bridge_job
  maud: line of reply
- leave
  quest: resolve bridge_job
  maud: line of reply
```

and add `dialogues/<key>.json` beside it, with the point and the outcome this choice reaches:

```json
{ "choices": { "carry": { "story_point": "bridge_done/carry" } } }
```

To start it from an ordinary choice, leave the `quest:` lines out and write `once` under the
choice: with no quest to end it, the build refuses a choice that could reach the point twice, and a second outcome of that point unless every outcome's choice is gated on one fact whose last write in its steps closes the gate (a policy `equals false`, or `not` around `equals true`, and a step setting true) and no step of the dialogue sets that fact back.

Leave a line as `~` to come back to it; Build's Checks sheet lists every `~` by file. A `~`
holds the place of words only: in a `sets:` or `quest:` line it is listed too, but the compile
refuses it until you write the key.

## When Talk opens the wrong scene

The rules behind the pointer in [Write a scene](#write-a-scene), for when the first Talk, a later one or a loop opens a scene you did not mean.

- A person can have many scenes with nested choices, and Talk only ever opens one at its top, never
  in the middle. It tries that person's scenes in key order and opens the first whose `when:` holds
  and that shows a choice; when one fails, it first passes on to what it leads to through a choice
  the player could take for nothing, and is refused only if nothing further down opens. A Talk with
  its own `name` is refused. So give each scene but the last a `when:`, since one with no `when:`
  shuts out those after it (`ENTRY_GUESSED`). `when: not <fact>` asks that a fact is false, so a first
  meeting and later ones need no order in their names: `maud_first` with `when: not met_maud`, whose
  choice sets `met_maud`, and `maud_later` with `when: met_maud`. Two scenes open at once go to the
  first by key, so make their `when:` exclude each other. Only `"entry": true` in the JSON beside a
  scene makes it the one that opens, shutting out the others.

What you can rely on when dialogues link with `then` (JSON dialogues today):

- Put `"entry": true` on the dialogue Talk should open, and it opens there, whatever else leads to
  it. A person takes one; their other dialogues stop opening, except keyword ones. Without a marker Talk infers, as below, and the
  compiler warns (`ENTRY_GUESSED`) and names its choice whenever that is a guess; when which one opens turns on a `when:`, it names each it can open, up to the first that always does, and on to what those lead to when none always does.
  A scene takes the marker in `dialogues/<key>.json` beside it. Several scenes for one person need
  no marker when each but the last by key has a `when:`.
- A person's default Talk, when a dialogue's condition fails, passes on to what that dialogue leads
  to, in choice key order, what nested choices lead to after that, but only through a choice the player could take for nothing: its condition
  holds, with no check, cost or other gate. So a first meeting is an `intro` with a `when:` that links
  to a `hub`: the first Talk opens the intro, and once the condition fails Talk opens the hub unless
  another dialogue opens first. A locked or paid way on is skipped, and Talk is refused only when
  nothing further down opens. A way on through a nested choice counts; a way on through a choice with
  `once`, or one that sets what its own `needs:` forbids, is shut once taken, and the compile warns
  `FALL_THROUGH_SPENT` when Talk has no other way. A Talk with its own `name` opens its dialogue or is refused.
- Talk opens at a dialogue nothing leads to. If a person has several, the first by key whose
  condition holds and that has a choice to show.
- A loop nothing outside leads to, such as a hub and its detail that returns to it, opens at the
  member that leads to the most other dialogues; first by key on a tie, so a hub and one detail
  open at the first key. Give the hub the most links and it is where the talk starts.
- A `then` whose target cannot play (its condition fails, it has no choice to show, its speaker is
  hostile, dead or gone) ends the talk
  quietly, with no added line.
- A plain answer, with no `then` and no check, ends the talk if a `then` anywhere leads to this dialogue. Add
  `then` naming it to come back.
- A dialogue nothing links to, with more than one choice, reopens after a plain answer; an answer with a check or a patrol ends the talk. If its own
  condition stopped holding, it still reopens: its choices show unavailable and the player can leave. Leave is always there.

## Jump to a beat

Play to the moment you want to work on, then in the notebook's Tools tab type a checkpoint name and
Save checkpoint. Later, pick it from the list: the game starts over and replays to that point. Checkpoints
are files in `cartridges/<name>/checkpoints/`, committed with the cartridge. The same tab's Game
time moves the clock on by minutes (the world credits none before the ancestry choice), and its
Cheats go to a room or set a fact by key; a checkpoint records and replays both.

## Cut a talk short

A reaction's `end_talk` step closes the open talk of the player who acted, as if they had left. The rule's `on` must be that player's own act (`choice_resolved`, `choice_opened`, `check_passed`, `check_failed`, `action_completed` or `story_point_reached`); the build refuses anything else. Nothing else
changes, and with no talk open it does nothing. Put the words in a `narrate` step before it:
`reactions/<key>.json`:

```json
{
  "on": { "event": "choice_resolved", "choice": "carry" },
  "steps": [
    { "op": "narrate", "text": "narration.maud_talk.cut_short" },
    { "op": "end_talk" }
  ]
}
```

## Test your checkpoints

`bin/loka check cartridges/<name>` compiles the cartridge and replays every checkpoint from a fresh
start, with no Book. It prints `<checkpoint>: ok`, or the first step the game refused and why, and
exits 1 if any failed. Run it after an edit, and save a checkpoint at each beat you want to keep
working: CI runs it for every cartridge with a `checkpoints/` folder. The preview and the check play
one fixed seed on a frozen clock, so a recording replays alike in both, and time moves only through
the dev clock. A fixed seed means a checkpoint proves one path, not the odds: a chance roll comes
out the same every run, and a change to the chance can flip it.

When you jump to a checkpoint and an edit has made one of its steps impossible, Build's strip names the
refused step and offers to drop it. It starts over and replays the path without that step. Save under the same name to
keep the shorter path.

## Keep the paths you play

A path file is a script of typed commands, kept in `cartridges/<name>/paths/<path>.txt` so that a later change
cannot quietly break a quest. `bin/loka check` plays each one after the checkpoints, and CI does the same.

```
# Must never: the rope given away too early
up
give rope to ysa
journal
expect quest.bell_rope.name (active)
```

- One command a line, as in `bin/loka play`. `#` starts a comment.
- `expect <text>` fails the path if the command before it did not print that text. A path with no `expect` proves only
  that the game did not fault, and the check says so.
- A path prints each line's key, not its words, so writing or changing the words never breaks it. An action refused by its
  `policy` prints the key of its `reason`.
- The path stops, and the check exits 1, at a missing `expect`, a command the player cannot read, or a fault. An ordinary
  refusal goes on: add an `expect` if it matters.
- After the paths, `no path takes <kind>/<key>` lists each choice, action, quest and reaction that none of them reached.
  It is a list to read, not a failure.

To read one path's output: `bin/loka play <compiled file> --path <path file>`. Its seed is fixed, so a chance roll comes out
the same every run.

## Before each release

Run `bin/loka release cartridges/<name>`. It opens the saves it kept of your older releases in this one and plays on for about a
minute. When it passes, commit the cartridge's `releases/` folder (a private cartridge's stays with its private source) and
build the app. When it fails it names what is wrong and nothing is written: put back the name you
removed or renamed, or mend what the save ran into, and run it again. After a release, add and change, and never remove or rename: close a
room off instead ([what it checks](../system/save.md#the-release-check)).

## Read the area index

`bin/loka index cartridges/<name>` writes `areas/INDEX.md` and one `areas/<area>/INDEX.md` for a
cartridge that has areas. The first says what each area holds, which room exits and transports cross
between areas, the entry and which root definitions two or more areas name; an area's own page says
what it holds and what crosses its border. Read it before opening files, and let `bin/regen.sh`
rewrite it: an edited index is stale (CI's `REGEN_DIRTY`). A cartridge with no `areas/` folder gets
none. What belongs in each area is the [Builders' Guide](../BUILDERS-GUIDE.md#cartridge-layout).

## Read an error

A broken edit keeps the last good page; Build's Checks sheet says what broke, as
``error: rooms/cellar.json:12 Nothing defines the room `well`. Create it or fix the spelling.``
Every line is `severity: file:line what is wrong, what to do`; half-written JSON also gets a column
(`rooms/cellar.json:4:1`). If a replay stops, Build's strip names the
step (`step 4 refused: talk Maud`) and the Book stays where the replay got to. Alt-click (Option-click) any
Book line to open its source in your editor (`LOKA_EDITOR`, default `code --goto`). The Tools
tab's Why reader takes an action or dialogue key and explains the last recorded step: which rules fired and
why the action was missing or refused.

## Catch typos as you type

`schemas/source/` has a JSON Schema for each source file kind, so an editor flags a misspelled field
or a malformed shortcut. In VS Code, map them in the workspace `settings.json`:

```json
"json.schemas": [
  { "fileMatch": ["cartridges/*/rooms/*.json"], "url": "./schemas/source/rooms.schema.json" },
  { "fileMatch": ["cartridges/*/text.json"], "url": "./schemas/source/text.schema.json" }
]
```

Add one entry per directory or root file you edit; the schema file is named after it. Do not put
`$schema` in a source file: the compiler refuses it as `UNKNOWN_FIELD`. The compiler is still
the judge; the schemas do not check references.

## Every kind of content

Every kind's fields are in [source kinds](../reference/source-kinds.gen.md); step ops, policy leaves, events and choice fields are in [vocabulary](../reference/vocabulary.gen.md).

`mise exec -- bin/loka new <kind> <name> [--from <room> <direction>] [--area <area>] [--extends <key>] ... [cartridge dir]` (from any directory; the cartridge dir defaults to the current one, or the cartridge a `cartridge <dir>` pair just made) writes a
compiling file for each pair on one Mix boot (name several pairs in one call; if any is refused, nothing is written), with every line a `~` placeholder, merged into the files it touches
(it never replaces a value already there: it refuses, names the value and writes nothing; a shared `text.json` line you filled, such as `transport.unaffordable`, just stays),
plus the capabilities it needs in `cartridge.json`; it prints what it changed, then what to fill (the list `bin/loka todo` prints) and the
next command. `rooms <name> --from <room> <direction>` writes the exit both ways and, when `layout.json` exists, places the new room's row that way from its source; the new room goes into the source room's area folder. `--area <area>` writes every new file of the pair (a population's or transport's companions too) into `areas/<area>/` (with `--from`, it wins: a border room), and a room it refers to is that area's first room. `--extends <key>` makes the pair's own file a child of the abstract definition `<key>` of its kind: it holds `"extends"`, its own keywords and placement (the room, a `--from` exit) and only the other fields the parent and its parents lack, and refuses an unknown key, a parent without `"abstract": true`, one with `params`, one of another kind, one in another area, a file already there without that `"extends"`, and a population or transport (their keys are derived per kind: write that child by hand). `areas <name>` starts an area folder with its first room, `areas/<name>/rooms/<name>.json`. `cartridge <dir>` stands alone: run it first, then the other pairs with the dir last. A rerun leaves the file it names as you left it, and refuses when that file's steps differ. A kind that refers
to another takes the first one you have (for a room, the entry) and refuses with the command to run first. The shapes
come from the samplers; the rules from the [Builders' Guide](../BUILDERS-GUIDE.md#authoring-paths-and-examples).

Live preview is the same for every kind: a `text.json` edit reaches the page as you save; any
other file (a shop, a structure, a population) recompiles, reloads the page and replays your
recorded steps. An error reads as `error: <file>:<line> <what>` in Build's Checks sheet, and the same
when you run `mix loka.compile` by hand.

| Kind | Smallest sampler | Needs first |
|---|---|---|
| `actions` | [`gift_sampler`](../../cartridges/gift_sampler/) | a room; writes its own `<name>_done` fact |
| `areas` | [`speech_sampler`](../../cartridges/speech_sampler/) (a bundle, written by hand) | nothing; `bin/loka new areas <name>` starts the folder `areas/<name>/` with its first room |
| `attributes` | [`barrier_sampler`](../../cartridges/barrier_sampler/) | nothing |
| `barriers` | [`position_sampler`](../../cartridges/position_sampler/) | nothing |
| `behaviours` | [`fishing_sampler`](../../cartridges/fishing_sampler/) | nothing |
| `bleeds` | [`bleed_sampler`](../../cartridges/bleed_sampler/) | a resource |
| `cartridge` | [`cellar_sampler`](../../cartridges/cellar_sampler/) | nothing: `bin/loka new cartridge cartridges/<id>` makes the manifest (with `knowledge`, which `layout.json` needs) and a `start` room placed at 0,0,0; `--from cartridges/<other>` copies that world under the new id |
| `cutscene` | [`scene_sampler`](../../cartridges/scene_sampler/) | a room: `--from <room>` (Build sends the room the player stands in), else the entry or the area's first room. `scenes/<name>.json` with `on: {entered: <room>}`, so it plays the first time the player walks into that room (play beginning there is not entering it), and `control`; when another scene already starts on that room, its own quest `<name>_quest` instead (one scene per trigger), for the author to switch; `scenes/<name>.cut` with one `~` paragraph |
| `death`, `fights` | [`boss_sampler`](../../cartridges/boss_sampler/) | nothing: the game's death or fight settings, not a thing. Writes the corpses, pools and unwritten lines the engine requires with them, and keeps what the world has |
| `dialogues` | [`ask_sampler`](../../cartridges/ask_sampler/) | an NPC |
| `emotes` | [`emote_sampler`](../../cartridges/emote_sampler/) | nothing |
| `facts` | [`shoo_sampler`](../../cartridges/shoo_sampler/) | nothing |
| `items` | [`quest_sampler`](../../cartridges/quest_sampler/) | a room |
| `layout` | [`identity_sampler`](../../cartridges/identity_sampler/) | rooms; every later `bin/loka new` adds the rows of rooms it lacks |
| `liquids` | [`buffs_sampler`](../../cartridges/buffs_sampler/) | nothing |
| `npcs` | [`access_sampler`](../../cartridges/access_sampler/) | a room |
| `populations` | [`boss_sampler`](../../cartridges/boss_sampler/) | a room whose east exit is free, one population per cartridge; also writes the NPC, corpses, loot item, `hp`/`mv` resources, calendar, combat and death settings the engine requires |
| `quests` | [`chapters_sampler`](../../cartridges/chapters_sampler/) | an item (the objective is to hold it) |
| `reactions` | [`scars_sampler`](../../cartridges/scars_sampler/) | an item |
| `replenish` | [`decay_sampler`](../../cartridges/decay_sampler/) | an item, a room and an NPC |
| `resources` | [`affects_sampler`](../../cartridges/affects_sampler/) | nothing |
| `rooms` | [`rooms_sampler`](../../cartridges/rooms_sampler/) | nothing |
| `scene` | [`identity_sampler`](../../cartridges/identity_sampler/scenes/stranger_talk.scene) | an NPC, file or bundled: `bin/loka new scene <npc> <key>` writes `scenes/<key>.scene`, in the NPC's area folder when it has one (one line, one `- ~` choice and its reply) and refuses over an existing one |
| `services` | [`durability_sampler`](../../cartridges/durability_sampler/) | an NPC and a resource (the currency); also writes the `use_service` action and the service text keys |
| `skills` | [`damage_sampler`](../../cartridges/damage_sampler/) | nothing |
| `spell` | [`spells_sampler`](../../cartridges/spells_sampler/) | nothing; its name is the word the player types, letters alone. An action in `actions/`, with its own facts: it works once a step sets `<word>_known`, and casting it sets `<word>_cast` until you give it another step |
| `statuses` | [`pen_sampler`](../../cartridges/pen_sampler/) | a resource |
| `structures` | [`craft_sampler`](../../cartridges/craft_sampler/) | nothing |
| `text` | [`speech_sampler`](../../cartridges/speech_sampler/) | nothing: `text.json` key `<name>` |
| `topics` | [`spells_sampler`](../../cartridges/spells_sampler/) | nothing (it writes its own fact) |
| `transports` | [`fast_travel_sampler`](../../cartridges/fast_travel_sampler/) | a room, an NPC and a resource; also writes the far room and both legs |

## Make something happen later

A reaction's `steps` can hold a wait, in whole seconds of game time:

```json
"steps": [
  { "op": "narrate", "text": "first_line" },
  { "op": "wait", "seconds": 600 },
  { "op": "narrate", "text": "second_line" }
]
```

The compiler turns the list into delayed rules (`<rule>_wait_1`, and so on), so the game keeps no
new state. What to expect:

- `when` is read again when each part runs. If it no longer holds, that part does nothing, and so
  does every later part it still blocks. This is the only way to cancel: nothing stops a wait because
  the player died, left or saved. A save keeps it, and it runs after the game reopens. Write what
  should stop it into `when`. A step can do this itself: a part that makes `when` false drops the
  parts after it, which is a good way to end a sequence early.
- A wait after a timed action counts from the end of the action, when the rule names it:
  `"on": { "event": "action_completed", "action": "<key>" }`. The compiler refuses a wait on
  `action_completed` with no `action` while the game has a timed action, and on a custom event a
  timed action sends, when the list has two or more delayed parts. Name the action instead. A single
  wait is allowed there; it runs right after the action if the action is longer.
- `action_completed` never fires when the action's check fails. To follow a failure, use
  `check_failed`, or a single wait on the failure's own event. On `check_failed` the next point
  applies.
- Other long moments are not known at compile: a rule on another event inside a timed action (a
  check, a fact change), or a chain of events from one. If such a command already takes longer than
  the wait, every part due inside it runs right after it, and their order can differ each time. Do
  not rely on the order there.
- After a wait a step cannot read the event that started the rule: move an NPC or item, send an
  event, advance a quest. Put those above the first wait. `when` cannot use `subject: "subject"`.
  A fact step on a per-subject fact needs its `npc` or `item` after a wait: without one it narrates
  but writes nothing.
- A `wait` works only in a reaction, not in an action, a dialogue choice or a scene.

## Keep a fight from starting

An NPC without an `attack` can never be attacked, so a story NPC needs nothing and may have no `hp`.
To keep the profile but protect the NPC, add `"unattackable": true` to `npcs/<name>.json`: the
player sees no Attack, and it never starts a fight. Companions (`world.combat.allies`, or in the
player's group) get the same without the flag, but a spell still hurts them unless they carry it. For a whole room, add `"sanctuary": true` to the
room: nothing engages on entry and Attack is refused, though an attackable NPC there still shows
Attack greyed out. A player's spell neither damages an `unattackable` NPC nor puts an hp-draining status on it. A
status you apply through a reaction still lands and ticks, as authored story: the flag stops the
player, not the writer.

## Cookbook

Each goal names the samplers that already do it; copy their files or start with `bin/loka new`. RPG talk patterns (reminder, quest stages, turn-in, check branches, hand-off) are on the [dialogue cookbook](dialogue-cookbook.md).

| Goal | Samplers |
|---|---|
| A shop | [`prices_sampler`](../../cartridges/prices_sampler/) (buy and sell), [`escrow_sampler`](../../cartridges/escrow_sampler/) (pay now, get later) |
| An item | [`items_sampler`](../../cartridges/items_sampler/); wear it: [`wear_sampler`](../../cartridges/wear_sampler/) |
| An NPC that talks | [`ask_sampler`](../../cartridges/ask_sampler/) (topics), [`voices_sampler`](../../cartridges/voices_sampler/) |
| A room and an area | [`rooms_sampler`](../../cartridges/rooms_sampler/), [`details_sampler`](../../cartridges/details_sampler/) (things to look at), [`speech_sampler`](../../cartridges/speech_sampler/) (`areas/` bundle) |
| A quest | [`quest_sampler`](../../cartridges/quest_sampler/), [`errand_sampler`](../../cartridges/errand_sampler/), [`chapters_sampler`](../../cartridges/chapters_sampler/) |
| A cutscene | [`scene_sampler`](../../cartridges/scene_sampler/) |
| Environment | [`sky_sampler`](../../cartridges/sky_sampler/), [`terrain_sampler`](../../cartridges/terrain_sampler/), [`time_sampler`](../../cartridges/time_sampler/), [`ambient_sampler`](../../cartridges/ambient_sampler/), [`exposure_sampler`](../../cartridges/exposure_sampler/) |
| Combat and encounters | [`encounter_sampler`](../../cartridges/encounter_sampler/), [`damage_sampler`](../../cartridges/damage_sampler/), [`boss_sampler`](../../cartridges/boss_sampler/), [`ranged_sampler`](../../cartridges/ranged_sampler/), [`raid_sampler`](../../cartridges/raid_sampler/) |
| A skill | [`skills_sampler`](../../cartridges/skills_sampler/), [`levelling_sampler`](../../cartridges/levelling_sampler/) |
| Housing | [`build_sampler`](../../cartridges/build_sampler/) (structures), [`furnish_sampler`](../../cartridges/furnish_sampler/), [`property_sampler`](../../cartridges/property_sampler/) |
| Food buffs and statuses | [`fed_sampler`](../../cartridges/fed_sampler/), [`status_sampler`](../../cartridges/status_sampler/), [`sleep_sampler`](../../cartridges/sleep_sampler/) |
| A world event | [`schedule_sampler`](../../cartridges/schedule_sampler/), [`settle_sampler`](../../cartridges/settle_sampler/), [`raid_sampler`](../../cartridges/raid_sampler/) |

## Before release

`mise exec -- mix loka.compile cartridges/<name> out.json` refuses placeholders; the preview allows them.

## See the balancing numbers

The notebook's Numbers tab, on Run, shows what the current compile plays like. `bin/loka sim <cartridge dir> [--seeds N] [--days D]` prints the pools and levels in a terminal, with only each foe's result for fights; it defaults to 8 seeds where the tab runs 4, so medians can differ a little. Neither writes to your cartridge; the tab shows numbers, you change them in the source.

- **Pools.** Each body pool over game hours under the [measured-flows worker](../system/cartridge.md#measured-flows-balance-tool-2): where it starts and ends, its lowest, the hour it first reaches each band it reached, and the hour it empties or "Never empty in the N hours played", which can be fewer than the days asked if the run ended early. The worker works; it does not eat or rest on purpose, so read this as how long a need lasts if ignored.
- **Levels.** XP for each level and how many kills of each foe pay for that step, or "No levelling in this cartridge".
- **Fights.** For each armed foe and population, from the [fight matrix](../system/cartridge.md#fight-matrix-and-encounter-rating-balance-tool-7): win, death, fled, fights with no end by the round cap, median rounds and hp left per level with no build, and the first level and build that wins half ("No level wins half" otherwise). Each fight is alone: allies removed, starting gear, no consumables or spells. "no win" means no fight was won, so there is no such number. A population run with no member born is no fight: rates leave it out and say how many, and with none born the foe reads "No fight happened". A foe the kernel refuses to fight reads "Refused".

The tab gives each report 30 seconds and says so if one runs out; `bin/loka sim` has no limit.
