# Coming back, after death, the hour, and a plan

Design for loka-x6t.46, loka-dsq9y.3, .4 and .6, from the [experience audit](../rnd/experience-audit-2027-01-01.md)
(findings 3, 6, 7, 8, 13 and idea 1) and the
[owner's answers](../decisions/owner-decision-experience-and-fights-2027-01-01.md). Built: parts 1 and 2; part 3's hour and Contents. Words in
[brackets] are placeholders: the owner writes them ([the list](#words-for-the-owner)).

| Part | Size | Needs | Engine or compiler change |
|--|--|--|--|
| [1. The reopen card](#1-the-reopen-card) | M | nothing | `used_when` on a topic |
| [2. After death](#2-after-death) | M | nothing | the worn list on a body, a wider `recover_corpse`, one binding, one view mark |
| [3. Load, hour, Contents](#3-load-hour-contents) | S | nothing | one view field, for load only |
| [4. A plan with an hour](#4-a-plan-with-an-hour) | M | part 1 | `hours` on a topic, minutes in the view |

Order: 3, 1, 2, 4. No new token, page, component or [anatomy](../system/book-ui.md#room-page-anatomy) part. Ink is the
palette's, so light and dark differ only by it; every part grows with the Reading size.

## 1. The reopen card

**Template:** Room. **Patterns:** every line logs; no filler lines; label-in-name; announcements.

It is the [away recap](../system/book-ui.md#away-recap), the one collapsible entry the room page already allows, with up
to two lines under its heading. Most of "where was I" is on the page today: the room's title, the running head (the first
open quest's stage) and the last receipt's lines (`restoredLogs`, `mobile/app/book/logs.ts`). Two things are missing: the
other open quests, and what was heard and not used. Also, no entry is made when nothing was told (`away.log.length > 0`,
`settle`, `mobile/app/book/recap.ts`), which is the audit's case.

| Line | Look | Drawn from | When |
|--|--|--|--|
| While you were away, show | as today: folded, a tap opens it | lines told during the absence | at least one was told |
| The bounty is still open. | narrated event (`type.log`, italic, `fg`) | titles of `journal` quests `active` or `objectives_complete`, without the one in the running head | at least one |
| The rock and Ibb's flower are on your mind. | the same | labels of open hooks (below) | at least one |

Each list names three at most, in the view's order, then "and N more"; the Journal has them all. Only the newest entry of a room's log shows them. So the entry is two
short lines and a heading, however long the absence.

**When.** Where a recap can come today: the settlement spanned `recap_after` (`settle`), 29 real minutes in the showcase.
The test for told lines now decides only the heading. With no line to draw there is no entry.

| State | What the player gets |
|--|--|
| Short absence, or a world without `recap_after` | as today: lines in order, no entry |
| Nothing told | the two lines without the heading |
| Nothing told, nothing open | nothing |
| Away beyond the cap (one game day) | the same entry; the skipped hours told nothing and it does not say so |
| A second absence before any other line | the same entry: told lines added, the two lines replaced |
| A press while time catches up; a death or room change during it; lying dead | no entry, as today |
| Reopened on another page, in a conversation or a fight | the entry waits in the room's log |

**It closes** as any log line does: the heading folds, and the entry goes with the room's log when the room changes. No
button and nothing stored. Reopened after a short absence, it is gone; the Journal still has both lists.

**Hooks: what I know and have not used.** A topic is known while its player fact is true (`knownTopics`,
`kernel/ts/src/mechanics/topics/shared.ts`) and nothing marks it used. Setting the fact to false would be wrong: reading
the same book grants it again, and a deduction that needs it is lost. Some topics are badges and are never "used".

- Smallest change: an optional `used_when` condition on a topic. Only a topic that has one is a **hook**. The view marks
  it `open: true` while known and not used, and leaves it out of `topics` once used. Facts and deductions do not change;
  its Ask about card goes too. Nothing is saved.
- Content: each hook line grants one topic and names what uses it up. A topic without `used_when` stays in Lore for good
  and never comes to the card.

**Largest text, 375 by 667** (mock): heading and two lines take about 160. The log follows to its end, so they show when
the page opens. **Screen reader:** the live region reads the heading if there is one, then the two lines, once.

**Build:** a topic's page gets one pencil, `Used when`. The card has none: its lines are quest titles and topic names,
each with its own pencil.

**Tests, by the break:** a long absence with nothing told gives no entry; the running head's quest is named twice; a used
hook is still named; a badge is named; a second absence draws the lists twice; a fourth name is dropped without "more".

## 2. After death

**Template:** Item detail (the body's page). **Patterns:** every action sits on an item page; after an action you stay;
refusals are plain prose; card labels from `LABEL`.

**Where the body lies.** The cartridge's waking line (`world.death.narration.woke`) may use `{place}`, the title of the
body's room. Today it is sent without bindings (`woke`, `kernel/ts/src/mechanics/death/lines.ts`; `runWake`, `job.ts`).
The `wake` job carries `corpse_id`, as the `decay` job does. The compiler refuses `{place}` where the body decays before
the waking. It is the waking line, not one of the revival's: those are played by the page and are in no record. The line
stays in the log until the room changes, then in the Chronicle.

**One card on one's own body.** First on its page, above Look inside: **[Take everything back]**.

- It is the built command `recover_corpse` (`mechanics/containment/recovery.ts`): one press, one receipt, everything held
  by one's own body. Today only the shrine offers it, for a body under deep water. It gains a second case: the body lies
  in this room. The shrine's case is unchanged.
- The view marks the body `own: true` (the state knows: `origin.owner_id`). The Book never guesses it from a name.
- **What was worn is not recorded today:** `transferRoots` (`death/sequence.ts`) moves held and worn things alike. The
  body's `origin` gains `worn`, the ids taken from slots. Without it a spare sword could be put on for the real one.
- Order: worn things first, each put on by Wear's own rule, then held things, each while it fits the carrying limit.
- One line in the log and on the page, not one per thing.

| State | What happens |
|--|--|
| All fits | all taken, the worn put on: [all back]. The page stays, without the card and Look inside |
| Too much, because of things picked up since | what fits is taken; the rest stays on the body: [some left]. The card stays |
| Nothing fits | the card is [unavailable](../system/book-ui.md#unavailable-actions): "That's more than you can carry." |
| A place on the body is taken | what is worn now stays on; the old thing is taken in hand |
| A worn thing is cursed | taken in hand, not put on: one press must not bind a curse again |
| A thing is gone | the rest is taken; nothing is said of what is not there |
| The body is empty, or things are kept at death | no card |
| The body has decayed | its things lie in the room, each with its own Take (`runDecay`) |
| Two bodies | each has its own card |
| Another's body, an animal's | no card; Take as the [record](../decisions/owner-decision-corpse-loot-take-detail-2026-10-06.md) says |

The limit counts the affects of what has just been put on: otherwise a thing that gives strength leaves other things
behind. Look inside and each Take stay, for a player who wants one thing.

**A number to change in the showcase** (done; it is 180000): `player_corpse_decay` was 90000 and `wake_after` 3600, so 86400 was left at the
waking: exactly the one game day an absence can credit. Waking and then closing the book for the night scatters
everything. Recommended: 180000 or more.

**Largest text:** the card is an `ActionCard` and wraps. **Screen reader:** the card's words, then the one line.

**Build:** the waking line has its field (`As they wake`); its page says `{place}` is the room where the body lies. The
card and its two lines are the Book's words, so they have no pencil.

**Tests, by the break:** a held spare is put on for the worn one; a ring worn since is pushed off; a curse comes back on;
the limit is ignored; a thing that did not fit is in neither place; the card shows on another's body; the waking line
names the shrine.

## 3. Load, hour, Contents

All three fit a place the Book has. None touches the scrolling World page, so there is no question of anatomy.

**How loaded I am: the first line of Inventory,** a `Note` above Held. **Template:** Sections.

- The view carries no load. The engine has both numbers (`load`, `ceiling`, `mechanics/containment/shared.ts`).
- Smallest change: `world.carry.bands`, a list of `{at_percent, text}` like `world.bands`, and the view field `load`, the
  text of the highest band reached. The first must be at 0. The player sees words and never grams.
- States: one line for each band; no line in a world without bands; the line changes at once after a Take or a Drop.
- The refusal is right already: `over_load` says "That's more than you can carry." and `too_heavy` "It's too heavy to
  carry." (`mobile/app/book/words.ts:119`). It shows when the grey card is pressed.
- **Build:** one pencil for each band's words, on the world's Carrying settings.

**The hour: in the status line, before the weather.** `☾ ten, frost · standing`. The status line sits outside the
scrolling page. Today the hour is only in the glyph's name for a screen reader (`calendarLine`,
`mobile/app/book/Status.tsx`).

- One word, `one` to `twelve`, from `calendar_status.hour`, as people say it ("in my bed by ten"). The glyph tells
  morning from night: in the showcase no hour has the same glyph twice a day. No minutes and no "o'clock".
- No weather: `☾ ten`. No calendar: as today. A world whose day is not 24 hours would read wrongly; of the cartridges
  only small test ones have such days.
- **Width** (mock, real fonts, longest usual words): 300 of 390 at Standard. At the largest text on 375 the first line is
  185 and the pools' line 240, on the two lines it has today. The height does not change.
- **Screen reader:** the glyph's name already says the hour; no announcement when it changes.
- **Build:** nothing; the twelve words are the Book's.

**Contents within a thumb's reach.** The title stays at the top; the six lines move to the bottom of the page, just above
Back to World. Only the free space moves: the scroll content fills the page and the list takes `marginTop: 'auto'`. Order,
rows and reading order stay. At the largest text on the small phone the page is full and scrolls as today. It stays in the
scroll, not in the fixed foot, where six tall rows could be cut off.

**Tests, by the break:** the load word follows the thing and not the whole load; worn things are not counted; hour 0 reads
"zero", or 22 "twenty-two"; the last Contents line cannot be reached at the largest text.

## 4. A plan with an hour

**First check: can the page count real minutes today? No.**

- The Journal shows a quest's `remaining` (`journal.tsx`, `timeLeft`), but that is game time
  (`kernel/ts/src/view/quest_journal.ts`, `remaining`). The showcase's letter reads "17h left" and has 20 real minutes.
- The view has no rate, on purpose, so the Book cannot convert. The engine can: `hint`, in the same file, already counts
  real minutes by the rate.
- A quest deadline is the wrong form: it runs once from a start, knows no hour of the day, and ends the quest. "In my bed
  by ten" is true every night.

**Smallest engine change.** A topic (part 1's hook) may have `hours: {from, to}`, read as the `time_window` condition
reads them, over midnight too. For an open hook with hours the view adds `plan: {now, minutes}`: real minutes, rounded
up, until the hours begin or, when `now`, until they end. Worked out at each view; no job, event or saved row. The
compiler refuses `hours` without a calendar and a rate, without `used_when`, or with `from` equal to `to`.

**Template:** none new. The running head gets a second line, and Lore a note under the topic.

| State | Running head, under the objective | Journal, Lore |
|--|--|--|
| Not yet | `[The gate stands empty] · in 12 min` | the same minutes, as a `Note` under its name |
| Near | `… · in 1 min`, until it begins | the same |
| Now | `… · now, 4 min`, in `warning` ink | the same words |
| Missed | counts to the next night: `… · in 24 min`. Nothing scolds | the same |
| Kept (`used_when` holds) | gone | gone |
| Several plans | only the one that changes soonest, beginning or ending; then key order | every one |
| No quest, one plan | the plan line alone | |

- The head shows it from the moment it is heard: the player must see "12 min" to know to put the phone away. It is on
  every page that has the head, so not in a dream, in the spirit state or in the Journal.
- **Withy End's two:** Corm in his bed, 22 to 6; the gate with nobody, 2 to 6 (Dagna's and Sela's lines say so). At ten
  the first is open and the head turns to the second, which begins sooner than the first ends. Both are used once the
  player has the sisters' book. The second lasts 4.8 real minutes, a hard appointment: watch this in the trial.
- **Somebody who was kept waiting** says so in their own words, with conditions that exist. The Book adds nothing.

**With the app closed.** No notification.

| Away | On return |
|--|--|
| Less than a game day (29 min) | the minutes really passed: nearer, now, or missed and counting again |
| More | time stopped after one game day, so it is the same hour as when the player left and the plan is as far off as then |

So nobody finds a plan spoiled by a day away. The reopen card does not repeat the plan in the head; another plan is named
on the card ("is on your mind") as any hook.

**Largest text, 375 by 667** (mock): a long objective takes four lines and the plan one, before the title. So a plan's
name is about three words. **Screen reader:** the line is plain text and is not read as it counts. When a plan
becomes `now`, the live region says it once.

**Build:** a topic's page gets a second pencil, `Hours`, which says both ends and the real minutes they last. The plan's
name is the topic's name and has its pencil.

**Tests, by the break:** minutes counted in game time; 22 to 6 closed at one in the morning; a plan at its last second
reads "in 0 min"; a missed plan vanishes; an absence over a day moves the hour; the open plan hides the one about to
begin.

**Found, not part of this:** "17h left" on a quest, and the time left of conditions, are game hours that read as real
ones. The same conversion would mend them.

## Answered by the owner

2027-01-01, both as recommended:

1. Taking your own things back never puts you over the carrying limit. What does not fit stays on the body and the line
   says so.
2. In the Withy End trial the head shows a plan all the time, one plan at most. The trial tells whether it tires.

## Words for the owner

| Working name | Where |
|--|--|
| "The sisters' book is still open." | reopen card, one quest |
| "The sisters' book and The heir are still open." | reopen card, several quests |
| "A, B, C and 2 more are still open." | reopen card, past three names |
| "The heir is on your mind." (several: are) | reopen card, hooks |
| take everything back | the card on one's own body |
| all back; some left | the line after it: two |
| the waking line, with `{place}` | showcase: replaces or follows `death.woke` |
| load bands | Inventory: three or four short lines, from light to full |
| in N min; now, N min | the plan's count |
| plan names | Withy End: two topics, three words each |
| hook names | one for each hook line |

"While you were away" is still open (loka-x6t.14). The hours are `one` to `twelve`.
