# PM decision: death passes time (2026-12-29)

**Owner's ruling** (paraphrased; 2026-11-01, reconfirmed 2026-12-29): a player who dies wakes in a
natural place of healing some hours later, the hours set by the cartridge, and a healer is there.

**So** death is the one exception to [fixed time](owner-decision-fixed-time-2026-10-03.md), which had
removed the shrine-retrieval time jump. Nothing else a player does moves the clock.

- `world.death.wake_after` (game seconds) sets the hours; a world without it is unchanged. It needs
  the real clock.
- The hours pass as hours away do: jobs run in order, nobody starts a fight, and quest deadlines run
  and may fail. The player's hp cannot fall, and no line is told until the waking.
- Natural recovery adds to `restore`; there is no second restore. A corpse set to decay sooner is
  gone before the player wakes.
- The new event `player_woke` lets the world greet the player by who is there at the waking.

Mechanics: [Waking later](../system/mechanics.md#waking-later-loka-czoln), Beads `loka-czoln`.
