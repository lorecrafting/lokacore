// The page of a room the player is not in (loka-vssri; the mock-up, docs/design/build-quiet.html): its words as the player reads
// them, its ways out, who and what starts there, and what happens there. Drawn with quiet.tsx's parts; the room they are in is
// the Book's own page (here.tsx).
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { plain } from '../../../../kernel/ts/play/text.ts';
import { aboutKey, aboutRows } from './about.tsx'; // a cycle, as all below: read at render time only
import { formOf } from './first.tsx';
import { opened, toggle, type At } from './formwrite.ts';
import { given } from './given.ts';
import { addsHere, happens } from './homes.tsx';
import { inspected } from './inspected.tsx';
import { told } from './itempage.tsx';
import { held, known, type Room } from './known.ts';
import { openIn } from './one.ts';
import * as quiet from './quiet.tsx';
import { keyOf, nameOf, oneName, PLACED } from './refs.ts';
import { addTo, refusal, row } from './roomedit.tsx';
import { unplaced } from './unplaced.tsx';
import { act } from './sheet.tsx';
import { inUse, openTray, trayKey } from './tray.ts';
import { ways } from './ways.tsx';

const WORDS = {
  words: 'Edit the words',
  here: 'Who starts here',
  npcs: 'Person',
  items: 'Item',
  start: 'Here at the start: ',
};
let last: { ref: string; words: ReactNode } | undefined; // the words last drawn, and whose
/** Its words, a pencil away from their boxes, which stand open while one is unwritten; undefined while they are read. */
function read(r: Room): ReactNode {
  const f = r.file ? formOf(r.file) : null;
  // moved to another area its file has a new path: its last words stand while that one is read
  if (f === undefined) return last?.ref === r.ref ? last.words : undefined;
  const compiled = given?.canon()?.rooms as Record<string, { description?: string }> | undefined;
  const key = compiled?.[r.ref]?.description;
  const its = () => key && quiet.words(plain(given!.game.text(key) ?? '')); // as the game has them
  // one that an area's one file holds is read here; its words are written there
  if (!f) return key ? quiet.line(WORDS.words, false, undefined, its()) : null;
  const box = trayKey({ file: r.file } as At, ['words'], 'said');
  const look = told(f.at, f.doc.description);
  const parent = f.doc.extends !== undefined; // what it does not write is its parent's
  const bare = (w?: string) => w === '~' || (w === undefined && !parent);
  if (['name', 'description'].some((k) => bare(told(f.at, f.doc[k])))) return known.first(r.file!);
  const open =
    opened.has(box) || ['name', 'description'].some((k) => inUse(r.file!, [k], f.doc[k]));
  const body = open ? known.first(r.file!) : look === undefined ? its() : quiet.words(plain(look));
  return quiet.line(WORDS.words, open, () => openTray(open ? undefined : box), body);
}
/** Who and what starts in `r`, by name, each a way to its page; people first. */
export function startsHere(r: Room): string[] {
  const edges = known.story?.graph?.edges ?? [];
  const its = (kind: string) =>
    edges.flatMap((e) => (PLACED.has(e.path) && e.to === r.ref && e.from.includes(kind) ? [e.from] : [])); // prettier-ignore
  return [...new Set([...its(':npc/'), ...its(':item/')])];
}
/** `ref`'s name in the list of its own room `at`, which tells it from none of its twins there. */
const nameHere = (ref: string, at: string) =>
  oneName(ref, known.files, known.story, known.rooms)
    .replace(` (${at})`, '')
    .replace(`, ${at})`, ')');
const link = (ref: string, at: string): quiet.Value => {
  const leads = () => known.open(`${/:(\w+)\//.exec(ref)![1]}:${keyOf(ref)}`);
  return {
    text: nameHere(ref, at),
    key: ref,
    open: false,
    press: leads,
    leads,
  };
};
function starts(r: Room) {
  const all = startsHere(r);
  const at = nameOf(r.ref, known.story, known.rooms);
  if (!all.length) return null;
  const said = all.flatMap((ref, i) => [
    i ? (i === all.length - 1 ? ' and ' : ', ') : '',
    link(ref, at),
  ]);
  const line = quiet.sentence([WORDS.start, ...said.slice(1), '.'], false);
  return quiet.line(WORDS.here, false, undefined, line);
}
export function roomPage(r: Room): ReactNode {
  const words = read(r);
  // a side open says its own refusal (ways.tsx)
  const head = [inspected(r.file, r.ref), openIn(r.key) ? null : refusal(), unplaced(r.file)];
  if (words === undefined) return [...head, undefined]; // the frame says it loads
  last = { ref: r.ref, words };
  const fold = (key: string, body: () => ReactNode) => ({
    ...{ open: opened.has(key), turn: () => toggle(key), body },
  });
  const make = (dir: 'npcs' | 'items') =>
    act(
      WORDS[dir],
      () => void addTo(r, dir, known.nodes, held(), known.open),
      undefined,
      `add ${dir}`,
    );
  const adds = () => <View style={row}>{[make('npcs'), make('items'), ...addsHere(r)]}</View>;
  const foot = quiet.foot(
    fold(`adds ${r.ref}`, adds),
    fold(aboutKey(r), () => aboutRows(r)),
  );
  return [...head, words, ways(undefined, r.key), starts(r), happens(r, false), foot];
}
