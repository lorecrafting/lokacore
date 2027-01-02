# Blind game 3: the example world, as a stranger

Phone size 390 by 844, real clock. One game hour is about one real minute.

## Running notes, first game (started 18:26 real, seven in the morning in the game)

- 0 min. Hob gives a reason in his first line: a mill burnt and nobody will say who was there. Low Wardle, south. A second person is named (Tam, ten and eleven) and a third (Nell).
- 2 min. Nell, Reeve. Helping the Reeve once halves Nell's bread price at once, and she says why. Good.
- 4 min. Tam comes to the mill at ten. He gives the reason for Withy End: fever, and nobody will carry to them.
- 5 min. Eleven: Tam whispers to Nell. Nell tells on the third press: the miller's lost son watched the fire.
- 7 min. Wat's letter: it lets his brother out of the toll cell.
- 8 min. Withy End at one.
- 9 to 16 min. Everybody in the village points at a different way into the hospice.
- 18 min. The sisters' book is given to Merrin by way of the rope and the rock. Day 1, before ten at night.
- 23 to 29 min (after the cure, same night and next morning). Slept by Hanne's fire beside Corm; lifted the key off his belt (his page, Look, iron key, Lift). The gate is empty at two; the key opens the wicket by walking north. Chapel lamp: a curse that goes when the lamp is set back. At six Corm had lost his key: new lines, "On the floor, was it". Later: "You've been in. Don't tell me how, I'd have to do something about it." The best thing in the game.
- The pot of things seen but not used: diver's draught and drain, sleep-root and the WATCH jug, herbs on the brazier, smoked perch, the whistle in the river, the night-flower and the font.

## Other ways into the hospice (second game, 18:55 to 19:16 real, 20 minutes, day one seven to eleven at night)

Done all the way to the court or the cellar:

1. Rope up the rock (first game). Idea: Hanne "It'll hold you"; the crack "would take a rope". Cost: one bucket drawn at the well. Gain: also the ward. Very easy.
2. Key off Corm's belt while he sleeps on Hanne's bench, after ten. Idea: his own "I'm in my bed by ten". Cost: waiting for night. Gain: the gate, and his best lines at six. Easy, but the press is hidden (see the key link).
3. Key off his belt while he sleeps on his feet by day. Idea: Hanne "every two or three hours she comes in here to get warm". Cost: a wait. Medium.
4. Talk him round. Idea: Ibb, Fenn "It goes easier after a dinner". Cost: three skills (feel a mood, plain tale, win over), one cooked perch, about twelve real minutes. Gain: he opens the wicket himself. Medium; the warmest. It failed when tried without the dinner.
5. Climb with bare hands. Idea: Quill. Cost: stealth to 2, then one lesson. Medium.
6. Swim the drain. Idea: Jory's fever talk, then Ibb "an otter's breath". Cost: three or four spoiled brews, a chill that takes 2 hp. Gain: brass whistle, an empty drain for good. Hard, and the best place in the village.
7. Smoke the gate with sleep-root on the brazier. Idea: the brazier says everybody at the gate will know about it. Cost: you lie there half an hour too; then he sleeps on till ten and the key is yours. Medium.
8. Hide in the reeds and walk in past Dagna, hidden. Idea: the refusal itself, "Come here already hidden". Needs the wicket to be open already. Medium.

Seen, not carried through: drugged ale (my jug was wasted by a bug, below); picking the wicket (failed once); a feast of three perch; giving Corm his whistle (wasted by the same bug); going past in some other way with Sela's rising river; shoulder or pick the press.
Dagna afterwards: "Somebody smoked the gate like a ham... Corm took it personally." A very good answer to what I did, but it was eight in the evening and Dagna was not there when it smoked, and she says she slept well in it.

Ten minutes with nothing new were not reached: the list was still growing at twenty. I stopped to have time for Low Wardle.

- Jug and whistle wasted: inventory > Give to > Corm hands over the thing and nothing happens. Talk > Give Corm his whistle and Talk > Offer the ale are the real ones. (066, 070)
- hp went from 20 to 18 while chilled, with no line on the page (067).
- Hidden, Dagna "looks straight past you" while she talks with me, and I stay hidden.

## The page gets heavy over an hour (asked for by the PM; measured 19:28 to 19:32 real)

- 19:29. Page open 63 minutes since its last load (games one and two and five hours of the third; Start over does not load the page again). Doing: third game, the Tollhouse, five in the afternoon, gale, windburnt (a status with a timer under the page).
- Before: one press shows its page after 75 ms (one sample). usedJSHeapSize 99 MB, 102 elements in the page, renderer 331 to 400 percent of a processor, 1.2 GB resident.
- Left untouched 20 seconds: still busy, YES (400 percent). So the cost is not the pressing.
- What it was doing while untouched: 4 second profile of the main thread, 58 percent garbage collection; also WebGL context calls (getExtension, getShaderParameter, loseContext). Browser counts 11271 DOM nodes alive against 102 in the page, and 360 MB of browser objects outside the script heap. getContext was called 17 times in 5 quiet seconds, last from `StaticWebGLRenderer.draw` on a 28 by 28 canvas, the size of a status icon.
- Reload: the game is back in 3.1 s at the same place and hour. One minute later, untouched: renderer 8 percent, usedJSHeapSize 65 MB, 89 elements, browser objects outside the script heap 20 MB. Resident memory read 4.2 GB at that moment, higher than before; not explained.
- Not separated: my tool reads the page's accessibility tree at every step, about a thousand times in that hour, which may add to the kept nodes. The same hour by hand, without a tool, was not measured. The load of the computer was 22 to 37 from other work too.
- Reads like: something drawn again and again for the status icons and not let go. A guess; the cause is not proved.

## Low Wardle, third game (from 19:16 real), day one

- What each step pointed at: Hob > Tam and Nell > Nell (pressed twice) "the miller's lost son watching it" > "stand at his lectern" > parish roll "returned, unknown, the week of the fire" > lectern: "the heir to the mill is back, and someone wanted the ledger burned" > Hob "Tell him who is home" > "Any one of them could be a miller", "It will be in Low Wardle before you are". There it stops: nobody in Low Wardle says a word of it, and nobody has a question about it. The last thing that points on is Hob.
- The mill ledger (tollhouse strongbox, lock picked on the first try, nobody minds) says "not lost", "the roll has him". Nobody can be shown it.
- Second thread: Wat's letter lets Hal out. "I'll come down for the moot". The lectern's second sum, "Think about the letter", stays shut after I know what it was for (Wat told me).
- Kind: tallies, letter brought. Unkind: village insulted to Bess, Reeve called a cheat on the green. Nell's price goes down, up, down, up, and she says why each time. The Reeve: "You said you'd take it, and you took it. I notice that."

## Playing badly in Withy End (same game, day one nine at night to three)

- Robbed Corm, hid, went in at midnight past sleeping Dagna, caught by the garden wire, picked the press without its key, and brought the book to a Merrin I had never met. All of it held. "Merrin starts to point at the small brass key, and then sees what is under your arm. 'Oh,' says Merrin." Poisoned: "Your breath is wrong".
- The sisters' book would not go in my hands: full of Low Wardle papers. The press took them. Good.
- Fell off the rock untrained: 4 hp, back on the shelf, still marked hidden. Too wet to climb again: says why.
- Reload in the hospice court: same place, same hour, still hidden, no loss.

- Page again at 19:42, five minutes after another reload, in play: 91 elements in the page but 4937 DOM nodes alive, browser objects 50 MB (20 MB at one minute), renderer 9 percent. It grows again.

## Low Wardle, night one

- Three in the morning: Nell bakes in the moot hall, the Reeve sits over his tallies with one candle, Bess has her shoes off, Tam sleeps under his cart, Hob sleeps with his cheek on the bar. Very good. Not one of them has a night word when I talk: Nell nods, Bess says "What'll it be?", the Warden "Gate's open".
- The Reeve, called a cheat to his face at eight, greets me at eight and at three with "You said you'd take it, and you took it. I notice that." The insult is only in Nell's price.
- Hob pointed at "any one of them". I looked at the shore, the cave, the drill yard and the fold for a man home from the sea. Nobody there says anything of it.

## Low Wardle, day two (third game)

- Lived: one full day, one night and the morning after, to nine. Not two nights as the brief asks.
- Tam next morning: "Wat's had a letter... he's told the horse". Wat: "I've read it again... better the second time". Nell: "I kept you one from the back of the oven".
- No moot and no Hal seen by nine on day two.

## Playing badly in Low Wardle (fourth game, 19:47 to 19:53, day one seven to eleven, rain)

- Took the letter before anyone asked. Works; the task starts at "You have the letter".
- Called the Reeve a cheat as a stranger. Nell: "You'll get no bread from me", and she will not talk at all. One round of tallies brings her back: "You can have bread. You'll pay what a stranger pays." So the mill thread is not lost. The Reeve remembers: "A cheat, you said... There's a stack here".
- Burnt Wat's letter, reloaded in the middle of the scene: back on the same line, nothing lost. Wat then says only "He's still in there. My brother. You had the paper in your hand." The Reeve: "I gave you a letter, and Wat has ashes." Hob: nothing new. Both lines are very strong.
- Rain, no coat: soaked, 2 hp. No sign of Tam at the mill when I looked between nine and ten, nor on the green or at the gate at eleven. Nell says why: "if it isn't raining". So the thread waits for a dry day. I did not wait for one.
- Leant on the Warden: he laughs; the same press again, at once, opens the gate. Free. After that the question who is in the toll cell is gone from his talk.
- Not tried: letting the letter run out; whether Nell tells of the burning on a dry day.

## Findings

Causes were looked for only after the last press (19:54). `W` is cartridges/toolbox_showcase.

### Clear bugs

1. **The burnt letter is still in your hands.** Shepherd's Hut. Burnt it twice, in two games, with and without a reload. Saw "curls to ash", then "a sealed letter" in the Inventory, and Wat "eyes the letter in your hand". Expected it gone. 089, 090, 091. Confuses. Cause: `W/areas/fell_road/dialogues/wat_letter.json:39` has no `hand_over` or step that removes it, nor has `W/reactions/letter_ash_after.json`.
2. **The page grows heavy in an hour.** Everywhere. Numbers above. Expected a quiet page to be idle. Breaks play on a phone if it does the same there, which was not measured. Lead, not proved: `mobile/app/book/StatusGlyph.tsx:17` makes a WebGL context for every draw of a status icon; in the Skia package `SkiaPictureView.web.js`, `draw()` (line 125) never deletes the surface it makes, while `makeImageSnapshot()` does. What asks for the repeated draws was not found.
3. **Give to > Corm swallows the whistle and the drugged jug.** Hospice gate. "You give a brass whistle to Corm." and nothing else; two ways in are spent. Talk > Give Corm his whistle is the real one. Expected the same answer from both, or no Give to. 066, 070. Breaks that way in. Cause: `W/areas/withy_end/items/corm_whistle.json` and `ale_jug.json` have no `"give_allowed": false`; `W/items/letter.json:13` has it.
4. **Hob's news of the heir reaches nobody.** "It will be in Low Wardle before you are." Nobody there says a word that day, that night or next morning. Expected one person to. 080, 082, 087. Confuses; the mystery ends here. Cause: `W/areas/hub/reactions/hob_spreads.json:9` only prints the line and adds 1 to standing; no Low Wardle conversation gives a line for `topic_heir_known` (`nell_talk.json:40` only uses it to hide a choice).
5. **"Think about the letter" says you were not told.** Church lectern, after Wat had told me what the letter was for. "Nobody has told you what it was for, or you have done this sum already." Expected the sum, or a refusal that is true. 083. Confuses. Cause: `W/areas/low_wardle/actions/think_letter.json:22` wants `topic_surety_known`, which only `dialogues/nell_ash.json` sets, after a burning. Who delivers the letter can never do it.
6. **Tam's fever goes on after the cure.** Day two, eight: "There's fever over the top, in Withy End, and nobody will carry to them." Expected him to have heard. No shot. Confuses. Cause: `W/areas/low_wardle/dialogues/tam_talk.json:36` has no condition.
7. **The key on Corm's belt opens Corm.** Pressing the `key` link opens his page, with Talk and Look only; the key is under Look. Expected the key. 040, 041. Confuses. Line: `W/text.json:1675`; why the link goes to him was not traced.
8. **Fell Top advises what I already wear.** "wrap a scarf round your face" with the scarf on; the straw hat too. 020. Confuses. Cause: `W/areas/fell_road/rooms/fell_top.json:41` and `:65` go by weather only.
9. **Small letter at the start of a line.** Drill yard: "a boar grunting from the north". 088-boar. Looks. `W/text.json:202`.

### Confuses, or a matter of taste

- hp fell 20 to 18 while chilled, windburnt and soaked and I saw no line. The lines exist (`narration.soaked.tick` and others), so they may have gone by while I was on another page. Not a proved bug.
- Dagna "looks straight past you" while she talks with me, and I stay hidden. Also hidden after falling in the river. Confuses.
- Corm falls asleep in the middle of a talk and the talk page does not say so. 038, 039. Confuses.
- A person's opening line comes back after every answer. 004, 039, 040. Taste; the dullest habit of the game.
- Nell: the same press works on the third try in one game, on the second in another, with no sign why. Confuses.
- The Cursed icon opens Character, which does not say what the curse does. 057, 058. Confuses.
- Journal Lore entries cannot be opened; the chronicle has "You take your leave. (9 times)". 079. Looks.
- Lines that speak as a system, not a place: "where everything in Low Wardle can be tried at once", "as she will every time", "or you have done this sum already", and Bess "turns to her next customer" with nobody there. Taste.
- Quill "mends by day" at two in the morning. Nobody awake at three has a night word when talked to. Taste.
- Forcing the hall cupboard in front of Bess, or picking the tollhouse strongbox, is noticed by nobody. Taste.
- "Reason with him" opens the toll gate with no words between you. Taste.
- After the cure "Half the beds are empty" within seconds. Taste.
- Dagna says she slept well in the smoke; she was not at the gate when it smoked. Confuses, slightly.
- Two hours of sleep gave back 1 hp; long waits are empty. Taste.

## Can anything be made impossible, or had for nothing?

- Impossible: I made nothing impossible for good, in either village. The whistle and the jug are the nearest.
- For nothing: the Warden gives way on the second identical press; one rope makes the hospice easy; one round of tallies buys back any insult.

## How this was played

- One browser, 390 by 844, four games, 18:26 to 19:53. The computer's load was often far over 8, from other work.
- At the first start my server used the default port 19007 (and 19008) for about a minute before I moved it to 19047. Nobody else was on it.
- Row 1 of saywhy.md was written three presses late, and says so.
