# Toolbox showcase

> The showcase cartridge's player-facing text is agent-written placeholder: see [placeholder prose](showcase/placeholder-prose.md).

`cartridges/toolbox_showcase` (the hub and the body, world and social districts of [showcase plan 1](showcase/hub-and-first-districts.md) are built, the combat district of [showcase plan 2](showcase/combat-district.md) is built, the cause-and-effect slice of [showcase plan 3](showcase/cause-and-effect.md) is built, the magic district (plan 6) is built, and the Homestead, economy and law districts and the traps district of plans [4](showcase/homestead-district.md), [5](showcase/economy-law-district.md) and [7](showcase/traps-district.md) are built, each held by its `kernel/ts/test/showcase_<district>.test.ts`; compiled answer
`protocol/fixtures/toolbox_showcase_hash.json`, held by `test/loka/content_showcase_test.exs`) is the composition proof for the [mechanics toolbox](MECHANICS-TOOLBOX.md):
one playable cartridge where finished mechanics meet each other, so a pair that only works in its
own sampler shows up here ([owner decision](decisions/owner-decision-showcase-2026-10-10.md)).
Integration rows such as W22 Fire live in it. It replaced the retired first chapter as the regression fixture.

**Coverage** (2027-01-01, Beads `loka-dsq9y.1`, `node kernel/ts/play/coverage.ts <artifact>` over the 29
showcase transcripts, `walk_*` included): 148 of 237 reactions fired, 49 of 102 scripted actions completed,
28 of 245 choices taken, 3 of 4 quests done. No walk enters Withy End yet, and no walk asks anybody about
anybody else: `showcase_*.test.ts` and `paths/` hold those.
To re-pin a `walk_*` transcript after a content change, run `node kernel/ts/play/record.ts <transcript.jsonl>`: it replays the transcript's own commands and rewrites it. To record a new walk, drive `Rec` in a script (`new Rec(ctx)`, its moves, `r.save(out)`).

## Structure

- **Hub inn**: the start room, linked to every district: by its own exits while the six-way
  compass lasts, then through a district sign room one step away, named on the hub sign
  ([plan 4](showcase/homestead-district.md#the-hub-has-two-faces-left)). That sign gives names and
  directions only; what each road shows is [below](#what-each-road-shows). Hob, the first person
  met, gives the player a reason to go: the mill fire at Low Wardle.
- **One district per mechanic family**: body, world, social, combat, Homestead, economy/law,
  magic/use-on, traps. Settlement is tabled (owner, 2026-10-15). Withy End, north off `fell_top`, is the first place of the
  skill trees instead: a village and a ruin with no fight and no signpost ([its plan](design/trees-step-1-2027-01-01.md)).
  - Its reaction `press_broken_shut` stays, though it cannot fire since the press doors' own `closes_when` refuses first:
    saves of an older release hold its name.
- **Each district** is a guided loop of 3 to 6 rooms that opens with a signpost readable
  explaining what to try, plus one sandbox room where the district's mechanics can be combined
  freely.
- **Quests and scenes** get their own guided loop in the social district: a quest with a deadline
  and hints, and a scene whose dialogue choices drive reactions.
- **Area folders**: each district's rooms, and the definitions only that district names, live in
  `areas/<district>/` ([area layout](rnd/cartridge-area-layout-design-2026-11-04.md)); anything two
  districts share stays in the root folders.

## What each road shows

For whoever works on the showcase; the player's signpost does not say it.

| Way from the inn | District | Shows |
|---|---|---|
| north | Fell Road | weather, hunger and a strong drink on a body; over the top, Withy End |
| east | Tidewater Steps | tide, moon, night, a hidden stair, a cliff |
| south | Low Wardle | a village that remembers what you did and talks about it |
| west | Drill Yard | a sword lesson, a boar that marks you, a pack, a fall you come back from; the sappers' stair below is trapped, and its sign says so |
| west of the Fell Gate | The Holding | trades, a hut of your own, farming, fishing, cooking, barter, a gift remembered |
| down | Undercroft | a price that moves, ore on trust, a bank, a strongroom to buy, a purse to lift, seen or unseen |
| up | Loft | three words that cost ash and breath, a dark crypt, a golem that minds the weather |

## What people know, remember and say

- **One thing each.** Every person who talks knows one thing about another person or place. The
  sleeping man in the market yard and the fence in the alley stay silent on purpose: one is asleep,
  and the other's silence is his trade.
- **One deed each.** A greeting that follows a deed is its own dialogue, `extends` the plain one and
  sorts before it by key (`reeve_after`, `aldous_bounty`, `gil_fought`, `orla_robbed`, `wat_ash`). A
  greeting's policy never reads a fact its own choices change: the open talk would stop answering.
- **Each consequence once.** `nell_heard` holds what Nell last said about the player's standing, so
  she speaks when her price or her bread changes and not again; `warden_accused` does the same for
  the strongbox. Tam is seen telling Nell only if the player is on the green.
- **The mill fire.** Hob names it, Tam sees the mill at ten and tells Nell at the well at eleven,
  Bess points at the parish roll, Nell points from the fire to the lectern, and each lectern's
  description says which of the two thoughts is missing. The player joins them; Hob wants to hear.
- **Hale's heir.** Once Hob has sent the news on, Nell and Tam open with it, and Nell, Tam and Bess each point at the man
  on the toll gate. The thread ends one of two ways (`heir_end`): the Warden says his name (told, or given the mill
  ledger), or the Reeve is given the ledger and the mill is nobody's. Nell, Tam, Bess, Hob, the Reeve and the Warden
  each remember which. With the letter burnt, only the Reeve's end lets Hal go home.
- **A failed try says whose fault it was**, in words of its own: the skill, the thing or luck, and that another try may
  do where trying teaches (`showcase_withy_mend.test.ts`).
- **A gift is answered or refused.** What a talk takes is `give_allowed: false`, or the plain Give says what the talk
  says. The cursed chapel lamp stays with nobody and in no box: it goes back to its ring, and says so. Whoever is handed the mill ledger with no cause to want it is seen to read it (emote `reads_ledger`); a box is not.
- **Story points** mark each quest's turns: `letter_taken`, `letter_fate`, `bounty_taken`,
  `bounty_paid`, `second_word`, `second_word_told`, `mill_heir`.

## Pairwise mechanic matrix

Each row is a set of mechanics that must work together in one room or loop. A batch fills in the
district and room that shows the pair, and the pin (test or recorder) that holds it.

Status `planned (plan N)` means that showcase plan ([plan 1](showcase/hub-and-first-districts.md),
[plan 2](showcase/combat-district.md), [plan 3](showcase/cause-and-effect.md), [plan 4](showcase/homestead-district.md), [plan 5](showcase/economy-law-district.md), [plan 6](showcase/magic-district.md), [plan 7](showcase/traps-district.md)) names the rooms and steps and the build slice is still to come; `built` means the pin walks the plan's steps; `later` means no brief covers it yet.

| Mechanics | District | Rooms | Pin | Status |
|---|---|---|---|---|
| statuses x reactions | body | `fell_top` (exposure by weather), `still_room` (draught, song) | `kernel/ts/test/showcase_body.test.ts` (body 2, 3, 8, 12) | built |
| sky x exposure x equipment | body | `fell_gate` garments, `fell_top` | `showcase_body.test.ts` (body 2, 5, 6, 13) | built |
| disposition x commerce x dialogue | social | `village_green` (Nell's shop, prices and what she heard, the Reeve's `help`/`wrong`, the apple), `warden_gate` (engage) | `kernel/ts/test/showcase_social.test.ts` (social 1-4) | built |
| deadlines x schedules x away recap | social | the letter quest, Tam's day, the recap block on return | `mobile/app/book/showcase_recap.test.ts` (the block is Book-side); `showcase_social.test.ts` (social 14) for the facts | built |
| combat x loot x levelling x death | combat | `boar_run` (an unarmed death and the corpse, then the boar's tusk and purse), the Raise after the bounty | `kernel/ts/test/showcase_combat.test.ts` (combat 4-8) | built |
| hidden exits x senses x traps | world (hidden exits), combat (senses), traps | `sea_cave` night search; the boar's grunt heard from `drill_yard`; the `sapper_stair` plate found by search | `kernel/ts/test/showcase_world.test.ts` (world 5, 7); `showcase_combat.test.ts` (combat 1, 8); `showcase_traps.test.ts` (traps 2, 7) | hidden exits built; senses built; traps built |
| quests x deadlines x hints | social | `carry_letter` from the Reeve to Wat | `showcase_social.test.ts` (social 10, 13) | built |
| scenes x dialogue x reactions | social | Wat's `deliver`/`burn`, story point `letter_fate`, scenes `letter_read`/`letter_ash`, standing on scene end | `showcase_social.test.ts` (social 12) | built |
| rumour x dialogue check x codex | social | `mill`, `village_green` (Tam tells Nell; `press` grants "The fire") | `showcase_social.test.ts` (social 5, 8) | built |
| visit tiers x codex badge | social | five rooms grant "Wardle walker" | `showcase_social.test.ts` (social 9) | built |
| tide gate x hidden exit x time window x climb | world | `shore_steps` to `sea_cave` loop | `showcase_world.test.ts` (world 2 to 7, 9) | built |
| potion x derived carry | body | `still_room` (the quern lifts only under `might`) | `showcase_body.test.ts` (body 9-10) | built |
| NPC status x variants x schedule | body and world | Wat on `fell_top` at 08:00; Idony's dozing and winter variants | `showcase_body.test.ts` (body 7); `showcase_world.test.ts` (world 8) | built |
| deadline x exposure | social and body | the letter run across `fell_top` | `showcase_social.test.ts` (social 11) | built |
| pick x force x skill growth | social | `tollhouse` (strongbox, fragile and iron doors) | `showcase_social.test.ts` (social 6-7) | built |
| schedule cases x sky | social | Tam's 11:00 case (rain sends him to the church) | `showcase_social.test.ts` (social 8, rain) | built |
| target choice x pack x kill credit | combat | `goblin_pit` (two goblins on one pack plan; Attack the second to switch) | `showcase_combat.test.ts` (combat 9, tilt yard) | built |
| allies x kill credit x quest | combat | `gate_yard` (Gil's blow kills the raider; the bounty resolves) | `showcase_combat.test.ts` (combat 4) | built |
| scars x death x same-body return | combat | the boar's `gored` survives the unarmed death in `boar_run` | `showcase_combat.test.ts` (combat 6) | built |
| bleed status x cure x attacker filter | combat | `bleeding` from the boar, the poultice; only a boar's hit wounds, never a goblin's beside the tilt boar (Beads `loka-kgd.79`) | `showcase_combat.test.ts` (combat 6, 8, tilt yard) | built |
| offered actions x dialogue choice x facts | combat | Aldous's `steel` choice gives his answer; the yard gate's Shout a warning card warns Gil next door (once) | `showcase_combat.test.ts` (combat 2, 3) | built; typed speech replaced by cards (loka-eyk7) |
| lesson x weapon x derived damage | combat | Aldous's lesson and sword; Raise str after level 2 | `showcase_combat.test.ts` (combat 2, 5, 8) | built |
| disposition x resistances | social and combat | the Warden's mail (`physical` 100) against the sword, fists and the axe: a hit costs him nothing | `showcase_combat.test.ts` (combat 10), `showcase_unarmed.test.ts` | built |
| fuse status x status_expired x schedule cases x disposition | social | `tollhouse` (the forced strongbox carries `word_travels`), `village_green` (the Warden's 13:00 walk), `warden_gate` (engage, the ledger mend) | `showcase_consequence.test.ts` (social 15-18, 21) | built |
| rumour hops x conditional schedule x dialogue check x codex deduction | social | `shepherd_hut` (burn), `warden_gate` (Wat tells Tam), `village_green` (Tam tells Nell; `press`), `church` ("What the letter carried") | `showcase_consequence.test.ts` (social 19-20) | built |
| fire: statuses on things x tags x reactions x use-on x cues x barriers (row W22) | body (sandbox off `the_fold`) | `smithy` (torch, kindling, bench, anvil, bucket), `woodstore` behind the burnable `store_door`, barred from inside (`lift_store_bar` sets `store_unbarred`) | `kernel/ts/test/showcase_fire.test.ts` | built |
| craft x skill growth x skill prerequisites x hidden elite | Homestead | `carpenter_shop` (two carves open the carving lesson; the hidden skill shows nothing until carving is learned) | `kernel/ts/test/showcase_homestead.test.ts` (homestead 1-4) | built |
| self-build x built rooms x services x raze | Homestead | `glade`, `carpenter_shop`, the site north of `holding_lane` | `showcase_homestead.test.ts` (homestead 5, 6, 8) | built |
| furnishing x rest x variants | Homestead | the built hut (a cot, a rug) | `showcase_homestead.test.ts` (homestead 7) | built |
| gifts x pair facts x barter | Homestead | `farm_yard` (the apple, the rat, two pelts for a knife) | `showcase_homestead.test.ts` (homestead 9) | built |
| fishing x time window x sky x replenish | Homestead | `pond` | `showcase_homestead.test.ts` (homestead 10) | built |
| escrow x cooking x status modifiers | Homestead | `farm_kitchen` (the cook's stew, the hearth) | `showcase_homestead.test.ts` (homestead 11, 12) | built |
| farming x statuses x locks x replenish | Homestead | `farm_yard` (the plot) | `showcase_homestead.test.ts` (homestead 13) | built |
| stock prices x replenish x commerce | economy/law | `market_row` (the chandler's shelf) | `kernel/ts/test/showcase_economy.test.ts` (economy 3, 5, prices, yard) | built |
| escrow x timed claim x cancel | economy/law | `forge_stall` | `showcase_economy.test.ts` (economy 4, 5, 5 branch) | built |
| bank x two counters x fees | economy/law | `counting_house`, `market_row` | `showcase_economy.test.ts` (economy 2, 3) | built |
| property x locks x key barrier | economy/law | `strongroom` | `showcase_economy.test.ts` (economy 1, 2, 8, 8 branch) | built |
| theft x sneak x witness x wanted x disposition x arrest x jail | economy/law | `pawn_alley` (hide), `market_row` (the purse, the guard's arrest), `cell` (the jailer, work-off, the grate), `counting_house` (the fine) | `showcase_economy.test.ts` (economy 6, 9, 10, yard theft) | built |
| fence x stolen provenance x get lock | economy/law | `pawn_alley` | `showcase_economy.test.ts` (economy 7, 7 control, yard theft) | built |
| spells x reagents x light x dark room | magic/use-on | `loft` (ash, the lantern), `crypt` | `kernel/ts/test/showcase_magic.test.ts` (magic 2, 6) | built |
| command blocks x spells x readables | magic/use-on | `reading_room` (hushed; the grimoire) | `showcase_magic.test.ts` (magic 3) | built |
| quests x levelling x spell gates | magic/use-on | the errand, the Raise, `ward` | `showcase_magic.test.ts` (magic 4, 5) | built |
| spell damage x resistances x death credit | magic/use-on | `crypt` (the wight) | `showcase_magic.test.ts` (magic 7) | built |
| spells x fire x use-on x cues | magic/use-on | `crypt` (the bier), `crypt_stair` (the smoke, the winch) | `showcase_magic.test.ts` (magic 6-8) | built |
| status readers x reactions x NPC statuses | magic/use-on | `golem_yard` | `showcase_magic.test.ts` (magic 9) | built |
| traps x statuses x reset x senses | traps | `sapper_stair` (search, disarm), `plate_passage` | `kernel/ts/test/showcase_traps.test.ts` (traps 1-4, 7) | built |
| puzzles x barriers x readables | traps | `lever_hall`, `lever_vault`, `dial_vault` | `showcase_traps.test.ts` (traps 5, 6) | built |
| fear x pack x offered action x death | traps | `chief_den` (the bones' Shout begone card) | `showcase_traps.test.ts` (traps 8, 9) | built |
| shared states (asleep, unseen, wet, poisoned) x theft x lock x skills taught by a person | Withy End | `hospice_gate` (the keepers, the nap at one and the wicket), `withy_ledge` (rope, hands), `hospice_garden` (the snare), `hospice_cellar` (the press) | `kernel/ts/test/showcase_withy.test.ts`, `showcase_withy_mend.test.ts`, `paths/withy_gate_seen.txt`, `paths/withy_rope.txt`, `paths/withy_well_rope.txt` | built |
| herbs by hour and season x skills taught by a person x draughts (breath, night eyes, clear head) x shared states x cures | Withy End | `hedge_house` (Ibb's bench and bed), `withy_ledge` (sleep-root, the drain), `hospice_drain` (the chain), `hospice_gate` (the brazier, the ale), `hospice_garden` (the pot), `hospice_cellar` (the marks), `withy_sickroom` (the healer) | `kernel/ts/test/showcase_withy.test.ts` | built |
| a shared meal x a tale x a mood read x a secret x a lie x a curse x the watch | Withy End | `withy_hearth` (the table, Osk), `withy_green` (Fenn), `withy_ford` (Sela, the net), `hospice_gate` (Corm talked round), `hospice_chapel` (the lamp, the font) | `kernel/ts/test/showcase_withy.test.ts` | built |

## How a batch adds a district

The batch's Fable final-head review stays a review only. After the batch head is approved, each
district goes through five steps (owner input and PM ruling, 2026-10-10):

1. **Plan (Fable).** A separate Fable run writes a short district brief in `docs/showcase/`: the
   rooms, the guided loop and sandbox room, which matrix cells it exercises, the signpost text
   and the expected outcome of each step.
2. **Build (Opus developer).** An ordinary slice implements the brief: cartridge content, hash
   fixture, the district's rooms in the simulator's showcase pass (`kernel/ts/test/sim.test.ts`),
   walkthrough or recorder scripted action and tests, using only installed mechanics, plus one Book e2e
   playthrough of the district's happy path in the real UI (owner, loka-y6yg.6).
3. **Review (Opus reviewer).** Reviewed against the brief like any slice.
4. **Playtest (Fable).** Before the owner plays it, a blind Fable agent plays the district in
   the web Book and reports ([AI playtest](#ai-playtest); owner, loka-y6yg.7).
5. **Recheck (Fable).** The next batch's Fable final review checks the district still matches
   its brief.

The brief adds matrix rows for the new pairs the batch makes possible and fills in the rows
it covers. A pair that needs engine code to work means the toolbox rows are not finished; that
goes back to the batch as a finding, not into the showcase.

### AI playtest

1. **When:** once per new district before the owner plays it, and after a big Book UI change.
2. **Who:** a Fable agent, blind: it reads neither the district brief nor the cartridge until
   it has played.
3. **Start the Book on the showcase** ([web preview](web-preview.md)):
   `bin/loka dev cartridges/toolbox_showcase`, then
   `cd mobile/app && LOKA_PREVIEW_PORT=19116 LOKA_METRO_PORT=0 npm run author`. Ports 19006 and
   19007 belong to the owner's `~/dev/lokacore-preview`.
4. **Play** with the local `browser-use` skill (`bu.sh`: its own Chrome for Testing, a real 390 px
   width, no cloud), at phone width first. Read by page text; screenshot only on a new page type
   or a suspected visual problem. The clock runs while the window is covered or minimized.
5. **Stop** the servers it started, by PID.
6. **Report:** what the district wanted and whether it got there without the brief; gameplay
   findings with repro and severity; UI/UX findings in design-system terms with screenshot
   references; what felt good; the top 5 fixes.
7. **Routing:** a triage agent files gameplay causes in Beads under the label
   `showcase-playtest`; the [designer](decisions/owner-decision-designer-role-2026-10-07.md)
   turns UI findings into polish-lane Beads under `loka-x6t` and spec changes; fixes batch on
   the owner's go.
8. **Archive:** keep the reports, the triage and a few key shots under `docs/playtests/`
   ([pass 1](playtests/2026-10-21-pass1/README.md), [pass 2](playtests/2026-12-30-pass2/README.md), [Withy End](playtests/2027-01-01-withy-end/README.md), [two villages](playtests/2027-01-01-two-villages/README.md)); tag each row with a cause family and add
   new authoring rules to the [area authoring checklist](guides/area-authoring.md).

### Say why: the scored part

Ends every skill-tree step ([record](decisions/owner-decision-trees-tested-by-agents-2027-01-01.md)), in the same blind
playtest. It asks whether the page tells the player what happened.

1. **The player** writes down the first ten fights or events that end, as they end and without choosing among them: the
   presses, how it ended, why it ended so, and the line on the page that said it. It writes each reason before it
   presses on, and never changes one. "I do not know" is an answer.
2. **The marker** is a second agent that neither played nor built the step. For each of the ten it finds the true cause
   in the cartridge's source and the rules, playing the same presses in `bin/loka play` where order or chance matters.
   Right only if the cause is the true one and the quoted line was on the page; "I do not know", a lucky guess with no
   line, and a cause the marker cannot settle are wrong.
3. **Eight of ten passes.** Each wrong one is a finding: the page did not say it. Below eight, mend the step and play it
   again with a new blind agent.
4. **The report** holds the ten rows with their marks, and says where the player was bored or lost. That last part is
   not scored here; the fun test below counts it.

### Fun: the second scored part

Ends every skill-tree step ([record](decisions/owner-decision-fun-tested-2027-01-01.md)). An agent cannot feel fun and
tends to praise, so nobody asks it "was it fun": it logs what it wants and does, and a second agent counts.

1. **Two new blind players,** one game each: one who wants to solve and win, one who cares about the people. Neither
   took Say why, and neither is told which part is new or thought dull.
2. **The log.** After every tenth press, before the next one, a row that is never changed:
   - what I want now, and the line on the page that made me want it, or "nothing";
   - what else I could do instead, and what it would cost or change, or "nothing";
   - what I expect to happen;
   - of the last ten presses: what surprised me, and whether I could have known; what I pressed through unread.

   An idea no line gave me is written down when I try it, with the world's answer.
3. **Stopping.** After twenty minutes the player may stop at any row. It writes why there, and what it would open the
   book again for.
4. **The marker** neither played nor built. It counts from the rows and the page, never from the player's praise. A want
   with no line on the page, or a choice whose two ways end the same, does not count.

| Count | Bar, for each player |
|--|--|
| **Pull:** rows with a want the page gave | 7 of 10 |
| **Choice:** rows with a second way that costs or ends differently | 5 of 10 |
| **Surprise:** unexpected, and fair once seen | 3 in a game |
| **Own idea:** tried unprompted, and the world answered | 1 in a game |
| **Dead stretch:** two rows running with no want and nothing new | none |
| **Come back:** something named and unfinished at the stop | yes |

5. **A miss is a finding** with its place. Mend the worst two stretches, play once more with new players, then tell the
   owner what still misses. Compare each count with the step before: a fall is a finding too.
6. **The bars are guesses until the test is tried.** Its first run also plays an older district that earlier reports
   call dull. If that one does not score clearly below Withy End, the test is worth nothing: change it first.

It finds what is dull. It does not prove fun: people do.

## Coverage limits

Death and commerce coverage is limited to what the toolbox has rows for. Row 47 (death penalty
options) covers XP loss and item drop, not ghost-walk death, which needs a toolbox row before the
showcase can show it. Barter is row kgd.70 (done) and [plan 4](showcase/homestead-district.md) shows it.
