// Where a person or item starts, moved by a pick (card.ts `placement`, world_card.ts `choices`, picked from world.tsx
// `field`) that mapedit.ts `put` writes.
import { View } from 'react-native';
import { choices, reachable } from '../../../../kernel/ts/play/world_card.ts';
import { space } from '../../book/tokens.ts';
import { known } from './known.ts';
import { ordered } from './refs.ts';
import { ed, row, run } from './roomedit.tsx';
import { act } from './sheet.tsx';
import { field } from './world.tsx';

const HOLDER: Record<string, string> = { room: 'Room', npc: 'Person', item: 'Item' };
const chosen = new Map<string, string>(); // an item's holder kind picked (by `dir:key`), until it moves

/** An item's holder kinds, then the holder field: a pick of the keys of that kind the file may
 * name, a press or an exact key moving it there. */
export function holderForm(
  dir: 'npcs' | 'items',
  key: string,
  file: string,
  now: { kind: string; key?: unknown },
) {
  const holder = chosen.get(`${dir}:${key}`) ?? now.kind;
  const keys = choices(holder, reachable(known.nodes, known.story, file)).filter(
    (k) => holder !== 'item' || k !== key, // not inside itself (CONTAINMENT_CYCLE)
  );
  const move = (v: string, busy: string) =>
    run(() => ed.put(file, dir, holder, v).then(() => void chosen.delete(`${dir}:${key}`)), busy);
  return [
    dir === 'items' ? (
      <View key="kinds" style={row}>
        {['room', 'npc', 'item'].map((k) =>
          act(
            HOLDER[k],
            () => (chosen.set(`${dir}:${key}`, k), known.redraw()),
            undefined,
            k,
            k === holder, // the picked kind, said to a screen reader too
          ),
        )}
      </View>
    ) : null,
    <View key="holder" style={{ paddingHorizontal: space.md /* mutate-skip: layout */ }}>
      {field(
        `put:${dir}:${key}:${holder}`,
        HOLDER[holder],
        holder === now.kind ? String(now.key ?? '') : '',
        {
          kind: holder,
          ...ordered(holder, keys, known.nodes, known.story, known.rooms, known.here()),
        },
        move,
      )}
    </View>,
  ];
}
