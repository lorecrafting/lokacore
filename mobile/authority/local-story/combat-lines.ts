// Which of a receipt's lines are its fight's.
import type { TextKey } from '../../../kernel/ts/src/contracts.gen.ts';
import { engaged } from '../../../kernel/ts/src/mechanics/combat/shared.ts';
import { fallLine } from '../../../kernel/ts/src/mechanics/death/lines.ts';
import { ticksOf } from '../../../kernel/ts/src/mechanics/status/shared.ts';
import type { Accepted, World } from '../../../kernel/ts/src/runtime/decision.ts';
import type { NarrationRecord, RoundMark } from '../../packages/game-view/session.ts';

type Lines = NonNullable<Accepted['narration']>;
const bleedKeys = (w: World) =>
  Object.values(w.cartridge.bleeds ?? {}).flatMap((bleed) => Object.values(bleed.narration));
// A move's words, its strike's and its reason when dropped: only a round tells them.
const moveKeys = (w: World) =>
  Object.values(w.cartridge.scripted_actions ?? {}).flatMap(({ target, reason, outcomes }) =>
    target.kind === 'move'
      ? [
          reason,
          ...Object.values(outcomes).map((o) => o.narration.actor),
          ...Object.values(target.strike?.narration ?? {}),
        ]
      : [],
  );
// A player's death that closes no encounter is the dead page's, whose log is the room's (book-ui.md,
// Dead page); its key is the room's even on a receipt that also ran rounds (loka-kgd.222).
const offFightFall = (w: World, d: Accepted) =>
  d.events.some((e) => e.payload.type === 'entity_died' && !e.payload.victim_definition) &&
  !d.delta.ops.some((o) => o.op === 'encounter.close')
    ? fallLine(w)[0]?.key
    : undefined;

/**
 * Combat lines: a receipt opening an encounter (book-ui.md, Opening), attack, pack, move, skip, bleed.
 * A bleed's and a bandage's are the fight's only while one is on; `ever` leaves them out, for a
 * reader who asks what a line is once no fight is (receipt-keep.ts).
 */
export function combatLines(w: World, d: Accepted, lines: Lines, ever = false) {
  const root = d.delta.ops.some(
    (o) =>
      o.op === 'encounter.open' ||
      (o.writer_group === 0 &&
        o.op === 'encounter.close' &&
        ['engaged', 'fled'].includes(d.outcome)),
  );
  const combat = w.cartridge.world?.combat;
  // Every key a round can say: its strike words, its tiers and its foe's condition (loka-kgd.202).
  const keys = d.events.some((e) => e.payload.type === 'attack_result')
    ? [
        ...Object.values(combat?.narration ?? {}),
        ...(combat?.tiers ?? []).flatMap((t) =>
          Object.values(t).filter((v) => typeof v === 'string'),
        ),
        ...(combat?.conditions ?? []).map((c) => c.text),
      ]
    : [];
  const packKeys = Object.values(w.cartridge.populations ?? {}).flatMap((plan) => {
    const n = plan.pack?.narration;
    return n
      ? [n.helper_joined, n.primary_changed, n.pack_withdrew, ...Object.values(n.enemy_fled)]
      : [];
  });
  const fall = offFightFall(w, d);
  return lines.flatMap((line, i) =>
    (root ||
      keys.includes(line?.key) ||
      packKeys.includes(line?.key) ||
      moveKeys(w).includes(line?.key) ||
      line?.bindings?.status !== undefined || // only a status-skipped blow binds status (x6t.30)
      (!ever && bleedKeys(w).includes(line?.key) && !!engaged(w, w.body)) ||
      (!ever && d.outcome === 'bandaged' && d.encounter_id === engaged(w, w.body)?.id)) &&
    line?.key !== fall
      ? [i]
      : [],
  );
}

/** What a fight's lines tell, by key, in a world whose player lines up moves (book-ui.md, Rounds). */
function roundMarks(w: World, lines: Lines) {
  const combat = w.cartridge.world?.combat;
  if (!combat?.queue) return {};
  const words = combat.narration;
  const marks: readonly (readonly [RoundMark, readonly (string | undefined)[]])[] = [
    ['harm', [words.npc_hit, ...(combat.tiers ?? []).map((t) => t.npc_hit)]],
    // a bleed is only ever the player's (bleed/job.ts); its end is no harm
    [
      'harm',
      Object.values(w.cartridge.bleeds ?? {}).flatMap(({ narration: n }) => [
        n.applied,
        n.refreshed,
        n.tick,
      ]),
    ],
    // `applied` and `tick` are the player's alone (status/shared.ts, job.ts); one that heals is no harm
    [
      'harm',
      Object.values(w.cartridge.statuses ?? {}).flatMap((status) =>
        ticksOf(status).some((t) => t.per_tick < 0)
          ? [status.narration.applied, status.narration.tick]
          : [],
      ),
    ],
    [
      'dropped',
      Object.values(w.cartridge.scripted_actions ?? {}).map((a) =>
        a.target.kind === 'move' ? a.reason : undefined,
      ),
    ],
    ['count', Object.entries(words).map(([k, v]) => (k.includes('_volley') ? v : undefined))],
    ['condition', (combat.conditions ?? []).map((c) => c.text)],
  ];
  const round = lines.flatMap((line, i) => {
    const mark = marks.find(([, keys]) => keys.includes(line?.key))?.[0];
    return mark ? [[i, mark] as const] : [];
  });
  return { round: Object.fromEntries(round) };
}

/** Where a receipt first tells a death: a foe's has one key, the player's the death's own or combat's. */
function deathLine(w: World, lines: Lines) {
  const words = w.cartridge.world?.combat?.narration;
  const keys = [words?.npc_died, words?.player_died, fallLine(w)[0]?.key];
  const at = lines.findIndex((l) => l?.key !== undefined && keys.includes(l.key));
  return at < 0 ? {} : { death_line: at };
}

// A line told in another wording of its key counts as that key (kernel alternates.ts, vary).
function asDeclared(w: World, lines: Lines): Lines {
  const keys = Object.entries(w.cartridge.alternates ?? {});
  return lines.map((line) => {
    const key = keys.find(([, more]) => more.includes(line.key))?.[0];
    return key ? { ...line, key: key as TextKey } : line;
  });
}

/** What a narration record says of its receipt's fight: its lines, what they tell, and its first death's. */
export function fightMarks(
  w: World,
  d: Accepted,
  lines: Lines,
): Pick<NarrationRecord, 'combat_lines' | 'round' | 'death_line'> {
  const declared = asDeclared(w, lines);
  const combat_lines = combatLines(w, d, declared);
  return {
    ...(combat_lines.length && { combat_lines, ...roundMarks(w, declared) }),
    ...deathLine(w, declared),
  };
}
