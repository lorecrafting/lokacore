# Blind playtest: Withy End (PR #1044, head fc6cbf0ce)

390 by 844, no dev mode, a fresh browser profile. Times are wall-clock at a tester's pace (scripted taps, screenshots looked at).

## Game 1, as it happened

Start 03:33:16.

- **Finding the way.** Problem: nobody at the inn says "Withy End". The inn signpost lists every road and place but not this village. Hob has no Talk. I read
  the Low Wardle sign, tried Nell, the Reeve, the Warden, Tam ("tells all of it", no Talk), church, moot hall, the shore, then the Fell Gate. Its sign ends
  "Over the top and down the far side, Withy End has a fever, a shut ruin and somebody at the gate." 2.5 minutes, 9 rooms. Took a cloak.
- **The green.** Notice: fever, go to Merrin, Corm is at the gate. Clear at once. The well in the text cannot be touched.
- **Hanne's hearth.** She tells me who sleeps when, about light for "that cellar" and about a rope for "the rock" BEFORE anyone has told me there is a cellar or
  something to fetch. I have three solutions and no problem yet. Dagna left while I was talking to Hanne.
- **The sickroom.** Merrin: the sisters' book of cures, hospice cellar, in the press; the small brass key. "I'd ask you not to fall off anything." Accepted about five minutes in.
  Jory: "There was a stair", to somebody else. I note it as a hint at a way in that no one else knows.
- **The ford.** Walking through made me wet for nine minutes. I connect that with "wet hands and no rope": climbing now would be a bad idea.
- **Quill** (reeds): a wire in the garden with a smear "you wouldn't like", a jar in the press for it; "a lock talks"; "a man asleep never yet missed a key"; the cellar is black.
  Learned to keep out of sight, free.
- **Corm at the gate.** Honest first. I expect Merrin's key to change his mind. It does not, but he looks at it for a while and says "I'm in my bed by ten."
  Why: he has orders, and he is telling me when. Best line so far.
- **Plans I can see from the page so far:** the rope and the rock; the key off Corm while he sleeps; picking the lock; hiding in the firewood; whatever Jory means by a stair.
- **Step: the rope.** Problem: get past a wall without hurting Corm's feelings or the law. I will fetch the rope from Tidewater and climb with DRY hands.
  I expect it to work, by day, and the wet to matter.
- **The climb.** 4 rooms over the fell, 3 to the cliff top, back again. I asked Dagna on the way: gate empty from two till six. At the rock: "Climb by a rope" works first time,
  although I was WET from the ford, so the lesson about wet hands did not matter. The line says I walk up and then "Coming down, you look where your feet go", and I am still
  standing on the ledge; north is now open. I could not say from the words whether I was up or down.
- **The ward, the garden.** Went to look at the garden although Quill had told me of the wire: poisoned, two hours. My own fault, and I knew why, which felt fair.
- **The cellar.** Lit the rush, key in the press, book, jar. Ate the jar: cured ("It is bitter all the way down, and then it is not").
- **Merrin.** Book handed over 10.5 minutes after the first page (03:43:44). "It was the water." Half the beds empty at that same moment, same morning, Day 1.
- **After.** Green, Hanne, Jory and the sickroom change; the notice board still says FEVER, Nine houses; Corm, Dagna and Quill say not one word about it. 0 xp, nothing in the hand.

## Findings as they came
- F1 **"Read the signpost the sisters' book"** (button on the book, in the hand). Breaks the spell at the very object of the quest. shots/31. Clear bug, confuses.
- F2 **The key still hangs from sleeping Corm's belt after I lifted it** (Hanne's hearth, room line). His own card does change ("finding nothing there"). shots/47. Clear bug, confuses.
- F3 **Corm asleep "keeps one thumb on the key at his belt", later "His thumb keeps going to his belt"** while he snores. Card text is for a waking man. Looks.
- F4 **Lifting the key hides behind "Look".** Corm's card has Talk, Look, Leave; only Look, then the key, then Lift. Everyone tells me to take the key and the card does not offer it.
  Confuses, matter of taste (the discovery is pleasant once made).
- F5 **Notice board unchanged after the cure**, and Corm, Dagna, Quill have no word for it. Confuses.
- F6 **Rope and wet hands.** Wet made no difference with the rope; the climb line ends with me coming down while the page leaves me at the foot.
- F7 **Names with a tail read badly in lines**: "Hanne, whose house it is says to you", "Corm, who keeps the gate leaves." No closing comma. shots/11. Looks, everywhere in the area.
- F8 **Greeting repeated** in the room log each time the talk opens or a topic returns ("Sit," twice within five lines). shots/11. Looks.
- F9 **Inn signpost says nothing of Withy End**; the only pointer is the last sentence of the Fell Road sign. Confuses for two or three minutes.
- F10 **"Take" on the press with no object**, then "It's too heavy to carry." shots/28. Looks.
- F11 **First slip at the lock did not teach the knack.** Skills says "the first slip teaches the knack"; I slipped, later succeeded, and it still says "Pick locks, not learned". Clear bug unless the words are wrong.

## Side paths tried in game 1 after the cure
- Told Quill the gate is empty two till six: learned Find the way free; used it on the stones: dry crossing from then on. Felt like a real gain.
- Hid in the reeds: "looks straight past you" at the gate is the best moment so far. Picked the lock in front of Corm: shriek, he turns round. Hiding now refused:
  "Not with someone looking straight at you." Picking refused: "You want a shut lock, and nobody looking." Went to the ford, hid in the reeds, came back, opened it at once. In daylight, at no cost.
- 22:00 came about 18 minutes after the start. Corm goes, Dagna comes. Corm sleeps on Hanne's bench. Lifted his key "unseen", no hiding needed.
- F12 **Corm wide awake, "watching you", and I lift his key "unseen"** from in front of him, in daylight, not hidden (Corm, Look, key, Lift). shots/51. This makes the night, the bench and
  everyone's hints about a sleeping man pointless. To be repeated in a fresh game. Breaks play (balance), clear bug.
- F13 **Holding the key, in front of Corm: "The door to the north is closed."** Nothing says it is Corm who stops me, nothing says the key needs him not looking; the wicket's card
  still offers only Pick. Hidden, with the key, the same step north says "You open the wicket." I could not say why until I tried it. shots/52. Confuses.
- F14 **After "Give Corm his key" his card still says his thumb finds nothing there**, while Look shows he carries the key. Clear bug, looks.
- F15 The hold-the-map caption "north, closed" prints over the HP line. shots/53. Looks.
- Consequences that landed: "You both look at the ground for a while." "On the floor, was it." "Wind, I expect." These are the funniest and best lines of the area.
- Dagna leaves at two on the dot and the page says "Nobody is keeping the gate"; the brazier burns down. Lovely.
- 24 game hours are about 29 real minutes. Nothing I found makes time go faster; from the start (about seven) to ten at night is 18 real minutes of doing nothing.

## Game 2 (badly, out of order): 4.7 minutes, never asked Merrin first
- Lifting awake Corm's key on first meeting: "You lift it, and someone sees." I AM WANTED and STILL HOLD THE KEY. Corm then "is feeling along his belt", asks nothing, lets me
  "Help him look". He saw me do it. shots/55. So F12 is: the theft always pays; being caught costs a word on the character page that nobody in Withy End ever mentions.
- No skill learned: hid in the reeds (worked first time, every time so far), walked to the gate, "You open the wicket". In the court less than two minutes after Start over.
- Prodded the grass: poisoned (two hours). Poison ran out by itself after about 4 hp. The jar is worth little. F16 "a sweet, wrong smell on your own breath" is printed at every step, lower case. Looks.
- Cellar without a light: "Black, dry and very quiet. Your hand finds the edge of something big" and nothing to tap. Clear, good.
- No brass key: shoulder to the doors works at once, costs the jar. F17 afterwards the doors' card still says thin old boards, "Put your shoulder to the doors", and I can "close the press doors" that are stove in. Clear bug, looks.
- Out by the window: "You arrive." F18 no direction, and from the ledge north does nothing and says nothing. Looks.
- **Climbing with bare hands, no skill, dry: always up, at 4 hp.** That opens the way for good. It is the shortest way of all: ford, ledge, one tap. F19, balance, matter of taste.
- Brought the book before accepting: Merrin does not see it under my arm until I say I will fetch it; then "Oh," says Merrin. Handled, and funny.
- Merrin, a healer, says nothing of me standing there bleeding, 12 of 20.

## Game 3 (wet hands, patience, skills)
- Wet hands on the rock: refused, "Not with wet hands, not when you are this hurt, and not when you know the way." F20 three reasons in one breath and I am only one of them:
  I was wet, not hurt, and did not know the way. Confuses. shots/61. Ten real seconds later I was dry and up, 4 hp poorer.
- Reload in the middle: everything kept.
- "Say you can do nothing": "Then mind the stair", and the offer stays open. Good.
- Find the way needs no lesson: two free tries at the stones, two at the path. Quill's lesson (paid for with news) changes nothing I can feel. Same for hiding: it worked before the lesson every time.
- The gate's lock: first try shrieks, second opens, in both games.
- Saw the wire ("You will step over it now"), then prodded it: it "closes on you, quick as a fish" all the same. F21 the words of the blind prod after I have seen the wire.
- Corm says Merrin is "not the one who gives" his orders. I walked to the Reeve to find who is: no such talk. F22 a line that sends one away for nothing. Taste.
- Night: waited 13 real minutes on Hanne's floor (sleeping does not make time pass faster; nothing to do). Corm came at ten, already asleep as he "arrives". Lifted the key, not hidden.
- Dagna awake, wicket already open (I had picked it by day): F23 **"The way north is not allowed."** System words; nothing says it is Dagna. shots/64. Clear bug, confuses.
- Midnight, chin on her chest: walked past her, no roll, no noise, no cost. Same on the way back.
- Put the key back on sleeping Corm through "Give to...": works, and is the nicest thing I found by myself.
- F24 Merrin shouts "over the stair: Hanne!" while Hanne sits at Jory's bed in the same room (after ten at night). Clear bug, looks.

## Games 4 to 9 (short, one question each)
- Unskilled hand climb: "near the top your foot goes", 4 hp, 4 of 4 (games 2, 3, 4, and always up). After Quill's climbing lesson: clean, 2 of 2. This lesson I felt.
- "Soaked by rain" does not count as wet hands: climbed at once in the rain (game 4). F26, confuses.
- Hiding can fail: "a duck goes up shouting." Best small line.
- Lift from awake Corm, unskilled and in plain sight: seen 4 of 4, key kept 4 of 4. With stealth 2: unseen 2 of 2 (once hidden, once standing in front of him).
- "Wanted": nobody in Withy End, nor the Warden in Low Wardle, says or does anything about it.
- The first slip at the gate's lock leaves "Pick locks, not learned. ... the first slip teaches the knack" in two games. shots/68. F11 holds.

(Play ended here; design and source read only after this line.)

## Added after play

- F25 (seen in play, left out above): a wicket picked by day stands open all day beside Corm, who says next morning "I shut it at ten and it was open at six". Confuses.
- **F11 corrected.** The slip does teach: it raises the count, which is why the second try opened every time. Only the Skills page is wrong, still saying "not learned". Clear bug in the page.

### Ways in and through

| Way | Where I got the idea | Cost | Gain | How hard to find |
|---|---|---|---|---|
| Rope up the ledge | Hanne, the rock's card | the fell there and back, about 14 rooms | lasting way in, no damage | easy, long |
| Bare hands up the ledge | the rock's card | 4 hp, dry hands | lasting way in, one tap | easiest of all |
| Trained climb | Quill | one talk, after Stealth | no damage | easy |
| Hide, pick the wicket | Quill, the lock's card | one shriek, one walk back | the gate by day | middling |
| Key from Corm awake | Quill and Hanne (who mean asleep) | "wanted", without effect | the gate in under 2 minutes | hidden behind Look, then one tap |
| Key from Corm asleep | Hanne, Quill, Corm himself | 13 to 18 real minutes of waiting | the gate, past sleeping Dagna | told plainly, long |
| Empty gate, two till six | Dagna | longer waiting | the gate; still needs key or pick | told plainly; seen, not entered |
| Press: brass key | Merrin | none | book and jar | given |
| Press: shoulder | the doors' card | the jar | book | easy |
| Press: pick | the lock's card | one slip, not retried | not seen | easy |

### Listed in the design, not found or not completed
- Hiding behind the firewood at the gate: tried, refused because Corm was looking. The refusal says so; the card could hint that it works when nobody looks.
- Picking the press to the end: slipped once and used the key. A page saying the slip had taught me something would have sent me back.
- A failed pick waking Dagna: never tried. Nothing on the page warns that noise matters at night.
- Disarming the snare safely: prodded twice, caught twice. Nothing said that a second try, or a skill, would do better.
- Wet shoulder refusing the press; the brazier: not met. Arriving by the ledge with dry hands, one never learns of either.
- Jory's "There was a stair" promises a way that is not built, as far as I found.

### Causes (paths under cartridges/toolbox_showcase unless stated)
- F1: areas/withy_end/items/sisters_book.json:15 borrows `actions.read_sign`, worded "Read the signpost" at text.json:48.
- F2: text.json:1510 names the key always; areas/withy_end/npcs/corm.json:29 has no variant for the key gone.
- F3, F14: corm.json:45 asks only whether the key was ever `stolen`, never who holds it or whether he sleeps; nothing clears that fact (only theft may write it, kernel/ts/src/mechanics/fact.ts:159).
- F11: mobile/app/book/skills.tsx:107 prints "not learned" from `acquired`; practice raises the level without it (kernel/ts/src/mechanics/skill_level.ts:25).
- F12 (works as built, so a design question): kernel/ts/src/mechanics/containment/theft.ts, a seen theft still moves the item and only emits the notice; neither hiding nor facing him is read.
- F13: mobile/app/book/words.ts:125 prints the door's state; areas/withy_end/barriers/withy_wicket.json has no reason of its own.
- F17: areas/withy_end/rooms/hospice_cellar.json:19 has no forced variant; the button's policy, actions/force_press.json:13, asks only that the doors are locked. Why it still showed on open doors I did not trace.
- F18: areas/withy_end/rooms/withy_ledge.json:13 hides the north exit until the rock is climbed, also from somebody who came down it, so the arrival line has no direction.
- F20: text.json:1735, one reason for three conditions.
- F21: text.json:1201, one failure line whether or not the wire was seen.
- F23: mobile/app/book/model.ts:173 with words.ts:102; the traverse lock in areas/withy_end/rooms/hospice_gate.json:11 carries no message.
- F24: text.json:1295, one line for day and night.
- F25: areas/withy_end/reactions/corm_finds_it_open.json:2 fires only when Corm enters the gate.
- F26: only crossing the ford applies `wet` (areas/withy_end/reactions/ford_wets.json); rain is a separate condition.

### Clear bugs, ranked
1. F23 and F13: the gate never says that it is the watcher who stops you (confuses, at the heart of the area).
2. F2 and F14: the key is on Corm's belt when I hold it, and gone when he has it (confuses).
3. F11: the Skills page denies what the slip taught (confuses).
4. F1: "Read the signpost the sisters' book" (confuses).
5. F17: broken doors can be shouldered and closed (looks).
6. F21, F24, F18: lines that do not fit the moment (looks).
Largest question of taste or balance: F12 and F19.

### Best and dullest
- Best: giving the key back ("On the floor, was it"); walking hidden up to Corm, then the lock shrieking and him turning; the gate empty after two with the brazier burnt down.
- Dullest: waiting for ten at night; the fell twice for the rope; repeated greetings and the sweet smell at every step.

### Is it a place?
Yes. People keep hours, speak of each other, and the green and sickroom change after the cure. What breaks it: the board still says FEVER, and Corm, Dagna and Quill never mention the cure.

### Lessons
Climbing was felt (4 hp against none). Hiding and finding worked as well before the lesson. I wanted Climb next, because Quill dangles it.

### Not checked
Death; the climb refused under 5 hp; a failed pick by sleeping Dagna; entering between two and six; food; larger text; dark page; a real phone; sound; real touch (a mouse drag was used). 13 of about 68 screenshots were looked at as pictures, the rest judged from page text. Later commits on the PR were not played.
