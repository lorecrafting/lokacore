import { validAttempts } from '../../../kernel/ts/src/mechanics/dialogue/behavior.ts';
import type { EntityId } from '../../../kernel/ts/src/contracts.gen.ts';
import { same } from '../../../kernel/ts/src/foundation/compose.ts';
import { validate } from '../../../kernel/ts/src/foundation/validate.ts';
import { bind, openable } from '../../../kernel/ts/src/mechanics/dialogue/shared.ts';
import { refString, type ChoiceRow, type World } from '../../../kernel/ts/src/runtime/decision.ts';

const invalid = () => {
  throw new SyntaxError('malformed JSON: inconsistent bound item return');
};

// A row's shape and bindings are checked. Who wrote a fact or moved an item is not inferred from
// state: a reaction, a book, a death or a theft reaches the same state lawfully, so a forged holder
// or fact loads and plays on (loka-vduxr.10).
export function dialogueSave(world: World) {
  for (const id of Object.keys(world.state.containers))
    if (holderLoop(world, id as EntityId)) invalid();
  for (const [id, row] of Object.entries(world.state.choices ?? {}))
    if (row?.source?.kind !== 'scene') checkRow(world, id, row);
}

// A holder cycle hangs the kernel's holder walks at launch.
function holderLoop(world: World, item: EntityId) {
  const seen = new Set<string>();
  for (let at: string | undefined = item; at; at = world.state.containers[at as EntityId]) {
    if (seen.has(at)) return true;
    seen.add(at);
  }
  return false;
}

export function checkRow(world: World, id: string, row: ChoiceRow) {
  if (
    !row ||
    validate('ContinuationId', id).length ||
    validate('DefinitionRef', row.source).length ||
    row.actor_id !== world.character ||
    !Number.isSafeInteger(row.opened_revision) ||
    row.opened_revision < 0 ||
    !['pending', 'resolved', 'closed'].includes(row.status) ||
    !Array.isArray(row.roles) ||
    row.roles.some((r) => validate('RoleBinding', r).length)
  )
    invalid();
  const d = world.cartridge.dialogues?.[refString(row.source)];
  if (
    !d ||
    row.beat !== d.key ||
    !same(
      row.roles.filter(
        (r) =>
          !d.quest ||
          !world.cartridge.quests?.[refString(d.quest)]?.exchange ||
          !/^(outgoing|incoming)_\d{2}$/.test(r.role),
      ),
      bind(world, d),
    ) ||
    !openable(world, d, row.choice_ids) ||
    !validAttempts(row, d) ||
    (row.status === 'resolved'
      ? !row.choice_id || !d.choices[row.choice_id] || !row.choice_ids.includes(row.choice_id)
      : row.choice_id !== undefined)
  )
    invalid();
}
