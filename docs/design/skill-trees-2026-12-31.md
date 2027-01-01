# The skill trees: a full set (proposal, 2026-12-31)

Status: **proposal, waits for the owner.** They asked for complete trees: more combat, a mage, a healer, a voice or mind
art, and crafting with herbs, potions and weapon making. All names are working names. Nothing here is story text.

It builds on the [abilities design](../game-design/abilities-design-2026-10-23.md) and
[how fighting skills grow](../decisions/owner-decision-fighting-skills-2026-12-31.md). If approved, it replaces the six
starting professions of that design's section 1.1 and absorbs the
[first fighting tree](combat-round-2026-12-31.md#14-the-fighting-skill-tree).

## 1. Shape

- **No classes.** A mage is whoever learned the mage's tree. Anyone may mix; there is no limit for now.
- **Four families,** the prologue's four basics grown up: Guarding, Words, Tending, Making. What the player learned aboard
  the ark is the first lesson of each family.
- **One tree** = a free first lesson, three lines of three boxes, and a master box that needs the end of every line.
  Thirteen trees: 117 boxes in lines, 13 first lessons, 13 masters.
- **A box gives a new thing to do,** not a bigger number. Practice makes it ready; a teacher or quest opens it.

## 2. Guarding: the fighting trees

| Tree | Line | 1 | 2 | 3 |
|--|--|--|--|--|
| Fighter | Blade | Strong blow | Quick cuts | Finishing blow: on a badly hurt foe |
| | Heavy arms | Bash: may stun | Sunder: the foe is easier to hurt | Sweep: hits the whole pack |
| | Spear and staff | Keep away: the foe hits less | Trip: the foe loses its turn | Brace: hurts a foe as it strikes |
| Guardian | Stand | Guard (free) | Hold firm | Unshaken: no fear, no stun |
| | Shield | Shield up | Shield bash | Cover: takes a friend's blow |
| | Rally | Taunt: the foe turns to you | Battle cry: friends hit better | Last stand: once, stay up at 1 health |
| Open hand | Strike | Break: stops a big attack | Flurry | Pressure point: a long stun |
| | Grip | Throw | Lock: the foe cannot flee | Disarm |
| | Breath | Steady breath: regain stamina | Hard skin | Still mind: throws off fear and hush |
| Hunter | Bow | Aimed shot | Double shot | Pinning shot |
| | Tracking | Read tracks | Quiet step | Strike from hiding |
| | Traps | Find a trap | Disarm a trap | Set a snare |

## 3. Words: the magic trees

| Tree | Line | 1 | 2 | 3 |
|--|--|--|--|--|
| Elementalist (mage) | Fire | Kindle: light and lamps | Fire bolt | Burning: harm over time |
| | Water | Douse | Frost: a slower foe | Mist: harder to see or hit |
| | Earth and storm | Stone skin | Shock: a stun | Quake: the whole pack |
| Singer (voice) | Song | Heartening song | Lullaby: calms or sleeps | War song |
| | Voice | Hush: a caster cannot cast | Shout: a foe runs | Ringing word: breaks a big attack |
| | Tales | Win someone over | Draw out a secret | Legend: a name known before you come |
| Listener (mind) | Sense | Feel a mood | Hear a thought: an extra line | Know a lie |
| | Calm | Soothe a beast | End a fight by words | Clear a troubled mind |
| | Veil | Pass unnoticed | Confuse | Be forgotten: leave a fight clean |

**The Listener does not control minds.** The lore gives deep power only to a quiet mind, and its draft says the wardens
cannot command minds ([source and access](../worldbuilding/02-magic/source-and-access.md),
[lore draft](../worldbuilding/notes/abilities-lore-2026-10-23.md)). So this tree listens, calms and hides, and is the natural
road to the hidden warden order. Forcing a mind can be a later, dark path that leaves weight.

## 4. Tending: healing, herbs, food

| Tree | Line | 1 | 2 | 3 |
|--|--|--|--|--|
| Healer | Wounds | Bandage | Stitch | Field care: in a fight |
| | Cures | Draw poison | Break a fever | Lift a curse |
| | Care | Tend a friend | Watch over: heals while resting | Pull from the brink: a friend at 1 health, never the dead |
| Herbalist | Gathering | Know herbs | Careful harvest | Rare herbs: by season, hour or moon |
| | Potions | Healing draught | Strength draught | Clear-mind draught |
| | Powders and oils | Antidote | Sleeping powder | Blade oil |
| Provider | Fields | Sow and water | Richer harvest | Save seed |
| | Kitchen | Stew | Preserve | Feast |
| | Beasts and water | Fish | Keep animals | A beast that follows |

## 5. Making: the crafting trees

| Tree | Line | 1 | 2 | 3 |
|--|--|--|--|--|
| Smith | Weapons | Knife | Sword, axe, spearhead | A named blade |
| | Armour | Buckler | Helmet | Mail |
| | Upkeep | Sharpen | Mend | Reforge: a better quality |
| Woodworker | Timber | Fell and split | Joinery | Build a hut |
| | Bows and staves | Arrows, staff | Bow | War bow |
| | Fine work | Carve | Furniture | Instruments |
| Weaver | Cloth | Cord and bandage | Warm clothes | Cloak |
| | Leather | Cure a hide | Leather armour | Pack and quiver |
| | Stitching | Mend clothes | Dye | Festival dress: people treat you better |

**The chain,** so that no tree stands alone: hunters bring hides; ore and timber come from the land; weavers make
bandages for healers and clothes against the cold; woodworkers make handles and bows for fighters, and the lute the singer
needs; herbalists make draughts and blade oil; fighters wear weapons out, and smiths mend them. Offline, townspeople buy
and order within limits.

## 6. Mixed callings, later

Reached by two trees, each a small tree of three to five boxes: Spellblade (Fighter, Elementalist), War singer (Guardian,
Singer), Physician (Healer, Herbalist), Warden's road (hidden). None before the trees under them have been played.

## 7. What the engine can carry

Read from the specification, not tried in play.

| Works today, as content | Comes with the combat slices | New engine work |
|--|--|--|
| Learning, trees, teachers; crafts that spend things and give one; potions, songs, statuses, fear, hush, cures; fire, light and aimed spells; tracking, hiding, traps; farming, cooking, fishing; persuading | Every move in a fight, practice by wins, taunt (`goes_for`), ending a fight by words, whole packs striking | **A.** One effect on a whole pack or all friends (Sweep, Quake, War song) |
| | | **B.** Practice by casting: a spell checked against its target |
| | | **C.** Quality that changes a weapon; today good and poor work differ in name only |
| | | **D.** Mending one's own gear, and wear on armour; today only a paid service mends, and only weapons wear |
| | | **E.** Blade oil: a wound that also poisons |
| | | **F.** Herbs spent by a spell (`loka-kgd.83`) |
| | | **G.** Healing or covering a friend: to be checked |

A craft hands out things from a stock the author filled; nothing is made from nothing. A smith can therefore make a set
number of swords until the stock is refilled on its schedule.

## 8. Order

Each tree first gets its first lesson and its first two columns in the showcase, is played, and only then its third column
and master. Large trees that nobody has played are the mistake to avoid: Galaxies was later cut down for its weight
([Koster notes](../rnd/koster-design-lessons-2026-10-15.md)).

1. **Healer and Herbalist**: mostly content that works today, and no wait for the save work.
2. **Fighter, Guardian, Open hand**, with the moves and the queue.
3. **Smith**, with C and D, so that fights and crafting feed each other.
4. **Elementalist and Singer**, with A and B.
5. **Listener and Hunter.**
6. **Woodworker, Weaver, Provider**: they extend the crafting the showcase already has.
7. Masters, then mixed callings.

The prologue keeps its own small roster of four basics; these trees open after the landing.

## 9. Questions for the owner

1. Thirteen trees in four families, without classes? *Recommended.*
2. A Listener that reads, calms and hides, but does not control minds? *Recommended.*
3. Start with Healer and Herbalist? *Recommended.*
