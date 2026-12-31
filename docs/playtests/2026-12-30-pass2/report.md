# Blind playtest 2026-12-30 (loka-6m18z)

Head c880d179c, cartridge toolbox_showcase, web Book at 390 by 844, no ?dev=1.
Raw notes first (written while playing); the classified list comes at the end.

## Raw notes
- Inn: signpost names 7 districts: Fell Road N, Tidewater Steps E, Low Wardle S, Drill Yard W, Holding (through Fell gate, west), Undercroft (down), Loft (up). Promises listed there to test.
- Inn/Hob: his page has one button, Look; it shows the very same sentence already on the page, and the button becomes Close. No talk, no trade. Dull; Look is a no-op. (shot 003)
- Inn mini-map: compass shows four dots; up (loft) and down (cellar) exist in page text ("down", "up") but I see no mark for them on the compass at rest (shot 001/005). Check how to go up/down.
- Contents page: rows 28 px apart, each tap target 44 px tall, so targets overlap (shot 006). Looks/tap risk.
- Character page: stats in raw alphabetical dump, mixed case: ALERTNESS, CHA, DEX, STR in capitals, then ash, hp, ma, mv, pennies, xp lower-case (shot 007-character). "hp 10 / 10, ready": "ready" unexplained. Looks.
- Skills page lists a spell "mend, cast" from the start, before any wizard taught it (shot 007-skills).
- Settings: no light/dark choice (follows system?). To check with emulation.
- Inn: cast mend at full hp 10/10: it costs 1 ma and prints "You speak the word of mending, and the cut along your arm draws closed." There is no cut. Misleading line + mana spent for nothing (shot 008).
- Inn: gave the loaf to Hob ("You give a loaf to Hob, the innkeeper."): Hob says nothing, loaf gone. No reaction to a gift. Dull.
- Clock: 07:02 -> 08:00 while I read menu pages for about a minute; mend seems to have taken most of an hour? (07:02 before, 08:00 right after casting). Unexplained time jump - check.
- Position button cycles standing > sitting > resting > sleeping > standing. Walking while resting: "You are not standing." shown above the map (good, says why). After standing up the hidden text "You are not standing." was still in the page text next to the map (stale refusal label?) - check visually.
- Map page: the whole map is a 150 px cluster in the top-left corner of an empty page (shot 014); up and down are drawn as unlabelled diagonals (NE = up, SE = down); node tap targets 44 px on a 32 px pitch overlap. Tapping a node only names it ("Unexplored"), does not say which way it is.
- Reload at inn while sitting: same room, position, ma kept. Scrollback is cut to the last line. OK.
- Hold map: up/down circles appear right of the compass with labels; "down" label sits right on top of the status line (shot 016). Looks.
- Loft room text: "a hearth smokes in the corner"; hearth page: "A cold hearth, grey with ash." Contradiction.
- Loft: after "Learn the word lux" the Skills page Spells list still shows only mend (shot 021). lux is only reachable through the lantern's page ("Cast a spell…"). Confusing: where did my new word go?
- Loft: lantern "with no wick: it burns on a word"; slate says lux lights it for 2 mana + ash. But the lantern page has a plain "Ignite the lantern" button that lit it at once, free, no word, no ash ("The lantern kindles.") (shot 024). The promise of lux is undercut; the spell is pointless. Also "Full of fuel" on a lantern that has no wick and burns on a word.
- Lux without ash: "Lux / You can't do that—need 1 ash." inline under the button (shot 026). Clear refusal. Good. Casting lux from a room: Leave > status line > Inventory > lantern > Cast a spell… > Lux = 6 taps.
- Clock: idle about 1 game minute per 20 s; but several actions (mend, lux, lying down to sleep, taking the errand) each landed on the next full hour (07:02>08:00, 08:02>09:00, 09:02>10:01, 10:03>11:00). Nothing says time passed. SILENT? check cause.
- Loft: once the room's log is long the page scrolls to the newest line and the room's things (bucket, oilcan) are off-screen above; a player must scroll up to reach them.
- Journal: Chronicle records every trivial line ("You scrape a pinch of ash from the hearth. (5 times)", "The lantern kindles. (2 times)") and the whole text of each sign, in one unbroken run under "Day 1" (shot 027). Hard to read; the quest entry on top is fine.
- Quest taken: a line "Read the second word in the grimoire north of the loft." now sits at the top of every page text.
- Reading room: reading the grimoire printed "The hedge-wizard keeps her word: the third word, ward, is yours. You feel stronger. You reached a new level." right there, though she is a room away and had said "Read, then come back." The errand finishes without going back; the reward comes from nobody. Also the grimoire says the word is flamma, but no line says I learned flamma. (shot 029)
- Reading room hush: chip says "hushed, 47s remaining" but "Your voice returns." came after about 6 real seconds of tapping; I never managed to be refused a spell. The promise "nothing may be spoken aloud for a while" could not be seen failing. Seconds on the chip are not real seconds.
- When a status chip (hushed) appears, a new row is added under the status line and the map/compass jumps up about 44 px (shot 031 against 028).
- Skills page: "Lux, cast on…" appeared only once I held a lantern; right after learning it was absent. Case differs: "mend, cast", "ward, cast", "Lux, cast on…".
- Lux on an already lit lantern: spends 2 ma and ash, prints "You speak lux and the ash flares." No refusal, nothing gained.
- mend at full hp a second time: same fib, 1 ma gone.
- Level up: nothing on the World page says I have a point to spend; only the Character page shows "Level 2, 1 point to spend". The four Raise buttons start below the fold, the third is cut by the footer (shot 034). No word on what ALERTNESS/CHA/DEX/STR do. One tap spends the point for good, no confirmation line.
- Character page shows a bare line "The word flamma" between Level and stats (no heading; ward and lux are not listed there).
- ward before CHA 7: "Needs level 2 and CHA 7." inline. Clear. The slate calls it "some presence"; a player has to guess presence = CHA.
- Crypt stair: the winch's only button is "Take" (bare, no noun), always refused: "It's too heavy to carry." Nothing to turn or oil on its page before you hold the can. The gate itself is named in the room text ("an iron gate") but cannot be touched. (shot 036)
- Crypt stair: walking down: "The door below is closed." It does not say it is rusted or what to do; the inn sign promised "when a door will not open, the words in the room say why" (the room text does mention rust, the refusal does not). (shot 037)
- Winch with oilcan in hand: "Use an item…" > "The oilcan" > "You work oil into it." Works. But the line does not say the gate is now free; room text still says "A rusted winch works its chain", winch still "stiff with rust". First walk down only prints "You open the crypt gate." and I stay put; a second walk goes through. Two drags for one door.
- Crypt dark: "It is pitch dark. Something breathes nearby." nothing tappable. Good. Waited 8 s unlit: the wight did not attack. Lighting the lantern prints "A wight arrives." though it was there all along. Misleading line.
- Crypt lit: "A wooden bier stands in the middle." in the description and "A wooden bier stands here." right under it. Bier's only button: bare "Take".
- Fight (wight): the fight page shows four round icon buttons with no words (leaf?, shield, an empty circle, three dots) (shot 041). No way to know what they do; the empty one is a blank ring. No enemy health, only lines like "A wight is bleeding freely / covered in blood" (a pale wight bleeding?).
- Fight: "Woodsmoke, thick and bitter" appears as a bare fragment without full stop among the lines.
- Fire: flamma set "the wood" on fire, and four lines later "The flames die." by themselves. The slate's promise "the bucket puts it out" could not be tried: no time, no button. Bier unchanged after burning.
- After the fight the room page is the whole fight log; the room text, bier and corpse are off the top, must scroll up (shot 044).
- Wight description "Fire only half burns it." Slate did not say; fine.
- Win text "A wight is dead! R.I.P."
- Ward chip: "9m remaining", a few seconds later "5m remaining". Chip times are not real time.
- Corpse page: no way to look inside or loot; instead one button per thing I carry: "Put the grimoire in the corpse of a wight", "Put the lantern in the corpse of a wight", … five of them (shot 045). Ugly and odd.
- mend at hp 1/10 heals exactly 1 hp for 1 ma. Same text as at full health.
- Sleeping two game hours in the crypt at hp 2/10 ("hp dying"): mana came back 1 per hour, hp did not move at all. Nothing says sleep does not heal. Confusing: how do I heal?
- Clock: the time is not visible on screen at all (status row shows only weather, a dot, position); it exists only in the accessibility label. In that label minutes run 00,01,02,03 then the hour changes (15:03 > 16:00): one game hour is one real minute and the "minutes" are 15-second ticks. Clear bug in the label, or the clock is wrong.
- mend twice in a row: second is refused "You can't do that—not yet." It does not say how long, or that the word needs to cool. After the refusal the Spells list order changed (ward moved above mend): buttons jump. Also after a first successful cast the page went back to World, after a refused one it stays on Skills.
- Golem yard: "A walled yard of wet flagstones" while the weather is drought.
- Golem yard: jar, bucket, torch pages have a bare "Take" button; inn and loft things say "Take the lantern" etc. Inconsistent.
- Carry limit: with 5 things held, Take is refused "That's more than you can carry." Inventory shows no count, weight or limit anywhere.
- Golem: its page has only Look ("A stone golem looks to be ready/hurt"). Slate: it "does not mind rain, nor a spark, but minds both together: set the rain bucket down by it, then the spark jar; a torch dries it."
  - spark jar alone, dropped first: "Sparks crawl over the golem." and Look changes from "ready" to "hurt" (so it does mind a spark alone?).
  - then rain bucket: "Water sheets off the golem." still "hurt".
  - then spark jar again (now wet + spark, the promised combination): the very same "Sparks crawl over the golem.", still "hurt". No line marks the combination.
  - torch: "The torch dries the golem's stone." still "hurt".
  The lesson promised is not visible: nothing distinguishes both-together from either alone, and nothing ever ends (golem never falls, no reward). "Set down by it" = Drop from the Inventory page (6 taps per thing); nothing in the yard says so.
- Attic: slate promised "a wight of its own, with a bucket, a jar and a torch to try on it". Dropping the attic jar prints "Sparks crawl over the golem." (the small golem takes it); there is no way to aim a dropped thing at the wight. "Give to… A bound wight" works: "You give the attic bucket to a bound wight." and the bucket is simply gone into the wight, no effect. Promise cannot be tested.
- Attic: bound wight page has Attack and Look only, no "Cast a spell…" (crypt wight had it; I had 5 ma, 3 ash). Why can I not speak flamma at this one?
- Death (attic, hp 3): the fight page turns dark purple with a red border (shot 050). On that same page, before I tap "Let go", it already prints "You gasp and sit up on the cold stone, alive." and "Back from the dark, then. Most don't find the way the first time." Then the shrine sequence (Rise, Rise) plays and prints those two lines again at its end. Lines out of order and doubled.
- Death: after rising, Inventory says "You are carrying nothing." Lantern, loft bucket, waterskin gone; no line ever said I lost them or where they are. Breaks a new player's trust (clear SILENT).
- Death: "You gasp and sit up" but status says standing.
- Death moved me from the Loft attic to "The Wayside Shrine" (a place I had never seen, "above the shore steps"); nothing says where that is relative to the inn.
- Shrine keeper, Idony (Cliff Path), Hob: people whose page has only Look. Three named people in a row you cannot speak to. Dull.
- Tidewater Steps room text lists north, east, south, west; the way up to the shrine is not mentioned (only the hold-map control shows "up").
- Tidewater horizon "Look about": first two looks give the same line "Gulls wheel over the water." twice, then sail, then seal. Sign says "the words change".
- Cave gate at high tide: "The door to the east is closed." (room text explains the tide; fine).
- Cliff Top, drop without rope: "You slip on the drop and fall hard onto the stair below." hp 10>7. Good. With the rope: no line at all about the rope, just "You arrive from above." Success is silent.
- Cliff Top: moon door. Day 3 opened with a full moon (day 1 new moon; phase, weather and season each change by the day and nothing announces it). Under it "the stone door east stands ready to open", "You open the moon door.", second walk goes to the Tide Pools. Promise kept.
- Sea Cave: "You arrive." with no direction. Cleft: "By day it shows nothing." Searched at dusk (19:03): found at once. Line "Searching costs nothing; some things only show in the dark." reads as an author's aside.
- Night: the whole Book turns dark blue at night (shot 060). Pleasant, readable. (Nothing announces dusk or nightfall in text.)
- Map page: Sea Cave is drawn joined to Tidewater Steps though that gate is shut and I never walked it. Shrine (up from the Steps) and Smugglers' Stair are on other levels; the level arrows give "Level 0" with no names.
- Tide Pools: "A cleft in the rock, the sky, the water and the shore each tell you something." Only the cleft can be touched; sky, water and shore are words with nothing behind them (at night, high tide, new moon at least).
- Tide Pools east leads into the Sea Cave ("You arrive.") at high tide, and the cliff drop does too, so the tide gate is no obstacle at all; the Sea Cave has no way back east to the pools (one-way, unsaid).
- Tapping a room's title (Look) reprints the room and wipes the log; no new words.
- Low Wardle, Reeve: after taking the errand the choice "Take the letter to Wat" stays on the list; tapping it: "You can't do that—not now." A choice that is always refused, with a reason that says nothing. (The letter could be picked off the moot stone before speaking to him; nobody minded.)
- Reeve errand: top-of-page line "You have the letter. Get it to Wat before time runs out."; the limit (17h) is only in the Journal.
- Reeve: every answer is followed by a repeat of "The Reeve says to you, "Well, stranger?"" so the line appears three times on one page.
- Nell Trade: page title "Nell, the baker can sell you…"; one tap on the ware buys at once (no confirm). "Sell" appears only after I own something she buys. After switching to Sell the old line "You buy it." still sits on the page.
- Nell Talk: "Press her for it" > "she will not hold out forever" and the talk ends; nothing says what would make her talk. To revisit.
- Church lectern (sign: "The church lectern is for quiet thought"): two buttons, "Think it through" and "Think about the letter"; both refused with "You can't do that—not now." (shot 069). Night, letter in hand, hp 7/10. No hint what is needed. Clear failure of the sign's promise.
- Tam (toll gate, 22:02): "sees everything on his rounds and tells all of it", page has only Look. Sign says he "reaches the green at eleven with the news of the road"; to check at eleven.
- Warden: "Reason with him" opens the gate at once ("The Warden shrugs, lifts the bar"), no words exchanged; "Lean on him" then vanishes. Too easy to read as a choice.
- Tollhouse iron door ("rusted fast… It will not shift"): button "Force the iron door" > "You can't do that—not now." Vague; a button that is refused.
- Tollhouse lock: after "The lock snaps." the lock still offers Force and Pick. Pick attempt: "The pick slips; you learn the lock a little better." (I own no pick.)
- Strongbox open page: six "Put <thing> in a strongbox" buttons, one per thing I carry, under the one thing inside (shot 071). Wall of buttons; article "a strongbox" everywhere ("Open a strongbox", "Close a strongbox").
- Nobody reacts to breaking the Warden's strongbox and door one room from him.
- Tollhouse wooden door: Force says "The boards split and the door gives."; walking north then prints "You open the tollhouse door." and stays; second walk passes. (Same double step as the crypt gate.)
- Wardle Mill: "You have walked the green, the gate, the tollhouse, the mill and the church." appears; nothing follows from it that I can see. The mill has nothing to touch (wheel, scorched wall are words only), though the ledger and roll point at a fire here.
- Tam was at the toll gate at 22:02 and not on the green at 23:02 ("reaches the green at eleven"): a 24-hour clock reader expects 23:00. To recheck at 11:00.
- Moot Hall: "an iron door to the tollhouse, west" but the tollhouse is east of the green and the hall south of it; the tollhouse's iron door faces east. Directions do not add up.
- Moot Hall lectern "Think it through": "You can't do that—not now." (third refused think button).
- Bess: every answer ends the talk; four taps to try the next choice. Insult: "Bess scowls and turns to her next customer, as she will every time." (author aside "as she will every time"). The alewife sells only "A cob of bread, 4p." (Nell: 2p); no ale.
- Day 2 at 00:00: the label went from "drought, spring" to "gale, summer". A season per day? Nothing on screen announced midnight, the new season or the gale; the only visible change is the weather word in the status row.
- Tidewater Steps third visit: "The shore you know by now: the horizon, the signpost, the steps, the cave gate, the pools and the inn." Promise kept (words change). But the new text drops which way each lies and whether the tide is in.
- Tide gate at low tide: "You open the tide gate." then a second walk to pass. Stayed open. Promise kept. Low tide itself is never visible except in that room's first text (label only).
- Fell Top in a gale without wearing the scarf: "The gale scours your face." chip "windburnt by gale, 2h remaining". Room text itself says to wrap a scarf. Good. The chip stays on inside Wat's hut ("come back under this roof and it stops on its own" was said of the Fell Gate shelter only).
- When a chip row is present the map control sits 44 px higher; a held drag begun where the map used to be lands on the status row and opens Contents instead of walking.
- BREAKS PLAY, Reeve's letter: with the errand active I gave the letter to Wat from Inventory > a sealed letter > Give to… > Wat ("You give a sealed letter to Wat, the shepherd."). The errand did not finish. The banner showed two lines at once ("You have the letter. Get it to Wat before time runs out." and "Take the Reeve's letter to Wat on the fell."), then the Journal fell back to "Take the Reeve's letter to Wat on the fell. The letter lies on the moot stone. 12h left" (false: Wat holds it). Wat's page now has no Talk at all. Letter gone, errand cannot be finished. (shots 079, 080). The proper way was Talk > "Give Wat the letter" / "Burn the letter in his fire".
- Journal now has a "Lore" list: "The word flamma", "The mill", "The parish", "Wardle walker": bare titles, not tappable(?), nothing told me when each was earned.
- Carry limit hit again at 10 things (earlier at 5, heavier things?): still no number shown anywhere.
- Wat's loaf: eating gives chip "well fed" and hp 7>8 in an hour ("A full belly speeds your mending."). Drink gives "refreshed". Promise kept. The button reads "Drink a waterskin".
- Nell's/Bess's "cob of bread" (bought for 2p): its page has Drop and Give only, no Eat. Bread you cannot eat. Clear bug in content.
- "The wind wears you down." printed while standing inside the Shepherd's Hut ("A turf hut out of the wind").
- Tapping a chip shows a tooltip ("refreshed, 28m remaining") that covers the hp/ma numbers in the status row (shot 082).
- Wat's hut: waterskin "Take" bare label; inn's says "Take a waterskin".
- Still Room, hearth "Play a song" without the lute: "You can't do that—not now." Vague. With the lute: "You play a bright tune on the lute. A song reaches whoever is in the room with you. The song lifts your step." (middle sentence is an author aside). Orla does not react. Orla: Look only (fourth silent person).
- Knucklebones before the song: "The bones scatter through your fingers."; after: "you catch all five." Promise kept, clear.
- Quern: before the draught "It's too heavy to carry."; after the draught (chip "mighty") still refused, now "That's more than you can carry.", until I had dropped every single thing I held; only empty-handed did "You take a quern." work. The sign says only "try to lift the quern"; two refusals with different words for different causes, neither says "put things down".
- Button labels "Drink a small cask", "Drink a waterskin".
- The Fold: "Shove the drover" is a button on the post's page; the drover's own page has only Look. Sober: "The drover does not budge."; after the draught: "You shove the drover off his post." Works; verb is in the wrong place.
- Small cask: "nearly full" after one drink, empty after the third.
- Smithy (south of the Fold; no sign mentions it): bench "An oak bench, too heavy to lift." has a Take button anyway. Dropped the lit torch: "The wood catches fire." / "Woodsmoke, thick and bitter" / "The flames die." within 4 s. No line says what burned. In fact the barred south door is gone (I can now walk to the Woodstore) but the smithy text still reads "a barred wooden door leads south" and "A lit torch gutters in a bracket." (it lies on the floor). Bench, kindling, dropped straw hat and lute untouched. No time to use the bucket.
- Holding, staked plot "Raise a timbered hut" with no timber: "You can't do that—not now." Vague (sign says two timbers).
- Carpenter page: four service lines as dotted-underlined text on a 28 px pitch with 44 px targets (shot 090); "pull down the hut" offered when no hut stands (refusal "There is nothing there to pull down." is clear). Lines "The carpenter teaches Whittling/Woodcutting." are not buttons; learning is under Talk.
- Carpenter Talk: "Learn carpentry (2 pennies)" before woodcutting 2 and "Learn carving" before whittling 2: "You can't do that—not now." The reason is known to the game (Skills page says it) but the refusal does not give it. "Learn whittling", "Learn woodcutting" stay on the list after learning.
- Saw bench: "Carve a spoon" without a stick: "You need a stick to carve." (good). "Saw timber" without logs: "You can't do that—not now." (vague). Two spoons took Whittling from 1 to 3.
- Skills page after that: "Carving — not learned. Whittle well first (whittling 2)." while Whittling is level 3: the hint is out of date; it should now point at the carpenter. After paying 2p for Carving nothing new is offered at the bench; I do not know what Carving is for.
- Sign names "the oak in the glade"; the lane text lists carpenter west, farm yard south, Fell Gate east, croft up; no glade.
- Farm Yard: farmer's page sells "Buy the plots, 3p." and "Buy the hen pen, 3p." (not on the sign). After buying, "Buy the plots, 3p." is still offered.
- Farmer and gifts: giving prints only "You give a dead rat to the farmer."; she says nothing. Her description changed to "She will not look at you." (after rat + apple), back to plain after a second apple. Look shows "The farmer carries an apple and a dead rat." The sign's "likes an apple and not a dead rat" and "remembers a gift" is only visible if you reopen her page and notice one sentence. SILENT.
- Plot and seed sack are containers: sowing is "Put a turnip seed in a turned plot" in a list with "Put an axe in a turned plot", "Put a small cask in a turned plot"… I put a wooden spoon in the plot and it took it ("Inside: A wooden spoon"). "A turned plot" has a "Take" button. (shot 094)
- Sowing gives only "You put a turnip seed in a turned plot."; Look inside afterwards lists the spoon but no seed; no line says something was sown or how long it takes.
- Watering can page: nine buttons, among them "Pour a watering can into a small cask", "Drink a watering can", "Put a watering can in a seed sack". Watering is under the plot: Use an item… > "A watering can".
- Seed sack: "You open the sack's tie."
- Oak: "Chop wood" with a full load: "That's more than you can carry." Clear. Chopping, sawing ("You need two logs to saw." clear), raising the hut ("You raise a timbered hut to the north."), second try ("Something already stands there.") all worked. The whole chain is 3 rooms apart each way (glade, bench, stakes): many walks.
- After the hut stands the lane text is unchanged (stakes still "mark a plot"); the map control shows the new north exit.
- Rug and cot are simply taken from the carpenter's shop for nothing; she says nothing. Rug dropped in the hut changes the text to "A rug warms the boards". Cot: only Take/Drop, cannot be lain on.
- Inventory shows "a log" and "3 logs" as two rows at one point (one row seemed blank-suffixed "a log "). To check shot 098.
- Trade two pelts for a knife: works, clear line.
- Reload in the hut: same place, hut, rug kept.
- Pond: the pond's page has a "Take" button ("It's too heavy to carry."). Fishing is hidden under "Use an item…" > "A fishing rod"; no Fish button. "You cast and wait." then, about 5 s later, a trout is simply lying in the room ("A trout is here."); no line says a fish was caught. Four quick casts gave one trout. SILENT.
- Kitchen hearth: "Cook a feast" refused "You can't do that—not now." both before and after learning Cooking; nothing anywhere says what a feast needs. "Cook a stew" before learning: same vague refusal. After learning with two trout: "You cook a hearty stew." Eating: chips. Works.
- Cook: "Order a stew from two fish." shows no price (sign: a penny); the carpenter's lines show theirs.
- Croft: "A hen, a hen, a hen, and a hen are here." (the glade says "Three rabbit pelts"). Hen page: only "Attack a hen" and Look. Croft pool has a bare "Fish in" button, while the pond needs Use an item… (two ways for one act). Pool gave a salmon lying on the ground, again without a line. Croft plot/trough/nest box each have "Take". Grain in the trough ("You put a sack of grain in a trough."): after 20 s nothing visible; nothing says what hens do or when. Not waited longer.
- Turned plot after ~5 game hours: "Green shoots stand in rows." (grows; good) but nothing to do with it yet and no word on when.
- Market: the merchant's page has only Look. The purse is reached by Look > "merchant's purse" (a link in "The merchant carries the merchant's purse.") > bare "Lift". Three levels deep, the sign talks about lifting it as if it were plain. HIDDEN.
- Lift in sight: "You lift it, and someone sees. You are wanted now; the law will know your face." Chip "wanted", Character page "Wanted". On next entry: walked to the cell, jailer's line. Promise kept, well told.
- After the theft the market text still says "his purse swinging loose at his belt".
- The stolen purse cannot be opened (Drop, Give only); "heavy with someone else's coin" but no coin for me.
- Cell: "Pay the fine (3 pennies)" with 1p: "You can't do that—need 3 pennies." Clear. Forcing the floor grate under the jailer's nose works, he says nothing ("the grate comes loose in your hands", then "You open the floor grate.", then a second walk).
- Counting house: refusals clear ("The vault holds too little of yours.", "You cannot afford that.", key "It's not yours."). The clerk's page never shows what I have in the vault.
- Fence: before I sold him anything his list already had "The merchant's purse, 6p." while that purse was in my hand; after selling it (3p) the list is the same. Either he sells what he does not have, or the list is fixed. Check.
- Fence trade page "You sell it." / "You buy it.": "it".
- Undercroft yard while wanted: page title "The watchman attacks you!" with text "The watchman bars the stair and says to you, "You are wanted. Settle with the counting house first."" The sign promised a bar, the game starts a fight; I pressed nothing and my character killed him in about 5 s ("You assault the watchman with an astonishing blow." … "The watchman is dead! R.I.P."). A player who only reads kills a lawman. Confuses, arguably breaks the promise. (shot 115)
- Vault Yard: room text says "for trying things again" (author's voice). Hide: chip "hidden, 59m remaining"; "You lift it unseen." Promise kept. The purse is again behind Look > purse > Lift.
- Yard chest "opens to the strongroom's owner alone" opened for me, who owns nothing ("You open the hoard chest lid." "There is nothing inside."). PROMISE, check. Chest and crate both have "Take".
- Yard crate "A crate that refills the yard stall." is empty while the stall is restocked right after I bought its one candle (3p; buys back at 1p). The restock is not seen.
- The watchman's corpse lies in the yard, "A corpse is here." Still wanted.
- Paying the clerk: "The clerk strikes your name from the report." Wanted chip gone, yard open. Good. (The watchman I killed is still a corpse; nobody minds.)
- Merchant after the theft: Look shows no purse, but the room line still has "his purse swinging loose at his belt". Sleeping man's Look changes to "an empty belt" (good).
- Market chandler: tallow 2p, after buying one 3p. Promise kept; she buys it back at 1p. The Sell button only appears when I hold something she takes.
- Smith: "Order a knife, 3p." with one ore: "You do not have what that needs." (no word of what; only the sign says two ore). With two ore and 1p: "You cannot afford that." Ore lies free on his floor.
- MONEY: I ran out of pennies on day 2 (carpenter, plots, skills), and found no honest way to earn one after the Reeve's errand broke. So NOT tested: smith's knife on trust (order, wait an hour, collect/cancel), bank deposit/withdraw at two counters, buying the strongroom and its key/door/chest, paying the jailer, working off the fine, Bess's/Nell's wares beyond bread, paid plain hut, hen pen.
- Drill Yard: "a boar grunting from the north" appears as a lower-case fragment glued to the last line ("You arrive from the east. a boar grunting from the north"); later "the iron smell of your own blood" the same way. Bench named, not touchable.
- Drill sign: "without a sword in hand your blows land nothing, here or anywhere." With an axe in hand and no Blade skill I hit the boar ("You hit the boar.") and earlier killed the watchman. PROMISE, check.
- Drill sign says "what you carried waits on your corpse where you fell." This is the first place that tells it, a district I reached last; at my first death (crypt) nothing said it. My finding "inventory silently emptied" stands as "nothing at the death tells you", not as loss.
- Boar: level 2, 10 hp: dead about 4 s after Attack. "Flee" was gone before I could press it (shot 122 at 2 s: hp row says 8/10 in text and 2/10 in the label). The fight page text shows a stale hp row.
- Second death: same two revive lines above "Let go" (again shown before letting go). "Again? The candles burned an hour for you." Clock moved 21:01 to 21:02, not an hour.
- Reload while drifting (before Rise finished): came back alive, standing, in the shrine: fine.
- Fight page hp: the visible status row said "hp 8/10" while the same button's label said 2/10 and I died 2 s later (shot 122). The number a player reads in a fight is behind.
- Corpse: "Your corpse is here." > Look inside > each item opens its own page > Take > back: three taps per item, ten items, no take-all. After the first Take the corpse page fills with "Put X in your corpse" buttons. Worn scarf comes back unworn. Farm knife and log left behind on purpose.
- Inventory stacks: "a log" (link) on one row and "3 logs" (grey, no link) on the next; same for pelts and ore (shot 098). Reads as four logs, or as a broken row.
- Character page after the boar: "Gored" among bare labels ("The word flamma", "The mill", "The parish", "Wardle walker"); no word that it is the scar or what it does.
- Aldous: "hands you the training sword"; it arrives in Held, not wielded, and no "+ a training sword" line as other gains have.
- Raider: Gil "has his spear up; he heard you call" after the shout (good), but the raider fell in one round ("You obliterate the raider with a horrific blow!") so Gil fighting beside me was never seen. The training sword makes level-2 fights one-sided where the boar without it killed me in 4 s.
- Bounty: Journal "The raider is dead and Aldous's bounty is yours." Pennies still 0, nothing on the World page said the bounty was paid or what it is; Aldous: "The raider's down. Keep your guard up." PROMISE/SILENT, check the source.
- Sign: "thirty points make a level"; Character page: "xp 70 / 100" at level 2. Check.
- The Reeve's letter: Journal now "failed. You are too late; the Reeve sent a rider instead, and he will remember it." Nothing on the World page told me when it failed.
- "Take the bounty on the raider" is still offered after taking it; "Aldous nods. "Keep your guard up."" three times on one page.
- Chronicle: Day 1/2/3 fold open to the whole log of the day including full sign texts. Day 3 row appeared at midnight. Good idea, very long.
- Day 3: frost, autumn. No line when the frost came; at the shore no chip, no effect in a scarf.
- Goblin Pit: "Two goblins" link opens "A goblin" with "Attack a goblin". Fight page titled only "Combat". Sign: "in a pack you choose which one you hit": no chooser was shown in the 6 s the fight lasted (shot 134); the game chose ("You turn on the other goblin."). One "flees north", the other dies; "The goblins are gone." PROMISE not seen, check.
- Fight page: a thin white bar under the status row, about half full with hp 10/10, unlabeled; the third round button is an empty ring (shot 134).
- The wounded goblin flees the moment I attack, pit to yard to pit (three times), each time "A goblin flees north. The goblins are gone. A goblin leaves." (three lines for one event, and "goblins" for one). It can be chased for ever. Aldous ignores a goblin in his yard.
- xp 70 to 80 for a goblin; no line says experience was earned.
- Tilt Yard pack: watched every 0.4 s for 8 s, no chooser of which goblin to hit appeared at any time. "You turn on the other goblin." is the game's choice. The sign's promise "in a pack you choose which one you hit" is not kept on screen. Clear bug or stale sign: check.
- Level 3: "You feel stronger. You reached a new level." (said here; good). Character: "Level 3, 1 point to spend", four Raise buttons below the fold; "xp 100" now without "/ n". hp stays 8/10, max 10. Raise STR: 10 to 11 at once, no confirm, no line.
- Tilt boar with sword and level 3: dead in two rounds, bleeding chip "27m remaining"; "Blood runs from the wound." hp 5 to 4. Poultice: "You press the poultice to the wound and the bleeding stops." Chip gone. Promise kept. A second scar gives no second chip.
- Status label reads "hp dying" at 4/10; Character page says "hurt" for 8/10.
- "Drink a cask": "The cask is nearly full of strong draught. Strength floods your arms." chip "mighty, 58m remaining". Works.
- Chip timers: bleeding "27m remaining" became "7m remaining" 20 real seconds later. The minutes are game minutes of a clock whose hour is a real minute; a reader cannot plan by them.
- Sappers' Stair flagstones: "Disarm the pressure plate" is offered before any search (names what I have not found); pressed first: "You can't do that—not now." Search gives two near-identical lines one after the other ("…sits a finger proud: a pressure plate." / "…sits proud. A pressure plate.").
- Disarm: "The plate clicks under your fingers." then "A needle in the plate bites." then the poison line. First line reads as success. Walking north afterwards: "A needle in the plate bites." again; walking back south: nothing. Whether the plate is armed, sprung or safe is never said.
- Sense lines again as fragments: "a sweet, wrong smell on your own breath" on every room while poisoned, glued after the last sentence.
- Note "First, then second, then third." against levers stamped A, B, C and dial wheels named first, second, third: the note's words are the wheels' names, but it is the levers' order (lever pages are titled "The first lever" etc., so it resolves once opened).
- Levers: wrong lever: "the bolts clatter home"; right order: "the last bolt slides back." Clear and good. Dial: one notch per tap, page keeps the first description above ("It shows 3." with "The first wheel shows 1." under it). Slate "Three. One. Two." opens the dial door. Good puzzle, all promises kept.
- Poison: "The poison burns in your veins." hp 4 to 3 once in ~50 game minutes. Bitters: "You drink. The skin of bitters is half full of bitters." Chip gone, but no line says the poison left.
- "The strength drains from your arms." is the mighty buff ending: said, good.
- mend at hp 3/10 in the cellars: mana 5 to 4, "the cut along your arm draws closed", hp still 3/10 afterwards (poison was cured at that moment). Earlier mend gave 1 hp. Check what mend heals.
- Plate bit a third time on the next walk north ("for two hours unless you find a cure" again). It never stays sprung or disarmed; a second Disarm was not tried.
- Chief's Den: Shout "Begone!" is a button on the gnawed bones' page, nowhere else. Then "Two cowering goblins" (good). Fight: "You obliterate a cowering goblin with a horrific blow! A cowering goblin is in excellent condition. A cowering goblin is dead! R.I.P." (the middle line must be the other goblin; same name, reads as nonsense). One fled south; both promises of the sign kept as far as seen.
- "A corpse and a corpse are here." Chief dead in one blow at level 3 with the training sword. Fights after the sword are over before any button matters; Flee, ward, mend in a fight were never needed or possible.
- Lower Sappers' Cellar: arrival bites at once (as the sign says). Here Disarm worked: "You wedge the plate down. It will not fire again." Clear. So the upper "The plate clicks under your fingers." was a failure told in a success voice. "Shout "Begone!"" sits on the flagstones' page here.
- Close the tab, 20 s, reopen: same room, same hp/chips, clock 20 game minutes on, poison ticked once. Pass.
- Death by poison (third death): the fight-less death page keeps the room title "Sappers' Cellar", text "The poison burns in your veins. You are dead! R.I.P." then the revive lines, then "Let go". "Third time. The road has teeth, friend. Learn which ones." (the keeper's line changes each death; good).
- Rise: the button has to be tapped three times, a few seconds apart; each tap adds two lines and the button looks the same. First time I thought it had hung. After rising the log order is revive lines, then "The poison burns… You are dead! R.I.P.", then "You gasp and sit up" (death after resurrection).
- Settings: Reading size, Sound, Music, Haptics, Flashes, Credits, Start over. No light/dark choice (the Book darkens by night only). Credits: a long list of music lines, fine. Larger reading size: World page holds (shot 148/151), Character page one stat per line so "Raise" buttons are four screens down.
- A room whose only exit is up or down shows a lone dot for a map (shot 143); the way out is only in the prose.
- Reeve after the failed errand: "The Reeve does not look up." (he remembers; good) but Talk still opens "Well, stranger?" with "Take the letter to Wat" on offer, refused "You can't do that—not now."
- "Call him a cheat": "You call the Reeve a cheat in front of the green. Heads turn at the well." The Reeve's next line is again "Well, stranger?" and the cheat button stays. Nell at once: "Nell turns her back on you." and has no Talk or Trade any more (good, felt). No way back offered or hinted.
- Tam: at 11:00 "Tam arrives." "Tam is here." Promise of the hour kept. His page: "sees everything on his rounds and tells all of it", only Look. The "news of the road" is never heard by the player.
- Toll gate afterwards: walking east starts "The Warden attacks you!" "The Warden steps into your path and lifts his cudgel." No word why (the insult? the forced strongbox on day 1? Tam's news?). Flee worked: "You flee west. You run in from the east." (second line reads oddly: I ran in from where I fled).
- System dark mode (emulated) by day changes nothing; the Book is light by day and dark by night only.
- Farm plot on day 3 (frost, autumn): "The plot is brown and dry; whatever grew here has withered." Watered once on day 2. No line anywhere said what it needed or that it died; my spoon is still "inside" it.
- Croft, a day later: the grain sack is back on the ground, the trough empty, the nest box has "Look inside" with three eggs. Hens work; nothing ever said they fed or laid. The salmon caught a day ago still lies there.
- END OF PLAY (about day 3, 12:00).

## Coverage

Covered: Crossroads Inn; Loft (loft, reading room, crypt stair, crypt, golem yard, attic); Tidewater (shrine, steps, cliff path, cliff top, smugglers' stair, sea cave, tide pools, tide gate, moon door on day 3); Low Wardle (green, church, toll gate, tollhouse, mill, moot hall); Fell Road (gate, fell top, shepherd's hut, still room, fold, smithy, woodstore); Holding (lane, carpenter, farm yard, glade, own hut, pond, kitchen, croft); Undercroft (stair, market, cell, drain, counting house, alley, forge stall, vault yard); Drill Yard (yard, boar run, gate yard, goblin pit, tilt yard, sappers' stair, plate passage, lever hall, both vaults, chief's den, lower cellar).

Not covered: the strongroom (south door of the Undercroft; no money); smith's order/collect/cancel; bank deposit and withdraw; working off or paying the jailer; hen pen, paid plain hut, croft hut, croft plot; eel by night and salmon in rain as such; frost, rain and heat garments and death by exposure; Joinery; the feast; a fight where Gil joins; lock picking success; the Warden reasoned with a second time.

Checks: reload three times (inn sitting, own hut, mid-death) and one close-and-reopen: state exact each time. Night theme seen for two nights; system dark mode ignored by day. Reading size Larger looked at on World, thing, Character, Contents, Settings.

## Findings, classified

Fields: where | did | saw | expected | shot | severity | bug or taste | new or back (row of 2026-10-21) | family | cause.
"cause: null" means I did not trace it.

### Clear bugs, ranked

1. **Letter lost by Give.** Shepherd's hut | Inventory > the Reeve's letter > Give to… > Wat | letter gone, Journal back to "The letter lies on the moot stone", Wat has no Talk, later "failed… too late" | the delivery, or a refusal | 079, 080 | breaks play | bug | new | WIRING | `cartridges/toolbox_showcase/areas/fell_road/dialogues/wat_letter.json:13` (the delivery talk needs `has_item letter`; nothing stops the plain give, and `quests/carry_letter.json:5` reads current holding).
2. **A lawman dies to bare blows.** Vault Yard, wanted | walked down, pressed nothing | "The watchman bars the stair…", then my character kills him in 5 s | a bar I cannot fight through (he is declared resisting all physical harm) | 115 | breaks the promise | bug | new (E2 was the sign only) | WIRING | `cartridges/toolbox_showcase/cartridge.json:238` (the unarmed `player_attack` has no `kind`, so `kernel/ts/src/mechanics/combat/shared.ts:184` adds no resistance; `areas/economy_law/npcs/watchman.json:44`). Same for the Warden's "mail no blade gets through" against fists (`areas/low_wardle/npcs/warden.json:81`), not tried.
3. **No way to choose a goblin.** Goblin Pit, Tilt Yard | fought two packs, watched the page every 0.4 s | Flee and spells only | the sign's "you choose which one you hit" | 134, 137 | confuses | bug | new | PAGE | `mobile/app/book/Combat.tsx:66` (the fight's cards are stand, flee, bandage and casts; no Attack on another foe; `target_choice` is on at `cartridge.json:269`).
4. **Sword sign is false.** Drill Yard | fought boar and watchman with no sword | blows land | "without a sword in hand your blows land nothing" | 122 | confuses | bug (stale sign) | new | PROMISE | `cartridge.json:238-243` (unarmed: chance 50, damage 1) against `text.json:1462`.
5. **Fight hp shown late.** Boar Run | attacked | visible row "hp 8/10" while the label said 2/10; dead 2 s later | the true number | 122 | breaks play (no time to flee) | bug | new (near C2c) | BOOK | cause: null (the Combat page's status line).
6. **Revive told before dying is accepted.** any death | died | "You gasp and sit up… alive." on the death page above "Let go", again after Rise, and after rising the log puts "You are dead! R.I.P." after the revive lines | death, then Let go, then revival | 050, 124, 152 | confuses | bug | new (near R6) | PAGE | cause: null.
7. **Lantern lights without the word.** Loft | lantern > Ignite | lit free | "no wick: it burns on a word" (lux, 2 mana and ash) | 024 | confuses | bug | back again (M2a family) | PROMISE | `areas/magic/items/lantern.json:17` (a full `fuel` source gives the engine's free Ignite).
8. **Bounty pays nothing seen.** Gate Yard | took the bounty, killed the raider | Journal "Aldous's bounty is yours"; pennies 0; no line | a paid bounty, or a line saying what it was | 129 | confuses | bug | new | SILENT | `areas/combat/reactions/bounty_reward.json:8` (20 experience, no `narrate`).
9. **"Thirty points make a level."** Drill sign | reached level 3 | "xp 70 / 100" | thirty a level | 135 | confuses | bug (stale sign) | new | PROMISE | `cartridge.json:359` (thresholds 30, 100).
10. **mend at full health.** anywhere | cast mend at 10/10 | mana spent, "the cut along your arm draws closed" | a refusal | 008 | confuses | bug | new | REFUSAL | `actions/mend.json:12` (cost and step, no policy on hp).
11. **Errand ends at the book.** Reading room | read the grimoire | "The hedge-wizard keeps her word… ward is yours", level | to go back as told ("Read, then come back") | 029 | confuses | bug | back again (M6 family) | PROMISE | `areas/magic/reactions/errand_done.json:2` (resolves on the fact, wherever I stand).
12. **Bread cannot be eaten.** Low Wardle, tollhouse | bought a cob | Drop and Give only | Eat | 082 | confuses | bug | new | WIRING | `areas/low_wardle/items/bread.json:1` (no `edible`; the inn loaf has one).
13. **Door burns away unsaid.** Smithy | lit the fire | barred door open, room text and torch line unchanged | a line | 088 | confuses | bug | back again (M7) | SILENT | `areas/fell_road/reactions/fire_spreads.json:19` (`barrier.set` with no narration).
14. **"Not now" where a reason exists.** church and hall lecterns (Think), iron door (Force), feast, song without lute, Disarm before Search, Reeve's "Take the letter", carpenter lessons, raise hut | pressed | "You can't do that—not now." | the reason (the game knows it: Skills page shows the carving rule; the smith says "need") | 069, 090 | confuses | bug | back again (M1, M10c) | REFUSAL | policies without `reason`: `areas/low_wardle/actions/think_lectern.json:12`, `force_iron_door.json:12`, `areas/homestead/actions/cook_feast.json:12`, `areas/fell_road/actions/play_fold_song.json:12`, `areas/traps/actions/disarm_plate.json:12`, `areas/low_wardle/dialogues/reeve_talk.json` (accept choice).
15. **Clock label.** status row | read the label | "15:03" then "16:00" | minutes | - | looks (screen readers) | bug | new (near UP) | BOOK | `mobile/app/book/Status.tsx:56` (prints the quarter index as minutes). The time is not on screen at all.
16. **Fence lists what he lacks.** Pawn Alley | Trade before selling | "The merchant's purse, 6p." while I held it; "He never gives it back" yet resells | stock he has | 113 | confuses | bug | back again (E3) | PROMISE | `areas/economy_law/npcs/fence.json:22` (fixed offers).
17. **Chest "opens to the owner alone" opens.** Vault Yard | Open a hoard chest, owning nothing | opened, empty | refusal | - | looks | bug | new | PROMISE | `areas/economy_law/items/hoard_chest.json:19` (locks on get and put only; the lid has none).
18. **Merchant keeps his purse in the room line.** Market Row | after the theft | "his purse swinging loose at his belt" | changed line | 107 | looks | bug | new | PROMISE | `text.json:1360` (one room line, no variant).
19. **Silent results.** rope climb (W3 back again), fishing catch, gifts (Hob, farmer), sowing, oiling the winch ("gate free" unsaid), bitters cure, hens fed and laying, plot withered, errand failed, experience earned, Aldous's sword | did each | no line, or a line that does not say the result | one line | 102 | confuses | bug | back again (SILENT family: W3, M3) and new places | SILENT | cause: null per item.
20. **Plate never says its state.** Sappers' Stair | Disarm | "The plate clicks under your fingers." then bitten; bitten again on later walks | to know it failed and re-arms | - | confuses | bug | back again (T4) | SILENT | `reactions/plate_rearms.json` (not read further).
21. **"A cowering goblin is in excellent condition. … is dead!"** Chief's Den | struck | the other goblin's state between hit and death of the first | names that tell them apart | - | looks | bug | new | VERB | cause: null (same ponytail note at `Combat.tsx:64`).
22. **"Take" on fixtures.** winch, bier, pond, plots, trough, nest box, chests, bench | opened | bare "Take", refused too heavy | no Take | 036 | looks | bug | new | VERB | cause: null.
23. **Skills list forgets lux and flamma** unless a lantern is held; label case differs ("mend, cast", "Lux, cast on…") | Skills | - | 021 | confuses | bug | new | PAGE | cause: null.

### Confusing or dull (taste, or the owner's call)

- What to do next: after the inn sign nothing points anywhere; the banner line helps only while an errand runs. NONE, new.
- Money: 10 pennies, spent by day 2; no honest income found, so a third of the Undercroft cannot be tried. E5 back again (ruled by design); it still stops a playtest.
- hp never returns by sleep or rest (`resources.json:3`, no regen); mend gives 1; only food chips heal. Nothing says so. HIDDEN, new.
- Death: nothing at the first death says where my things are; the Drill sign does, a district later. "Your corpse" then costs three taps per item. PAGE, new; "Put X in your corpse" is UR back again; corpse Inside is US.
- Boar at level 2 without the sword: dead in 4 s. With the sword everything dies in one or two rounds. No fight lasted long enough to use Flee, ward, mend or a choice. NONE.
- People with only Look: Hob, keeper, Idony, Orla, drover, Tam, merchant, guard, Gil. Tam "tells all of it" and tells me nothing. PROMISE, new.
- Warden attacks on sight on day 3 with no reason given. SILENT, new.
- Insulting the Reeve: he answers "Well, stranger?" as before; Nell's reaction is good. Stale offers stay after use everywhere (bounty, plots, letter, learned skills): M10c back again.
- The purse is three pages deep (merchant > Look > purse > Lift). HIDDEN, new (E14 changed since).
- Fishing: pond needs Use an item… > rod; the croft pool has a "Fish in" button. VERB, near UH.
- Shout "Begone!" lives on the bones and on the flagstones. PAGE, new.
- Golem lesson: no line tells both-together from either alone; nothing ends. M5 back again, PROMISE.
- Attic: a dropped jar goes to the golem; the bound wight has no Cast. PAGE, new.
- Doors take two walks (open, then pass): crypt gate, tollhouse, tide gate, moon door, lever and dial doors. R4 family, back again.
- Weather, season, moon and day turn with no line (drought spring, gale summer, frost autumn; new to full moon in two days). "Wet flagstones" in a drought. SILENT, new.
- Chip minutes are game minutes (27m gone in 20 s; "hushed 47s" over in 6 s). UN back again.
- Lower-case sense fragments glued to the last line ("a boar grunting from the north", "Woodsmoke, thick and bitter"). UO back again.
- Author's voice in the text: "for trying things again", "as she will every time", "A song reaches whoever is in the room with you." NONE.
- Lists: "A hen, a hen, a hen, and a hen", "A corpse and a corpse", "The goblins are gone." for one, three lines for one flight. VERB, new.
- Inventory stack shows "a log" and under it "3 logs". BOOK, new.
- Character page: bare labels (Gored, The word flamma, The mill…), stats as a raw list, "xp 100" without a goal, Raise buttons off screen, one tap spends for good. UI back again in part.
- Carry limit refused with no count anywhere. E15 family, back again.
- Journal Lore: bare titles. Chronicle: whole sign texts.
- Rise needs three taps with no change in the button.
- Trade pages: "You buy it." / "You sell it."; one tap buys. UT back again.

### Looks at 390 wide

- Contents rows 28 px apart with 44 px targets, overlapping (006).
- Map page: a small cluster top-left of an empty page; up and down as unlabelled diagonals; overlapping nodes (014, 060). UF back again.
- Mini-map shows no up or down at rest; a room with only a stair shows a lone dot (143).
- A chip row pushes the compass up 44 px when the first chip appears (031 against 028).
- Chip tooltip covers the hp numbers (082, 148, 156).
- Hold-map "down" label touches the status row (016).
- Long logs push the room's own text and things off the top; after a fight the page is the fight (044).
- Fight page: four round buttons without words, one an empty ring; an unlabelled bar under the status row (041, 134). UB back again.
- Thing pages turn into walls of "Put X in Y" (strongbox, plot, corpse, crate) (071, 045, 094).
- Carpenter's service links crowded (090).
- Raise buttons cut by the footer (034, 138).
- Status label says "dying" at 4/10.
- Death page purple with red border: strong, readable. Night blue: readable. Dawn pink: readable.

## Showcase content out of date

Describes a mechanic otherwise than it works:
- Drill sign: blows without a sword (they land); thirty points a level (second level is 100); "you choose which one you hit" (not offered); the watchman "bars the stair" (he can be killed); bounty "pays" (experience only, unsaid).
- Lantern "burns on a word" (free Ignite).
- Fence "never gives it back" (he resells, and lists it before he has it).
- Hoard chest "opens to the strongroom's owner alone" (opens for anyone; take and put are what is locked).
- Hedge-wizard: "Read, then come back" (no return needed).
- Golem slate: "minds both together" (nothing shows it).
- Loft: "a hearth smokes" against "A cold hearth".
- Inn sign: "when a door will not open, the words in the room say why" (refusals say only "closed").
- Tide Pools: "the sky, the water and the shore each tell you something" (not touchable when I was there).
- Low Wardle sign: Tam's "news of the road" (he says nothing to the player).

Mechanics the game has and the showcase did not show me (docs/TOOLBOX.gen.md; "none" there, or no declaration found by a keyword search of the cartridge, so verify): emote, escort, patrol, transport and fast travel, bleed with bandage (the boar's bleeding is a plain status with a poultice), water and swimming, expedition, ranged combat, durability and repair, crafting quality, unidentified items, curses and blessings, hirelings, loot tables, critical hits, item affects and finger slots, trial, mounts and terrain cost, tracks, disguise and recognition, protect objective, decay (a salmon and corpses lay a day unchanged), dream hooks, ancestry choice, group. Present in files but not met in play: random encounters, world event phases, the away recap, quest hints.

## What was good

- Saves: every reload and the reopen came back exact, even mid-death.
- The law loop: seen theft, wanted chip, arrest at the door, jailer, grate, drain, clerk striking the name, hiding then lifting unseen.
- The lever and dial puzzle with note and slate; bolts that say right from wrong.
- Tide gate, night search for the cleft, rope drop, moon door: each promise of the Tidewater sign held.
- Nell turning her back; the Reeve not looking up; the keeper's line changing with each death; cowering goblins; the goblin that runs to the next room and can be followed.
- Clear refusals where they exist: "need 1 ash", "Needs level 2 and CHA 7.", "You need two logs to saw.", "need 3 pennies", "It's not yours.", "The vault holds too little of yours."
- Dark crypt; night, dawn and death colours; the chronicle as an idea; poultice, bitters, draught, stew all do what they say.
- Price that rises as the shelf empties; hens that lay; a plot that sprouts.
