# The player's experience, audited (2027-01-01)

By a fresh auditor who wrote none of the game. Informative only: nothing here is a decision, and no issue was filed.
I played the toolbox showcase in the web Book at 390 by 844, without dev mode, in three sessions, **before** reading
any design: a stranger's first fifteen minutes (inn, drill yard); two districts (Low Wardle, then the fell and Withy
End) with fights, three quests and several skills learnt; then closing the book twice and coming back on game day 3.
About 65 minutes of scripted presses, perhaps two and a half hours for a person. Skill trees and fight rules are
left to their own audits.

Claims are marked. **[seen]**: on the page while I played; `s2-44` is one of my screenshots (kept outside the
repository; the PM can ask for them). **[read]**: in this repository, after play. **[remembered]**: my memory of
other games, unchecked.

**The largest limit.** I played the example world, not the owner's story, which I may not open. What I say of the
Book and the engine holds for any world. What I say of words and places holds for the showcase only.

## 1. One page

**What is best.**

- **Withy End.** A fever, a shut gate, and five people who each know one thing about the others. Corm was asleep
  on Hanne's bench at ten with the key at his belt, as three people had said (`s2-34`). It is the only place where
  I stopped taking notes and played [seen].
- **Refusals that teach.** "Not with someone looking straight at you." "You want a shut lock, and nobody looking."
  Each told me the rule and sent me to try again [seen].
- **A learnt thing used within a minute.** Merrin taught Tend; the basin in the same room took me from 8 to 14
  health; sitting with the sick gave the next clue [seen].
- **The page is the sky.** Dusk turned the paper dark blue, night black with stars (`s2-27`); the death page is
  pale and quiet (`s2-53`). I looked up each time [seen].
- **The save.** A reload in the middle of a talk came back to the same talk; three reopenings were exact [seen].

**What most hurts.**

- **The world reacts and does not say so.** I called the Reeve a cheat; Nell's bread went from 2 to 4 pennies and
  no line said why. The machinery for consequence is built and works. The player cannot see it (finding 1).
- **Nothing asks me back.** On reopening, the page was the page I left. The Journal held three quests marked
  resolved and a transcript. Every open thread was in my head only (finding 3).
- **Most people are furniture.** Nine people have only Look. The Reeve, two days after I carried his letter
  and insulted him, said "Well, stranger?" and offered me the letter again (finding 2).
- **Living does not heal; dying does.** Twelve game hours at 8 of 20 health; death gave 20 of 20 (finding 5).
- **The first ten minutes give a manual and no reason.** A 250-word signpost, a mute innkeeper, a fight I watched
  (finding 4).

**The five things to do first.**

1. **Test Withy End alone on strangers before anything more is built** (finding 4, section 5). One changed line.
2. **Every consequence gets one line when it lands** (finding 1). Words, and one compiler warning.
3. **Each person knows one thing and remembers one deed** (finding 2). Words only.
4. **Build the reopen card, and let hooks become topics** (finding 3). The card is filed since October.
5. **Mend healing and the price of death together** (finding 5), with the corpse walk (finding 6).

## 2. The twelve questions

Short answers; the evidence is in the finding named.

1. **First ten minutes.** Understood: walking (the one tip) and pressing underlined words. Not understood: who I
   am, why I am here, what ALERTNESS, ash or Gored mean, how to heal. I wanted to go on at "a boar grunting from
   the north" and at the scar line. I would have stopped at the signpost (`s1-02`). Finding 4.
2. **The loop.** A minute: read a room, press a word, read a card. Good when the card answers in a voice, empty
   when it is Look and Leave. Ten minutes: in Withy End, hear a hint, try, be refused with a reason, change the
   plan; elsewhere, read the sign and do what it said. A session: a quest ends and nothing is promised. Tomorrow:
   only the line that Nell "will not hold out forever" pulled me back, and it paid. Findings 2, 3.
3. **Choice outside fights.** It exists and is hidden: prices follow standing, word of a forced box reaches the
   Warden, a rumour walks from Tam to Nell. It is told only in Withy End. Finding 1.
4. **Discovery.** Rewarded in Withy End (the wall that "does not show by this light"). Elsewhere the signs tell
   each secret first, and a find gives a word that does nothing. Findings 4, 9.
5. **Reading.** Rooms are the right length, about 50 words. Signs are too long, and a fight leaves its whole log
   on the room page. By the tenth visit a room reads the same, but for greetings and "You arrive from the north."
   Danger is told well in words and undone by its numbers. Findings 8, 11.
6. **Feedback.** Every press is answered, too often by "You can't do that—not now." Progress is felt when a skill
   is used, never in the level, the experience count or pennies. Findings 7, 10, 15.
7. **People.** Alive in Withy End; furniture in Low Wardle and the inn. Finding 2.
8. **Economy, gear, food, rest, weather, time.** Time earns its place. Food does, just. Rest does nothing.
   Weather warns and does not bite. Ten pennies bought bread, and nothing else was wanted. Findings 5, 8, 11.
9. **Failure.** Death is kind in mood and silent about its cost. Stuck three times: the lecterns, Corm's key, the
   shrine's hidden way out. Lost once: the map after death. Findings 6, 12.
10. **The phone.** Cards are large (342 by 54). Contents is at the top of the page, far from a thumb. A fight does
    not wait for an interrupted player. Larger text holds. Names for a screen reader are sensible. Finding 13.
11. **Depth nobody finds.** A whole mystery joined from topics at a lectern (finding 9). Rumour routes, word
    that travels, standing, the away recap, story points. All built; the showcase hides them. Findings 1, 3, 9.
12. **What to cut.** Section 5.

## 3. Findings, ranked by effect on the player against the work

Each head gives the part touched, the size, and whether it is filed. A finding that names no "Replaces" replaces
nothing.

**1. A consequence that is not told is not felt.** Content, and one compiler warning. Hours a line; days for the
warning. New as a rule; single cases are filed (loka-h9d2l).
- **Seen.** Nell's price doubled after "Call him a cheat" (`s2-17`), silently. Praising the village to Bess twice
  brought it back, also silently. The bounty "is yours" and the purse did not move (`s1-37`). "Intimidate, level 2"
  was on the Skills page with no line ever. The church said I had walked the whole village, and nothing followed.
- **Read.** Forcing the strongbox starts a timer, then the Warden knows
  (`cartridges/toolbox_showcase/areas/low_wardle/reactions/box_forced.json`, `word_out.json`). Round two met his
  attack two days on with "no word why" ([pass 2](../playtests/2026-12-30-pass2/report.md), line 209). Tam learns
  of the mill fire on his round and tells Nell when he reaches the green (`tam_tells_nell.json`): a rumour walks
  between two people by their own routes, and the player is never shown it.
- **Why.** This is the game's choice and consequence outside fights. It is built, it works, and it is invisible.
- **Smallest change.** The first time a changed fact is read, the person says so, once, in their own voice. Nell's
  line must let me know she heard what was said at the well. Then a compiler warning: a price, a greeting or a
  lock reads a fact that no line mentions. The depth study's [Say why](depth-study-2027-01-01.md) test asks this of
  late results from step 4; run it on Low Wardle now, where it fails.
- **Replaces.** Nothing. It turns built depth on.

**2. People forget, or have nothing to say.** Content. About an hour a person in the showcase. New as a rule; Tam
is in loka-h9d2l, the list is in pass 2.
- **Seen.** The Reeve on day 3: "Well, stranger?", with "Take the letter to Wat" on offer again (pass 2 saw the
  same). Aldous still offers the bounty I took. Gil fought beside me, and his card says only that he heard me
  call. Orla watched me take her cask and her lute. Wat, once he has the letter, has Look and Leave.
- **Read.** Nine people have no talk, trade or service: Hob, Tam, Gil, Orla, Idony, the drover, the keeper, the
  merchant and the sleeping man (a keyword count of mine over the cartridge: check before use).
- **Why.** Against this stands Withy End, where Merrin's greeting and the sickroom change after the cure. The
  difference between the two villages is the whole difference between a place and a test room.
- **Smallest change.** Three rules Withy End already keeps: each person knows one thing about another person or a
  place; each has one greeting that changes after the player's largest deed with them; a choice that is done goes
  away (the patterns are built: loka-vduxr.12). No engine work.
- **Replaces.** Look-only cards.

**3. Coming back: nothing says where I was, or what is open.** Page and content. Days. The card is filed
(loka-x6t.46, parked since October): raise it. The topics part is new.
- **Seen.** Reopened after 8 game hours, then after 19: the same room and my last two lines (`s3-01`, `s3-02`). The
  Journal: three quests "resolved", one Lore word, and 1,969 words of Chronicle (`s3-03`). What I meant to do next
  was only in my memory: my body in the pit, Ibb and the night flower, the cellar wall, the sisters' knife.
- **Read.** The away recap is built and the showcase sets it to 30 minutes
  (`cartridges/toolbox_showcase/cartridge.json:62`), but it shows only lines told while away, and there were none.
- **Smallest change.** The filed card. And hooks as topics: the Journal's Lore list and Ask are built
  ([Book UI](../system/book-ui.md#lore-details)); I held one topic after three sessions (finding 9). Let each
  hook line (Nell's secret, "Ibb could save you the few", the wall) give one. Lore then reads as what I know and
  have not yet used.
- **Replaces.** The Journal as a transcript (finding 10).

**4. The start gives a manual and no reason.** Content. An hour. New; the stranger test is loka-zdq12.14, the
Contents tip loka-zdq12.5.
- **Seen.** No title, no name, no problem. The first thing to press is a signpost of 250 words that indexes seven
  districts (`s1-02`). The first person has Look and Leave. The first fight runs by itself.
- **Why.** Withy End's notice board does in one card what the inn never does: a fever, a shut door, a name to go
  to (`s2-28`). And the signs elsewhere tell each secret before it can be found ("you will only find it by
  searching after dark").
- **Smallest change.** For any test with people, start at Withy End's green (`entry`, `cartridge.json:58`). Keep
  the other districts as the engineers' rooms and do not judge the game by them.

**5. Living does not heal; dying does.** Numbers. Hours. Filed (loka-yv6fu.6); the death half is new.
- **Seen.** Health 8 of 20 from nine in the morning to nine at night. Resting and sleeping did nothing
  (`s1-30`). Mend gave 1. A loaf promises 1 each 20 minutes, the one healing line I read. The basin gave 6, once.
  Death gave 20 of 20 (`s2-54`). The status row called 8 of 20 "dying".
- **Smallest change.** With the filed healing pace: a player who rises is hurt, not whole, so death is never the
  cheapest inn. Question 2 in section 7.

**6. Death takes everything without a word, and the way back is 22 presses.** Page. A day. Pass 2 saw both (its
line 259); I found no open issue for either.
- **Seen.** After rising I carried nothing and no line said where my things were. I woke in a room I had never
  seen, whose only way out is hidden (finding 12), with a map of nameless dots (`s2-55`). On day 3 the body held
  13 things: each is open, Take, back. Eleven things took 22 presses, then sword and scarf had to be put on again
  (`s3-07`). The goblin beside my body ignored me.
- **Smallest change.** One of the revival lines names where the body lies (the cartridge's line). On one's own
  body, one card takes everything and puts worn things back on. The ruling that Take stays on the corpse's page
  ([record](../decisions/owner-decision-corpse-loot-take-detail-2026-10-06.md)) is kept.
- **Replaces.** The item-by-item pages, for one's own body only.

**7. The carry limit is real, unseen, and speaks in code.** Page. Hours. The count is pass 2's "E15, back again";
bare Take is in loka-v1wne.
- **Seen.** At the end of the quest the book's card said only "Take", which I had learnt means "too heavy". I
  guessed what to drop (`s2-43`, `s2-45`). I carried all four weather garments at once, so they were no choice.
- **Smallest change.** Inventory's first line says how loaded I am, in words. The refusal says it is the load,
  not the thing. Both lines are content.

**8. Time is the world's best trick and its dearest cost.** Page, and a rule for content. Hours. Fixed time with
no skips is decided ([record](../decisions/owner-decision-fixed-time-2026-10-03.md)): not reopened.
- **Seen.** People keeping hours made the best moments. But the hour is not written on the page: I read it from
  a small glyph's name for a screen reader (loka-13cvr mends that name). Dusk is told by the paper's colour
  alone. A game hour is 72 real seconds, so "Corm sleeps at ten" can be fifteen minutes of nothing (the
  [Withy End report](../playtests/2027-01-01-withy-end/report.md) calls it the dullest part).
- **Smallest change.** The hour in words beside the weather. And a rule the owner's no-wait ruling gives the
  opening only: every plan that waits has a way that does not. Withy End keeps it. Idea 1 turns the wait into use.

**9. A mystery is built in Low Wardle, and no tester has found it.** Content. Hours. The refusal is filed
(loka-h9d2l); the missing trail is new.
- **Seen.** "Wardle walker" sits in Lore and does nothing when pressed. I carried the mill ledger for two days
  and found no use. Both lecterns refused "Think it through" with "You can't do that—not now." on day 1 and day 3.
- **Read.** The showcase has eight topics (`text.json:2068`). Reading a parish roll gives one, Nell's secret
  another, and the lectern joins the two into a third: who the miller's lost son is, and why the ledger was to
  burn (`areas/low_wardle/actions/think_lectern.json`). Pass 2 met the same refusal at both lecterns (its lines
  87 and 98). So three blind plays stood at the answer and none knew a thought was missing.
- **Why.** This is the best proof that depth exists and is not found. Nothing points from the fire to the roll,
  and the refusal does not say what is lacking.
- **Smallest change.** The lectern's refusal says which of the two thoughts is missing. One person points at the
  roll. The Book can draw a thought to be joined in Lore ([Lore details](../system/book-ui.md#lore-details)); a
  search found no such declaration in the showcase, so the lectern is the only door to it.

**10. The Journal keeps lines, not meaning.** Content, then page. Hours, then a day. New; the Chronicle is built
as specified.
- **Seen.** Whole signposts, and "Blood runs from the wound. (2 times)". Dagna's hours are in it, 1,500 words deep.
- **Read.** A story point's line is drawn larger ([Book UI](../system/book-ui.md#chronicle-details)); the showcase
  marks one only in the letter's two scenes.
- **Smallest change.** Mark each quest's turns as story points. Show a day as its story points, the rest folded.

**11. Weather, food and rest warn loudly and bite softly.** Numbers and content. Question 5. The night bug is new.
- **Seen.** "A gale tears at everything; wrap a scarf round your face." Then the Character page: overheated, 1
  health each 2 hours; poisoned, 4 health in all. Having read the numbers I stopped caring. At three in the night,
  under a new moon: "The sun beats on your bare head" (`s2-48`; `text.json:1345`), and the heat stayed on indoors.
  Dagna "yawns at the day" after dark (`text.json:1559`). Nell and the Reeve stand on the green at two in the night.
- **Smallest change.** One crossing where the wrong clothes truly cost, or weather as page and prose only.

**12. Ways up and down cannot be seen.** Filed (loka-v1wne.4). One line: the shrine where every dead player wakes
has a lone dot for a compass (`s3-01`), so its only exit is invisible at the worst moment.

**13. Thumb and target.** Page. Hours. Part new.
- **Seen.** The six Contents links are at the top of an empty page (`s1-06`). Name links in prose measure 28 high
  ("Nell" is 31 by 28); the pressed area may be larger, and I did not check it on a phone. The compass does not
  grow with the largest text (`s3-08`). A reload in a fight came back to a finished fight (`s3-10`;
  loka-yv6fu.16 may cover it).
- **Smallest change.** Contents anchored to the foot, as offered choices already are.

**14. Learning is one free press.** A content rule. Trees are others' work; this is only what I felt. Several
skills in an hour, each by one press. I remember two: Tend, because the lesson was an act and its use stood in the
same room, and Find the way, because I paid for it with something I knew. The rule: a lesson is something done on
the page, and its first use is one room away.

**15. Level points on raw words.** Page and content. Hours. The layout is filed (loka-v1wne.2); the meaning is not.
Level 2 came on my first kill, with four buttons below the fold: Raise ALERTNESS, CHA, DEX, STR, and no word on
what any does (`s1-28`). After level 3 the page says "xp 60" with no goal. Question 4.

**Seen again, already filed or already written down.** No new work; my play confirms each.

| Seen | Where it lives |
|--|--|
| "You can't do that—not now." at both lecterns (day 1 and day 3) and the hearth | loka-h9d2l, loka-3vv5d.14 |
| Corm's key: three people hint, no button. I never found it | loka-3vv5d.16; Withy End report F4 |
| Walls of "Put X in Y", with Look inside last (`s2-45`) | loka-v1wne.2 |
| Fights run by themselves; round buttons without words | loka-yv6fu.9, loka-yv6fu.16, loka-zdq12.7 |
| Two quests stacked in the head, five lines (`s2-44`) | loka-x6t.107 |
| A greeting told again each time a talk opens (`s2-32`) | Withy End report F8 |
| The fight's log left on the room page | loka-v1wne |
| Weather, season and moon turn at midnight with no line | Pass 2, taste list |
| Doors take two walks | Pass 2, "R4 family" |
| The map: a cluster of dots, names only when pressed | loka-v1wne.4 |
| Sound and touch feedback are stubs on a phone | loka-k5ci |
| "Merrin teaches Break a fever": no way to learn, no reason (`s2-33`) | Not found filed; small |
| My last line still at the foot of Contents, Settings and Map | Not found filed; small |

## 4. Three ideas that could make this game unlike any other

**Idea 1. A plan with an hour: the wait happens in your pocket.**
When a person gives an hour ("I'm in my bed by ten"), the book keeps it as a plan. The head of the page counts
real minutes to it. The player closes the book, and the reopen card says what came of it. The fixed clock then
stops being the dullest part and becomes the reason to open the book again: I hear the plan, pocket the phone for
the twelve minutes, and come back to do it. People may keep or miss an hour they gave, and remember who was late.
- **Why it fits.** Time that never skips and never pauses is already decided, and a game day is 29 real minutes
  (`cartridge.json:61`). Today that is a cost. No other text game I know makes appointments with its people in
  real minutes [remembered]; phone games use real timers for crops, not for persons [remembered].
- **Its limit.** No plan is more than 29 real minutes off, and time away stops after one game day, so this is a
  hook for minutes, not for tomorrow. A plan kept every night is never lost, only met a day late.
- **Cheapest trial.** Withy End only. Dagna's and Corm's hours become a quest with a deadline (built:
  `quests/carry_letter.json:10` has one); the filed reopen card. Content: hours. Whether the Journal or the head
  can count down to it: not checked, perhaps days. Measure: do strangers come back at the hour, unasked?

**Idea 2. What you know is what you carry.**
The best minute of my play: "Tell Quill when the gate stands empty", which I knew from Dagna, bought a lesson.
Make that the second inventory. A thing heard is a telling; it can be given to anybody; each person wants some and
pays in a lesson, a door, a price or another telling. A search then finds something worth having (finding 9), and
Lore lists what I hold (finding 3).
- **Why it fits.** The engine already moves knowledge between people along their routes (finding 1), keeps facts
  on each person, and has topics and Ask. I know no text game that shows a rumour walking [remembered].
- **Cheapest trial.** Content only, hours: three more "Tell" choices. Tell the Reeve what Nell said of the mill;
  tell Corm, or not, when Dagna sleeps; tell Hanne who has the key. Each reads a fact that exists today.

**Idea 3. The Character page is a life, not a sheet.**
"The tusk leaves a scar that will not fade" was the line that made the boar matter. On the Character page it is
the bare word "Gored", under ALERTNESS 0. Turn the page round: first, in sentences, what has happened to this
person (the scar and where, the village walked, the crack they know, whom they cured); the numbers folded below.
Then let people read it: Merrin, a healer, says nothing of a bleeding visitor (Withy End report).
- **Why it fits.** A book that writes its reader suits the book, and it makes progress felt without a bar.
  Lasting marks are row 12 of the [adoption shortlist](prologue-adoption-shortlist-2026-11-04.md); the page is
  the new part.
- **Cheapest trial.** The showcase's Character page lists conditions and titles first, each with one authored
  sentence; two people greet the scar. A day of page, hours of words. Whether a condition can carry a sentence
  today: not checked.

## 5. What to cut or put off

What was thin in play was never the number of verbs. It was what people say back. So:

| Cut or put off | Until | Why |
|--|--|--|
| Trees steps 2 to 9 | Withy End passes strangers | The depth study says build less first. Play says: test sooner |
| Fight slices past "readable" and "waits for me" | The same | A watched fight is the fault, not too few moves |
| The four new trees (loka-3vv5d.17) | A second village is as alive as Withy End | Boxes do not mend silent people |
| Level points on attributes | Question 4 | Nobody can choose between four unexplained words |
| Weather debuffs, hunger, the homestead's chores | One bites in one place | Pass 2: silent. Mine: toothless |
| Bank, fence, strongroom | There is something to want | Pass 2 ran out of pennies on day 2 and could not reach them |
| Signposts as indexes | For good, in any world shown to a person | They spoil discovery and read as a manual |
| The Chronicle as a full transcript | For good | Story points are enough (finding 10) |

**The smallest thing that would prove the game is fun.** Withy End alone, as the start, in five strangers' hands
for twenty minutes (the form of loka-zdq12.14), with findings 1 to 3 applied to it first: the notice board and the
gate people speak of the cure, and the reopen card. Two counts decide: how many find a second way in without being
told, and how many open the book again the next day without being asked. It needs none of the owner's words.

## 6. What I am unsure of

- **Showcase, not the story.** Every remark on words, people and pace may be untrue of the prologue.
- **Scripted presses, a mouse, no phone.** I felt no touch and heard no sound. My minutes are shorter than a
  person's.
- **Four districts unplayed:** the shore beyond its steps, the Holding, the Undercroft and the Loft. For them I
  lean on pass 2.
- **Corm's key** is one tester failing. The link target sizes are the drawn boxes only.
- **Time away.** I saw eight game hours pass in nine and a half minutes closed. The one-day cap
  ([record](../decisions/owner-decision-away-catch-up-cap-2026-11-01.md)) I did not test. If it holds as written,
  a player gone a real day returns one game day on, at the hour they left: idea 1 leans on this, unproven.
- **Engine reach.** Whether a topic can be taken back once used, whether a condition can hold a sentence, whether
  the head can count down: not read.
- **Nothing like it elsewhere** is from memory in all three ideas.

## 7. Questions that are truly the owner's

1. **Is every consequence told when it lands?** The adoption shortlist says regard is "shown, never scored".
   Recommended: told once, in the person's voice, never as a number. Today it is neither shown nor told.
2. **What does dying cost, beside the walk?** Recommended: the player rises hurt, and a bed or a fire heals the
   living, so death is never the best inn.
3. **May the book keep a plan with an hour and count real minutes to it?** Recommended: yes, tried in Withy End
   only. It keeps fixed time and makes use of it.
4. **Attributes and level points in the first hours: explain, hide or drop?** Recommended: hide until something
   in the story reads one; the trees carry growth.
5. **Must weather, food and rest bite?** Recommended: once, in one place the player is warned of; elsewhere they
   are prose and the colour of the page.
6. **May strangers play Withy End, in an agent's words, before they play the prologue?** Recommended: yes. It
   answers "is the loop fun" early and spends none of the owner's words.

## 8. What I did, and did not check

**Did.** Three sessions as above; 103 screenshots, about forty looked at as pictures. Then read: the player
fantasy, the three playtest rounds (round one by the head of its analysis only), the depth study's final report,
the earlier [depth and touch study](depth-and-ux-2026-10-13.md), the adoption shortlist, the Book UI sections on
chapters, the recap, Lore and the Chronicle, the engine map, the owner rules, the heads of the tree audit and the
branches, and the open issues by title with searches of closed ones.

**Did not.** A real phone, sound, haptics, a screen reader in use, text above the Larger setting. Parts A, B and C
of the depth study, the combinations and the tree designs in full. The owner's story. No test was run and nothing
was measured beyond what the page showed.
