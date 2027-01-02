# The fight page

Design for slices 2 and 3 of the [combat design](combat-round-2026-12-31.md#6-the-page-at-390-wide) (loka-yv6fu.9). It
replaces the sketch in that section where the two differ. Approved by the PM on 2027-01-01. Slices 2a and 2b are
built, but for the double press on Stand and on the attack card, which comes with 3b
([book-ui.md](../system/book-ui.md#live-combat-response-m6-a)).

**Settled by the owner, not reopened:** a round every six seconds that waits for nobody
([record](../decisions/owner-decision-experience-and-fights-2027-01-01.md)); named buttons come from rows and lists;
round buttons have no captions; the owner writes every word the player reads.

**Answered by the owner, 2027-01-01** ([record](../decisions/owner-decision-experience-and-fights-2027-01-01.md)):
**six round buttons in a row instead of four** ([why](#2-the-buttons-never-change-under-a-thumb)), able to grow later. So
the number of places is one named value that nothing else repeats, and the opener's list holds any number of moves.

**Still the owner's:** the words in [the list](#words-for-the-owner).

## Template and patterns

- **Template:** [Combat](interaction-patterns.md#combat). Its one change: in a world with moves the cards leave the
  scroll for a fixed **dock** under it.
- **[Patterns](interaction-patterns.md#4-feedback):** the foot stands still; every press has its own box; every line
  logs; refusals are plain prose; no chips; label-in-name; screen-reader announcements.
- **Components, all existing:** `Page`, `LogLines`, `ActionCard`, `Hotbar`, `PickList`, `Control`, `AwayRecap`. New: the
  **queue row**, one button. No new token.

**A world without moves** (none in its cartridge, `world.combat.queue` set or not) keeps today's fight page: every
line, cards in the scroll, four slots, no dock. Only the press fix (section 3) and the room page's entry (section 6)
reach it.

## The dock

Inside `Page`'s `strip`, under a `line` hairline of `size.rule`. Padding `space.md` above, `space.page` at the sides;
parts `space.md` apart. From the top:

| Part | Look | Height, standard | At the largest text | When |
|--|--|--|--|--|
| Warning | `type.log` in `warning`, at the bottom of its box, two lines; not pressable | 52 | 78 | the box always; words from slice 5 |
| Attack card | `ActionCard` | 48 | 60 | from the moment a second foe is in the fight, to its end |
| Flee, or Stand | `ActionCard` | 48 | 60 | always |
| Queue row | names in `type.log` `fg`; "Clear" in `type.control` `action`, at the right; one line, an ellipsis at the end | 44 | 44 | the box always |
| Round buttons | six discs of `size.touch`, `space.lg` apart (324 wide, so they fit 375) | 44, plus `space.xs` above and `space.lg` below | the same | always |

Where they stand, measured in the mocks (no safe area; a phone with one loses it from the log):

| | Log | Warning | Attack | Flee | Queue | Buttons' row |
|--|--|--|--|--|--|--|
| 390 by 844, one foe | 0-508 | 517-569 | | 577-625 | 633-677 | 685-745 |
| 390 by 844, a pack | 0-452 | 461-513 | 521-569 | 577-625 | 633-677 | 685-745 |
| the same, largest text | 0-358 | 367-445 | 453-513 | 521-581 | 589-633 | 641-701 |
| 375 by 667, a pack | 0-275 | 284-336 | 344-392 | 400-448 | 456-500 | 508-568 |
| the same, largest text | 0-181 | 190-268 | 276-336 | 344-404 | 412-456 | 464-524 |

- **The rule: the log alone grows and shrinks.** A second foe's card comes in above everything pressable, so it moves
  only the log and the warning.
- **The queue row lies between Flee and the round buttons** (the sketch had Flee there). A thumb that misses a round
  button high empties a list that cost nothing; it does not run from the fight.
- **The log's text sits at the bottom of its scroll**, its title with it, so the newest round always ends just above the
  dock.
- `Passing` (a fault, catching up, an unconfirmed save) stays on top of the dock.

## 1. A round in six seconds

Two kinds of line are **folded**: kept, but not drawn on the fight page.
- The line that counts swings ("You quickly attack 2 times and hit once."). The next line says what came of them.
- How hurt the foe is, when that line is word for word the last one of its kind on this page.

**The eye.** A line that tells harm to the player is drawn in `danger`; the words say it too. It stays in its true
place, since the foe sometimes strikes first. The warning is not in the log at all while it stands: it has its own
place, always the same, in `warning`.

Three rounds as the showcase tells them today, played through the Book on 2027-01-01 (two fights):

| Shown | Folded | Words |
|--|--|--|
| You hit a goblin hard. / A goblin has many nasty wounds. / **A goblin hardly hits you.** | You quickly attack and hit 2 times. / A goblin quickly attacks 2 times and hits once. | 16 of 32 |
| You put your whole weight into one swing. / Your strong blow goes wide of a goblin. / **A goblin hits you.** | A goblin has a few bruises. / A goblin quickly attacks 2 times and hits once. | 20 of 35 |
| You put your whole weight into one swing. / **The boar hits you.** / Your strong blow lands on the boar. / The boar has many nasty wounds. | The boar quickly attacks and hits 2 times. | 25 of 33 |

The third is the longest kind seen. With a warning of ten words (the most one may have) it is 35, too many for six
seconds: so the harm and the warning are each found without reading the rest.

**The folded part** is found in the room page's [entry for the fight](#6-the-room-page-after-a-fight).
**For the developer:** The adapter that already marks a receipt's fight lines
(`mobile/authority/local-story/combat-lines.ts`) also marks, by key and never by words, the harm lines, the swing counts
and the condition lines, in a world with a queue. The Book folds a condition line when it repeats the last one.

## 2. The buttons never change under a thumb

**The arrangement.** Each place is filled once, when the fight opens, and keeps its move to the end. A warning changes
nothing about any button. A move that cannot be made keeps its place, barred. One that is offered later takes the first
empty ring, and one that vanishes leaves a ring. The sixth place is always the opener of the full list.

The first five come in the GameView's order, as today; from slice 16, in the order the player gave the ready list. So
the answers (Guard, Step aside) stand in the same place in every fight, where a hand can learn them. Slice 3 fills three
places; the other two are today's empty rings, and later moves fill them without moving anything.

| Tried and turned down | Why not |
|--|--|
| Answers take over three slots when a warning comes (the sketch) | A thumb already on its way to Strong blow presses Guard |
| The same, with a dead moment after the change | It drops a true press, in a game of six seconds |
| The press counts for what stood there when the finger came down | The finger comes down after the change: no help |
| A second row for the answers | 60 points of log, which the small phone does not have |
| Four fixed places | Safe, but with eight moves ready the answer may be in the list: three presses with Clear |

**Flee and Stand share a place.** A double press on Stand must not become Flee. So a button that has just replaced
another there takes no press for `motion.settle.duration` (400 ms). It is drawn as usual at once. The same rule covers
the attack card: two quick taps on "Attack the other goblin" turn the player there and back (slice 3b, with Stand).

## 3. A press while the round is being told

**Found by playing it: today such a press is lost, and nothing says so.** The Book compares the whole fight with the one
the button was drawn in, so a Guard drawn before the round that used up the list did nothing.

- **The rule:** a button of the fight stays good as long as it is **the same fight** (`encounter_id`) and the action is
  still offered on the same targets. The foe's condition and the list do not count (`actionContext` in
  `mobile/app/book/model.ts`; [live action freshness](../system/book-ui.md#live-action-freshness) changes with it).
- **What the button shows:** the pressed look at once (`opacity.press`), then the move's name dries into the queue row
  (`motion.dry`). Normally both come within one frame or two.
- **If the save is not confirmed yet:** the disc keeps its pressed look with `aria-busy` until the answer comes. A press
  on another disc meanwhile is refused as today.
- **If the round closed the fight:** nothing happens.

## 4. The states

| State | What the page shows |
|--|--|
| Queue empty | The row keeps its height, draws nothing, takes no press and no focus |
| Queue with moves | "Guard, Strong blow", then Clear at the right; the whole row is one button |
| Queue full | Every move's disc is barred; a press says the owner's sentence for a full list. The row, the opener and Flee stay |
| Move cooling | The wedge, on a disc **that can still be pressed**: the engine lines it up, and it may be ready when its turn comes |
| Move barred (its own requirement fails) | The dim disc with no wedge; a press says the move's own reason |
| Move dropped by its round | Its reason is that round's first line, in `fg`; the name leaves the row |
| Player down | Stand in Flee's place; the discs as the engine says |
| No way out | Flee keeps its place as an unavailable card with its reason |
| Two foes alike; three or more | "Attack the other goblin"; "Attack another goblin", the next foe in the fight's own order |
| Foes of different names; no other foe left | "Attack the wolf", in the same order; the card's place stays, blank |
| Fight closed | The dock's parts go and its box stays, blank. Back to World, or Let go, stands in the **warning's** place, which never took a press |
| Player dead | The same, and the blank also takes the status line's height, which hides then. Without that Let go drops about 97 points, onto Flee's place |

- **The opener's list** opens over the log, from the dock's top upward, in its own scroll; the dock does not move. In it:
every move and untargeted word (the discs' own too, with their names), the bandage, then each foe's **Cast a spell
on…**. A press sends and closes it, as today. A round that comes while it is open does not close it.
- **The foe's states** (off balance, on guard) get no chip. Its round says it: "Your foe staggers, off balance."
- **The engine must tell two things more**, a small GameView change: how many moves may be lined up, on `CombatView`, only
  where the world has a move (slice 2b; today the Book cannot tell whether a world has moves); and `ends_at` and
  `duration` on a cooling move (slice 3b; today it comes as plainly available, so its disc looks ready).

## 5. An answer in one press

There is one already, without a second meaning: **leave the next round free.** With moves waiting it is Clear, then the
answer, 12 points apart.

| Looked at | Why not |
|--|--|
| An answer goes to the front of the list while a warning stands | The same disc means two things |
| Hold a disc to clear and answer | A second meaning, and no one finds it |
| The last press is always used first | One meaning, but a plan has to be entered backwards |
| A warning empties the list by itself | It takes the plan from the slow reader, who needs it most |

**Recommended: keep the two presses** and measure them in slice 6. If they are too many, the fourth row is the one to
try: it is an engine rule and moves no button.

## 6. The room page after a fight

The fight becomes **one entry** in the room's log, in the `AwayRecap` form: a dim italic heading that opens and closes.
The heading is the fight's own title, "You attack a goblin!", so no new word. Closed when the room page opens.

- **In it:** every line the room's log got from the opening to the last round, the folded ones, tips and room sounds
  too, in order, with the rounds' gaps.
- **Under it, as ordinary lines:** the closing receipt from the first death on ("A goblin is dead! R.I.P.", coins).
- **The log stays the full record** (owner, 2026-10-24), folded.
- **A flight or a death in another room** leaves the fight in the room it was in, as today. Its folded lines are then
  out of reach. Known limit; say if it matters.

## 7. Build (slice 3)

Most of it came with slice 1. The author sets a move on its action, under **Kind**, and the list's length with the
world's other fight settings.

| Where ([builder words](builder-words.md) gets the new ones) | Words |
|--|--|
| The list's length | "Moves that may wait at once" (built). Empty: the world has no moves |
| A move's own fields | "It strikes", "Swings", "Added to the chance to hit (%)", "Not again for (game seconds)" and the rest (built) |
| **Kind**, the choice | "a move in a fight" (today the engine's bare `move`) |
| What a move says in reading view | "The player lines it up in a fight, and a round uses it." (today it says that the player does it at a place in a room, which is wrong) |
| What the world says under fights | "The player can line up 3 moves.", the number being what opens the field |

## 8. Sizes

- **The largest text** (one and a half times): everything fits at 390 by 844 and at 375 by 667, with a pack and a
  warning standing. The log is the part that gives: 358 points and 181, about nine lines and four (two fewer on a phone
  with a notch). On the small phone a long round's first lines are above the fold. So the newest line is at the bottom,
  and the harm is in colour.
- **The queue row** cuts a long list with an ellipsis there; its accessible name has all of it.
- **A move's name** is best at most 12 letters: three longer ones do not fit the row at the standard size.
- **Landscape:** the app is locked to portrait (`mobile/app/app.json`). A wide window keeps the Book's column.

## 9. Screen reader

- **A round says, once and politely:** the reason of a dropped move, the harm, then the warning. "A goblin hits you."
  Nothing else. A round without any of these is silent; its lines are in the log.
- **The closing receipt** is read whole. **After a press** the queue row is read once: "Guard, Strong blow".
- **Order of focus:** log, warning, attack card, Flee, queue row, round buttons, opener.
- **Names:** a disc has its move's name, "Guard"; a cooling one adds its rounds left as its value, as today, and is not
  marked disabled. The queue row starts with its shown text: "Guard, Strong blow, Clear".

## Words for the owner

| Where | Working name |
|--|--|
| The queue row's end | Clear |
| Attack card, exactly two alike | Attack the other {foe} |
| Attack card, three or more alike | Attack another {foe} |
| A move pressed with a full list (`queue_full`, `~` today) | You have planned as far as you can. |
| The round buttons, for a screen reader (`LABEL.hotbar`, `~` today) | Moves |
| The opener, for a screen reader (`LABEL.hotbarOpener`, `~` today) | All moves |
| Slice 5 | The warnings |

## Tests

Each names its break; drop any that an existing test already fails for. 1 to 9 are slice 2, the rest slice 3.

1. A swing-count line is on the fight page, or is missing from the room's entry.
2. A foe's condition is told twice running on the page; or a changed one is folded.
3. A harm line is not in `danger`; or a miss is.
4. In a pack of two alike the card reads "Attack the goblin"; in three alike it does not turn to the next foe.
5. A second foe's arrival moves Flee or a round button (a story at 390, boxes before and after).
6. A press where Flee, the queue or a disc was leaves the page as the fight closes (a win; a death).
7. Stand pressed twice within 400 ms flees.
8. After a win the room page shows the rounds' lines, the opened entry misses one, or the live region reads it again.
9. In a world without moves a card is in a dock, a line is folded, or a queue row shows.
10. A disc drawn before a round, pressed after it, lines nothing up; or does anything once the fight has closed.
11. Clear leaves a move; or the empty row takes a press.
12. A cooling move has no wedge, or cannot be lined up.
13. With a full list a disc sends; or says nothing.
14. A move that becomes barred gives up its place, or the next one slides into it.
15. The opener's list moves the dock, or closes when a round comes.
16. A quiet round is announced; or harm is not.
17. At the largest text, 375 by 667, a part of the dock leaves the window or is under 44 high.
18. Build's reading view says that a move is done at a place in a room.

## Slices

| | What | Size |
|--|--|--|
| 2a | The round: the three marks, folding, `danger`, the announcement; the room's entry, for every world with fights | M |
| 2b | The dock: how many moves on `CombatView`, warning box, attack card, Flee and Stand, the opener's list with the bandage and spells, the close | M |
| 3a | The press fix in `actionContext` (small; may go first, since Flee and spells lose presses today too) | S |
| 3b | Six fixed places, the queue row, the cooling pair, the words | M |
| 3c | Build's three sentences | S |

Order: 3a, 2a, 2b, 3b, 3c. Until 3b the dock has no queue row, but its 44 points are kept. Later, 4 puts a
spell's name in the queue row, 5 fills the warning, 6 and 16 the last two rings.
