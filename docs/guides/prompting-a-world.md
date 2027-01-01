# Prompting a world

How to ask an AI (Claude Code, opened in this repo) to build part of the game. Think of it as a shot
list for a film: you say what must happen, how it should feel and what must not go wrong. The AI
builds the set. You write every word the player reads
([owner decision](../decisions/owner-decision-handwritten-prose-2026-10-31.md)).

The AI follows the [build-world skill](../../.claude/skills/build-world/SKILL.md): which command to run
when, and the known traps. Start your prompt with `/build-world`.

The prompts were tried on one five-room world, not yet on a full part of the story. When one works
better after a change, change it here. The examples use Part 1 of the
[prologue outline](../worldbuilding/notes/prologue-outline-2026-10-30.md); details the outline does
not give (such as what happens if the player skips Dov) are made up to show the shape.

## The order

Work on one part of the story at a time, about 8 to 12 rooms. Say yes to each step before the next.

1. **Beats.** What happens in this part. The AI keeps them in the cartridge's `outline.json`, so it can
   show you later which beats are built and which are missing.
2. **Places.** Only the rooms those beats need, plus a few for breathing space.
3. **Map.** Exits and positions. Look at it in Build and fix it now, while it is cheap.
4. **People and things.** Who stands where, and what can be touched.
5. **Quests and conversations.** One at a time.
6. **Your words.** The AI leaves `~` wherever the player will read something. You fill it in.
7. **Play it.** The AI plays every path, then you play it.

Play matters most: a quest that can never be finished can still compile without a warning. The AI makes and
connects things; you write the words, look at the map and make small fixes in Build. Don't let both
change the same file at once.

Don't start from coordinates: that gives you rooms with no reason to exist. Don't ask for the whole
world at once: that gives you a generic one.

## What to spell out, what to leave open

| Be exact about | Leave to the AI |
|---|---|
| What starts it, and what must be true first | How many rooms |
| What changes afterwards | Exact positions on the map |
| What happens if the player refuses, or does it in the wrong order | File names |
| What must never happen | Which existing mechanic to use |
| The feeling of a place or a moment | How the pieces are wired together |

A feeling is a real instruction. "The Spring should feel secluded" tells the AI to give it one way
in. "Make it atmospheric" tells it nothing.

## The card

One card describes one part of the story. Fill in what you know and leave the rest: the AI asks
about the gaps. Each line is something a trial had to guess. Leave out `Way`, `Skill` and `State` when the part has none.

```
Part            name; beats n to m; starts in <room>
Beats           n. what happens | where | who | needs beat k | plants / pays
Place           name | for beats | feel, as a map rule (one way in, seen early but closed) | touch
                | who is here | changes when <beat>: what reads differently
Person          name | where | first talk and later talk? | gives / receives what | changes when <beat>
                | notes for your lines (wants, would never): the game does not show these
Way             into or through a place: what bars it | every answer to it: an hour, a thing, a skill, a state
                | what a player with none of them does | what it costs
Skill           name | its tree | who teaches it | what opens it (the one before, a gift, a task) | what counts as practice
State           name (asleep, wet) | what sets it | what reads it | what ends it
Quest           starts | player must | ends | if refused | if wrong order | if tried early
                | its item: may be dropped? given away? | must never happen
Conversation    opens when | topics | all askable in one sitting? | remember
                | leaves without answering | second visit
Not in this part
```

The trial's card, filled:

```
Part            Bellford; beats 1 to 6; starts at the landing
Beats           1 arrive, meet Odo | landing | Odo
                2 the bell has no rope | shrine | plants: bell
                3 Ysa asks for the rope | shrine | Ysa | needs 2
                4 fetch it | hut
                5 hand it over, ring | shrine | Ysa | needs 3, 4 | pays: bell
                6 Odo has heard it | landing | Odo | needs 5
Place           shrine | 2, 3, 5 | end of a climb: one way in | touch: the bell | Ysa
                | changes when 5: the room and the bell read differently
Place           hut | 4 | off the path, abandoned | touch: a shelf | nobody | holds the rope
Person          Odo | landing | first and later | nothing | changes when 5: reads differently
                | notes: in a hurry, curious about you
Person          Ysa | shrine | one talk, by quest state | receives the rope
                | notes: would never fetch it herself
Quest           starts: yes to Ysa | must: bring the rope | ends: she takes it
                | refused: she asks again | wrong order (rope first): she still asks, then takes it
                | tried early (ring with no rope): refused, with a reason
                | the rope: may be dropped and picked up again; may not be given away
                | must never: the bell can never be rung
Conversation    Odo, first | opens: first talk | topics: the river, Ysa
                | one topic, then it becomes the later talk | remember: asked about Ysa
                | leaves without answering: still the first talk next time
                | second visit: shorter; the Ysa topic only if asked before
Not in this part  the ferry leaving
```

> /build-world Build this card. First tell me the steps in plain words and every gap you see. Write
> no files until I say yes.

## The scripts

For one piece at a time. Copy one, change the words, paste it in. Start a new session for each part of the story.

### 1. The map

> /build-world Read the prologue outline, Part 1 (beats 1 to 9). Propose the smallest map that carries
> these beats. Don't write files yet.
>
> Show me a sketch of the map, then a table: room, beats it serves, exits, who is there, touchable
> things, what changes later.
>
> The Spring should feel secluded. The tree line should be visible early but closed. No dead ends
> without a reason.
>
> Use only existing mechanics. Write no player-facing text; use `~`. Ask me about anything the
> outline leaves open.

When it looks right:

> Yes, build the rooms and exits only, and put the beats in outline.json. Compile it with placeholders
> allowed, then tell me how to open it in Build.

### 2. One room

> Room: the Spring.
> **For:** beat 6, where the player first feels the Pulse.
> **Feels:** secluded, warm, a little too quiet.
> **Touch:** the water, the stone lip, the moss.
> **Who is here:** Thera, once the player has met Maren.
> **Changes later:** in Part 2 the water goes cold.
>
> Leave every line as `~`, and tell me which lines I need to write.

### 3. One person

> Person: Dov.
> **Wants:** the fruit, more than he admits.
> **Is usually:** by the memorial, picking fruit.
> **Player can:** talk to him, take the fruit he offers.
> **Knows:** that nobody eats before the rite.
> **Would never:** say he is hungry.
> **Changes later:** he starts hiding fruit in Part 2.
>
> Tell me which of these the game can show today and which it can't. Then build the ones I pick.

### 4. One quest

> Build beat 7, the fruit.
> **Starts:** the player talks to Dov after visiting the memorial.
> **Happens:** Dov gives them one fruit. They can't eat it before the rite.
> **Ends:** at the rite in beat 9, when they eat it.
> **If they try early:** refuse, with a reason.
> **If they skip Dov:** the rite still works, and someone else hands them fruit.
> **The fruit:** may not be dropped or given away.
> **Must never happen:** losing the fruit and getting stuck.
>
> First tell me the steps in plain words and any gaps you see. After I say yes, build it, compile
> it, and play every path, including the wrong order.

The "if they" and "must never happen" lines matter most. That is where quests usually break.

### 5. One conversation

> Conversation: Thera at the Spring, beat 6.
> **Opens when:** the player first talks to her there.
> **Must land:** she feels she was waiting for you.
> **Player can:** ask about the Pulse, ask about the pendant, or say nothing.
> **Remember:** whether they asked about the pendant.
> **Second visit:** a shorter version, never the first one again.
>
> Build the shape as a `.scene` file with `~` for every line. Beside your answer, not in the file,
> note what each line needs to do so I can write it.

Then write the lines yourself, using [Write a scene](writing-the-game.md#write-a-scene).

### 6. Break it

> Play Part 1 the way a careless player would: skip people, go the wrong way, refuse everything, drop
> things, give things away, come back later. Run roam too, long enough to finish the quests. List where I can get stuck, where nothing answers
> me, and any text that promises something the game doesn't do. Don't fix anything yet.

## When the answer is wrong

Say what you felt, where, and what you wanted instead. One problem at a time works best.

- Weak: "This area is boring, make it better."
- Strong: "Walking from the Heartwood to the Spring takes three rooms where nothing happens. Make it
  one, and put something there that hints at the shadow in beat 9."

If it keeps missing, ask it to say the plan back in plain words before it changes anything.

## Useful to know

- `bin/loka todo cartridges/<name>` lists the lines you still have to write. Ask the AI for the same
  list with what each line is for.
- `bin/loka story cartridges/<name>` compares the beats with what is built.
- `bin/loka check cartridges/<name>` replays your saved checkpoints and the paths the AI kept, and says what broke.
- If the AI says it needs a new mechanic, ask first: "What is the closest thing we can do with what
  exists?"
- This repository is public. Say "don't commit or push the prologue" if you ask for a commit.
- Tools, previews and Build are in [Writing the game](writing-the-game.md).
