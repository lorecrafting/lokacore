// The areas by name (docs/system/book-ui.md, Author mode): the one a room moves to, and the rooms a rule is for.
import { Text, View } from 'react-native';
import type { MapRoom } from '../../../../kernel/ts/play/map.ts';
import { type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { id, makes, set, type At, type Obj, type Step } from './formwrite.ts';
import { areaName } from './homes.tsx';
import { held, known } from './known.ts';
import { KINDS } from '../../../../kernel/ts/play/kinds.ts';
import { caption } from './order.ts';
import { ed, run } from './roomedit.tsx';
import { field } from './world.tsx'; // a cycle: read at render time only

const WORDS = { none: 'No area', move: 'Move to area' };
const areas = () => [...new Set(known.rooms.flatMap((r) => r.area ?? []))];
const named = (k: string) => (k ? areaName(k) : WORDS.none);

/** Move to area: the room's area by name, any other of the world's, none, or a new one. */
export const moveTo = (r: MapRoom) => {
  const taken = held().flatMap((t) => (t.dir === 'areas' ? [t.key] : []));
  const go = () => void run(() => ed.moveNew(r, known.nodes, taken));
  const pick = {
    kind: 'area',
    keys: ['', ...new Set([...areas(), ...taken])],
    name: named,
    add: { one: 'area', go },
  };
  return (
    <View key="move">
      <Text style={{ ...type.small, color: ink('dim') }}>{WORDS.move}</Text>
      {field(`area ${r.key}`, WORDS.move, r.area ?? '', pick, (k, busy) =>
        run(() => ed.move(r, k || null), busy),
      )}
    </View>
  );
};

/** The rooms a rule is for: an area's, or those that list a zone (zones.ex). */
export const zoneField = (read: (file: string) => unknown, at: At, p: Step[], v: string) => {
  // ponytail: reads each room's file once, while this field is drawn; a list in the compile when a world has hundreds
  const own = known.rooms.flatMap((r) => {
    const doc = (r.file && read(r.file)) as Obj | undefined;
    return ((doc?.rooms as Record<string, Obj>)?.[r.key] ?? doc)?.zones ?? [];
  }) as string[];
  const area = KINDS.find((k) => k.dir === 'areas')!;
  return field(
    id(at, p),
    caption(p, v),
    v,
    {
      kind: 'area',
      keys: [...new Set([...areas(), ...own])],
      name: areaName,
      add: { one: area.one, go: () => void makes(at, p, area) },
    },
    (k, busy) => set(at, p, k, busy),
  );
};
