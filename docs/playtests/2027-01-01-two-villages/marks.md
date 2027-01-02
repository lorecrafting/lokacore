# Say why: marks, third blind playtest

Commit 87e288101. Marked from the source and by replaying the presses in `bin/loka play` (the clock moved on with an
elapsed command, in a throwaway copy). Rules: `docs/SHOWCASE.md`, "Say why: the scored part".

**5 of 10. Fail (8 passes).**

`W/` is `cartridges/toolbox_showcase/`, `E/` is `W/areas/withy_end/`, `text` is `W/text.json`.

One fact behind rows 1, 3, 4, 5, 7 and 9: a check here is never a throw. It passes when the skill level is at least the
rating, and fails otherwise (`kernel/ts/src/mechanics/skills.ts:64-73`). "Luck went against me" is never a true cause.

| # | What ended | True cause | Line on the page then? | Mark | What the page did not tell, and where it could |
|---|---|---|---|---|---|
| 1 | Herb at the well, failed | Herbs level 0, the well asks 1 (`E/actions/pick_well_thyme.json:76-79`, `E/rooms/withy_green.json:35`) | Yes (text:2384; replay, no shot) | **Right** | |
| 2 | Hanne's rope, refused | The load: about 4000 g carried, and the 1500 g rope passes the 5000 g limit (`E/items/well_rope.json:12`, `W/cartridge.json:190`, `kernel/ts/src/mechanics/containment/shared.ts:85-86`) | Yes (shot 027; replay) | **Right** (close) | It is weight, not the number of things; the row's cause still holds |
| 3 | Osk, first tale, failed | Tales level 1, the tale asks 2 (`E/dialogues/osk_talk.json:188`, `E/skills/tales.json:4`). No throw; his fear is not in the rule | Yes (shot 028; text:2694) | **Wrong**: one true cause and two false ones | That a better teller would have held him; in the failed line |
| 4 | Osk's secret, refused | He is not calmed, so the hard question is asked: it needs 3, the player has 0 (`E/dialogues/osk_talk.json:274,309,378`) | Yes (text:2698; replay, no shot) | **Right** (close) | His state is the cause the line gives. But a calmed Osk also refuses an untaught asker once (text:2697), and nothing here hints at it |
| 5 | Osk, second tale, failed | As row 3: level still 1 against 2; this try raised it to 2 afterwards. His fright changed nothing: in replay the third tale succeeded with him still frightened | Yes (replay, no shot) | **Wrong**: adds a false cause, and says no line gives it | That it was the telling alone, and that one more try has taught enough; in the failed line |
| 6 | The jug, refused | The load only: the jug is 900 g, neither fixed nor too big (`E/items/ale_jug.json:13`). In replay it is taken with less carried, and refused with the rope | Yes (shot 032) | **Wrong**: cannot choose between two reasons | That putting something down would do; in the Take card. "It is a big jug" (text:2490) points the wrong way |
| 7 | Corm, "you don't mind that he sleeps", failed | Hearing lies level 1, just taught; the choice asks 2 (`E/dialogues/corm_talk.json:677`, `E/skills/know_lie.json:9`). No throw | Yes (shot 039; text:2738) | **Wrong**: blames a throw, and says the line does not tell why | That the player said it clumsily and wants one more go at Sela's game; in the failed line |
| 8 | Corm asleep | Dagna goes indoors at six (`E/npcs/dagna.json:24`), and he sleeps when she is not there to see (`E/reactions/corm_naps.json:5,40`) | Yes, the sleeping line (shot 038; text:1671) | **Wrong**: "I do not really know" | The line that tells it (text:1293, `E/reactions/corm_nods_off.json`) came one press later, on the gate page (shot 039); it could show in the talk as it happens |
| 9 | Picking the wicket, failed, Corm woke | Pick level 0, the lock asks 1 (`E/actions/pick_wicket.json:27-31`, `E/rooms/hospice_gate.json:63`); the failed try wakes him (`E/reactions/corm_hears.json:3`) | Yes (shot 042; text:1467, 1292) | **Right** | |
| 10 | Asking to be let through, refused | The choice has no check and always refuses (`E/dialogues/corm_talk.json:39`); the picking has no part | Yes (shot 043; text:1306; his boy's fall, text:1311) | **Right** | |

**Row 1, written three presses late.** It breaks the rule that a reason is written before pressing on, but does not
change the mark: the pages between (leaving the well, the walk, Hanne's hearth) say nothing of herbs, and the quoted
line carries the reason by itself.

**Close calls.** Rows 2 and 4 could be marked wrong by a harsher reader (3 of 10). No reading reaches 8.

**Pattern.** Rows 3, 5 and 7 are one fault: a failed check does not say the skill was too low, so the player takes it
for luck or for the other person's mood.

**Also seen.** Corm "means to stay" awake (text:2738), but nothing keeps him awake: he slept an hour later.

## (a) Low Wardle's heir

The player missed no way; the story ends there. Telling Hob (`W/areas/hub/dialogues/hob_talk.json:18-27`) runs
`W/areas/hub/reactions/hob_spreads.json`, which says the line (text:1395) and adds 1 to Low Wardle's standing.

- The only trace is Nell, who in replay says at the green "I heard something good about you" and gives a friend's price
  (`W/areas/low_wardle/reactions/nell_warms_met.json`, text:1453). She does not say what she heard.
- Knowing of the heir (`topic_heir_known`) opens only Hob's `tell`. Elsewhere it hides questions
  (`W/areas/low_wardle/dialogues/nell_talk.json:40`, `W/areas/hub/dialogues/hob_heir.json:37`) or marks the lectern done
  (`W/areas/low_wardle/rooms/church.json:21`, `moot_hall.json:46`). No quest, scene or talk starts from it.
- Hob's "Any one of them could be a miller" (text:447) points at nobody: the source never names the heir.
- Bess's "Ask about the old miller" (`W/areas/low_wardle/dialogues/bess_talk.json`, text:1256) leads only back to the
  parish roll.

## (b) "Give to" from the inventory

The cause is as the player says: no `"give_allowed": false` (only `W/items/letter.json:13`, `E/items/sisters_book.json:13`
and the homestead's `seed_01` and `grain_01` have it), and no reaction that answers the gift.

Beside Corm's whistle and the jug, these have a talk that takes them, and the same gap:

| Thing, to whom | The talk that answers | What a plain Give loses |
|---|---|---|
| Sisters' knife, Merrin | `E/dialogues/merrin_a_knife.json:47` | `knife_given` stays unset, so drawing poison at the bedside is refused without the knife in hand (`E/actions/draw_poison.json:26-30`) |
| Brass press key, Merrin | `E/dialogues/merrin_key.json:33` | Merrin's answer, and the key if the press is still shut |
| The ale jug, Hanne | `E/dialogues/hanne_jug.json:32` | Hanne's answer |
| The well rope, Hanne | `E/dialogues/hanne_rope_back.json:33` | Hanne's answer, and the rope if the rock is not yet climbed |
| The rushlight, Hanne | `E/dialogues/hanne_light.json:33` | Hanne's answer |
| The wicket key, Corm | `E/dialogues/corm_lost.json:36`, `corm_key.json:37` | Corm's answer only: `E/reactions/wicket_key_back.json` mends the rest |

Played: the key, the rope, the rushlight and the jug were handed over with no answer. Read only: the knife, the wicket
key. The jug can also go to Dagna by a plain Give, with the same silence, though her own talk about the ale wants it.

No talk takes the chapel lamp, but it too can be given to anyone in silence, and putting it back to lift the curse needs
it in hand (`E/actions/return_lamp.json:15`).

Not quite lost for good: a given thing can be taken back, but that is theft. In replay Hanne saw it and the player was
wanted; awake, Corm could not be robbed of the jug; asleep, he could.
