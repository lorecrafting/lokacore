// The Room sheet's exit actions (design §7, slice 2.1): Door, Lock, One-way and Delete, the map's
// gestures (kernel/ts/play/mapedit.ts) run through roomedit.tsx; no words are written here.
import type { MapRoom } from '../../../../kernel/ts/play/map.ts';
import { BACK, freeKey } from '../../../../kernel/ts/play/mapedit.ts';
import { ed, run, type Node } from './roomedit.tsx';
import { act, greyed, rare } from './sheet.tsx';

// placeholders: the owner writes these words
const WORDS = {
  door: 'Door',
  lock: 'Lock',
  barred: (key: string) => `already has ${key}`,
  oneWayOnly: 'one-way: no way back',
  oneWay: 'One-way',
  unlink: 'Remove',
};

/** An exit's actions: Door and Lock (a new closed or locked barrier on both faces; greyed where
 * mapedit `barrier` refuses), One-way (drops the way back) and Delete (both legs). */
export const exitActs = (r: MapRoom, dir: string, rooms: MapRoom[], nodes: Node[]) => {
  const e = r.exits.find((x) => x.dir === dir);
  const there = rooms.find((x) => x.key === e?.to);
  const why = e?.barrier
    ? WORDS.barred(e.barrier)
    : there?.exits.some((x) => x.dir === BACK[dir] && x.to === r.key)
      ? ''
      : WORDS.oneWayOnly;
  const bar = (label: string, locked: boolean) =>
    why
      ? greyed(label, locked ? '' : why, label) // the reason once, on Door
      : act(label, () => {
          const key = freeKey('barrier', 'barrier', nodes, []);
          void run(() => ed.barrier(r, dir, rooms, key, locked));
        });
  return [
    bar(WORDS.door, false),
    bar(WORDS.lock, true),
    act(WORDS.oneWay, () => void run(() => ed.oneWay(r, dir, rooms))),
    rare(WORDS.unlink, () => void run(() => ed.unlink(r, dir, rooms))),
  ];
};
