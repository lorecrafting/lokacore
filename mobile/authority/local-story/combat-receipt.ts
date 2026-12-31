import type { DomainEvent } from '../../../kernel/ts/src/contracts.gen.ts';
import { validate } from '../../../kernel/ts/src/foundation/validate.ts';
import type { Accepted } from '../../../kernel/ts/src/runtime/decision.ts';
import type { Opener } from '../../packages/game-view/session.ts';
import { scope, type Story } from './save.ts';
import { corrupt, unreadable } from './store.ts';

/** The first line of the room reached (loka-glj8), the flight's run-in or the death's waking: a
 * fight's page keeps the lines before it. Only a fight's receipt carries it; a death off the
 * fight (a bleed) keeps every line in the room log. */
export const arrival = (s: Story, lines: NonNullable<Accepted['narration']>) => {
  const woke = s.world.cartridge.world?.death?.narration?.woke;
  const at = lines.findIndex((l) => l.key === 'combat.ran_in' || l.key === woke);
  return at > 0 ? { arrival: at } : {};
};

export function defenseEvidence(events: readonly DomainEvent[]) {
  if (!Array.isArray(events) || events.some((e) => typeof e?.payload?.type !== 'string'))
    throw new SyntaxError('malformed JSON: invalid committed event evidence');
  for (const e of events) {
    const p = e.payload;
    if (
      p.type === 'attack_result' &&
      'prevented_by' in p &&
      (validate('EventPayload', p).length || p.hit !== false || p.loss !== 0)
    )
      throw new SyntaxError('malformed JSON: inconsistent defense evidence');
  }
}

const openers = new WeakMap<Story, Map<string, Opener | undefined>>(); // the Combat page asks each render

// The receipt whose encounter.open op opened this encounter (book-ui.md, Live combat response). Attack, cast and
// perform are the player's commands that open one (combat engage, a spell's fight-back), but for one opened by an
// NPC they did not target and that came in the same decision (disposition.attacks_on_arrival); any other (a move
// into a hostile, a run job, an expedition) is the NPC's. None after a replaced world.
export function opener(s: Story, encounter_id: string): Opener | undefined {
  const known = openers.get(s) ?? openers.set(s, new Map()).get(s)!;
  const id = `${scope(s)} ${encounter_id}`; // a new game is a new lineage, its ids minted afresh
  if (known.has(id)) return known.get(id); // an opening receipt never changes
  if (s.db.isInTransactionSync()) return undefined; // its rows may be uncommitted
  let found: Opener | undefined;
  try {
    const r = s.db.getFirstSync<{ type: string; npc_id: string; came: number }>(
      `SELECT json_extract(command, '$.payload.type') AS type, json_extract(o.value, '$.npc_id') AS npc_id,
       json_extract(command, '$.payload.target_id') IS NOT json_extract(o.value, '$.npc_id')
       AND EXISTS (SELECT 1 FROM json_each(response, '$.delta.ops') m WHERE json_extract(m.value, '$.op') = 'entity.transfer'
         AND json_extract(m.value, '$.entity_id') = json_extract(o.value, '$.npc_id')) AS came
     FROM receipt, json_each(response, '$.delta.ops') o
     WHERE scope = ? AND instr(response, ?) AND json_extract(o.value, '$.op') = 'encounter.open'
       AND json_extract(o.value, '$.encounter_id') = ?`,
      scope(s),
      encounter_id,
      encounter_id,
    );
    if (r)
      found = {
        npc_id: r.npc_id,
        player: !r.came && ['attack', 'cast', 'perform'].includes(r.type),
      };
  } catch (e) {
    if (!unreadable(e) && !corrupt(e)) throw e; // a damaged older receipt opens; a throw here leaves no page to start over from
  }
  known.set(id, found); // asked outside a transaction, its opening receipt is committed or never was
  return found;
}
