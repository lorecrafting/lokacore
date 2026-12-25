# Owner decision: a person's and a thing's own line in the room — 2026-12-24

Written 2026-12-24 in Claude Code (PM), from the owner's messages of that day (Beads `loka-a3juf`).

Owner (paraphrased): there are three texts, as in LegendMUD. The short one says somebody is here
("Hob is here."). The long one says what they are doing ("Hob is here, wiping a bar."), and is what you see
when you are in the same room. The detailed one is what you read when you click on them and look.

The PM asked where long lines go, since everybody stood in one sentence. The owner took the PM's layout.

## Effect

1. **Its own line.** A person or thing whose author wrote a `room_line` stands on a line of its own in the
   room, its name the link to its page. Lines are never joined into a paragraph. People are one group and things another, with
   no space between the lines of a group and one gap between the two (owner, on seeing the pictures).
2. **The rest are gathered** as before into one sentence, after the own lines of their group. Several of a
   kind are counted ("Three wolves are here."), and things that share one line are gathered.
3. **Only while it is true.** The line shows where the author put the person or thing. One that was carried
   elsewhere, is in a fight, or whose name has changed with its mood is gathered. A creature made by a spawn has
   its line wherever it roams (owner, the same day): one wolf shows it, three are counted. Another line can be
   written for a room, a condition or both (`room_line_variants`), so each stop of a person's schedule can have its
   own; in Build the pencil offers it in that room (`Add a line for this room`; owner, the same day).
4. **Optional.** A blank line (`~`) means none: Checks does not list it and a release compile accepts it.
5. **In Build** the line has its own pencil and is written where it stands.

This replaces two earlier choices: that everybody is one sentence (picks mvl9864n2qi8, mvl9q99wzm29), which now
holds for those without a line; and that a person's room line has no variants
([2026-10-30](owner-decision-moods-ambient-emotes-2026-10-30.md), Effect 1).
