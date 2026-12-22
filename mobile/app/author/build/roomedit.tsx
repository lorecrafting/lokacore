// size: allow 320, one gesture's state (busy, said, asking, now) is shared by every edit here
// The Room sheet's edits (design §7, slice 2.1): an exit's One-way and Delete, `＋` a new room on a
// free side (born `~`), Move to area and Delete room, by the gestures in kernel/ts/play/mapedit.ts.
import { Text, View } from 'react-native';
import { grows as sides, type MapRoom } from '../../../../kernel/ts/play/map.ts';
import {
  BACK,
  childKey,
  editor,
  freeKey,
  nodeOf,
  type Io,
} from '../../../../kernel/ts/play/mapedit.ts';
import { drop } from '../../../../kernel/ts/play/drop.ts';
import { size, space, type } from '../../book/tokens.ts';
import { ink, inRow } from './build.ts';
import { journaled } from './page.ts';
import type { Hooks } from './field.tsx';
import { focusing, id, type At } from './formwrite.ts';
import { hold, question } from './hold.ts';
import { referredBy } from './find.tsx';
import { strip } from './source.ts';
import { fileName, refOf, stem } from './refs.ts';
import { known } from './room.tsx'; // read at render: room.tsx imports this file
import { act, greyed, pressing, main, rare } from './sheet.tsx';

// placeholders: the owner writes these words
const WORDS = {
  grow: (dir: string) => `＋ ${dir}`,
  drop: (name: string, refs?: number) =>
    refs === undefined ? `Delete ${name}` : `Delete ${name} · ${WORDS.refs(refs)}`,
  refs: (n: number) => (n === 1 ? '1 referrer' : `${n} referrers`),
  also: (files: string[]) => `Also deletes ${files.map(kinded).join(', ')}`,
  yes: 'Delete all',
  no: 'Cancel',
  noFile: (key: string) => `${key}: no source file`,
  down: 'The author server has stopped. Start it, then try again.', // the proxy's 502
  add: '＋ Add here',
  npcs: 'Person',
  items: 'Item',
};
const called = (file: string) => fileName(file, known.files, known.story, known.rooms);
// what a delete takes with it: each thing's kind too, as a room and a person may share a name
const kinded = (file: string) => {
  const ref = refOf(file, known.files);
  return ref
    ? `${called(file)} · ${ref.slice(ref.indexOf(':') + 1, ref.lastIndexOf('/'))}`
    : stem(file);
};
export type Node = { kind: string; ref: string };
export type Template = { dir: 'npcs' | 'items'; key: string }; // /templates' abstract NPC or item

let api: Hooks['api'] | undefined;
let after = () => {}; // reads the map again and redraws (room.tsx `story`)
let close = (_id: string) => {}; // closes a sheet by id (Build.tsx `back`)
let busy = false; // one gesture at a time: a press while one runs does nothing
let ran: Promise<void> = Promise.resolve(); // the gesture running now
let said = ''; // the last refusal, shown at the sheet's top until the next press
let asking: { key: string; files: string[]; answer: (yes: boolean) => void } | undefined;
let saved = (_ids: number[], _what: string) => {}; // Build.tsx's Undo chip
let compiling = false; // a write landed and no compile has answered since
let sending = 0; // writes not yet answered
/** Build.tsx dims the Book under `Building…` from a write's press to its compile (F3.5). */
export const working = () => compiling || sending > 0;
export const compiled = () => void (compiling = false);

/** mapedit's Io over the builder's /__author calls: a missing source rejects. */
let written = (_hide?: boolean) => {}; // `hide`: off this page only, still stored
export const onWrite = (f: (hide?: boolean) => void) => void (written = f);
export const io: Io = {
  post: async (route, sent) => {
    sending++;
    strip.redraw(); // the press shows at once: a slow server's first answer can take seconds
    const [status, told] = await api!(`/${route}`, sent).finally(() => sending--);
    if (status === 502) throw new TypeError(WORDS.down); // unanswered, as a cut call (mapedit.ts)
    const ok = status >= 200 && status < 300;
    compiling ||= ok; // every route posted here writes; set per write, so an earlier write's answer cannot clear it
    if (ok) written(); // Recent's undo too: the strip's chip names only the newest write
    return { ok, told };
  },
  source: async (file) => {
    const [status, json] = await api!(`/source?file=${encodeURIComponent(file)}`);
    if (status === 200) return json;
    throw status === 502 ? new TypeError(WORDS.down) : new Error(`${file}: not found`);
  },
};
/** The running gesture's writes so far: each answered one shows the Undo chip at once, kept for the
 * reload a write's compile may bring before the next (loka-hcnlh.164); `made` until a put-back. */
let now: { ids: number[]; what: string; made: boolean } | undefined;
// ponytail: one editor per page; its Undo history and freeKey's handed-out keys end with a reload
export const ed = editor({
  ...io,
  post: async (route, sent) => {
    const r = await io.post(route, sent).catch(async (e) => {
      // a cut call that landed is newest in the journal: the chip would put back only part of it;
      // an unread journal hides it here, its storage left for the reloaded page's kept() (loka-hcnlh.167)
      const held = now?.ids.length ? await journaled(api!, now.ids) : true;
      if (held !== true) written(held === undefined);
      throw e;
    }); // its written() forgets the last gesture's chip first
    if (r.ok && now) now.made = route !== 'undo'; // a refusal's put-back: nothing of it is left
    if (r.ok && now?.made && r.told) {
      now.ids.push((r.told as { id: number }).id); // a lost body has no id: Recent still lists it
      try {
        saved([...now.ids], now.what);
      } catch (e) {
        // storage missing or full: no chip, and the gesture's writes are not put back for it
        if (!/^(ReferenceError|QuotaExceededError|SecurityError)$/.test((e as Error)?.name))
          throw e;
      }
    }
    return r;
  },
});

export function wire(a: Hooks['api'] | undefined, then: () => void, shut: (id: string) => void) {
  api = a;
  after = then;
  close = shut;
}

/** Build.tsx's Undo chip: shown as each of a gesture's writes answers, naming them all so far. */
export const onSaved = (chip: (ids: number[], what: string) => void) => void (saved = chip);
/** A gesture still writing, and the last refusal: Build's chip waits on the one and shows the other. */
export const running = () => busy;
export const refused = () => said;

/** Shows refusal `why`, nothing sent; one arriving while a gesture writes is kept, not dropped. */
export const tell = (why: string) =>
  busy ? void ((said = why), after()) : void run(async () => why);

/** Runs one gesture; a refusal (a thrown or returned reason) shows in the sheet. Resolves whether it
 * went through: false when refused, or never run (no api; another gesture writing, said only as
 * `busyNote`, as a press pressed twice is a double-tap; loka-x1frg). `what` names its Undo chip. */
export async function run(
  go: () => Promise<unknown>,
  busyNote = '',
  what = pressing,
): Promise<boolean> {
  if (asking) {
    const { answer } = asking; // another press answers a pending Delete question Cancel, then goes on
    asking = undefined;
    answer(false);
    await ran;
  }
  if (!api) return false;
  if (busy) return (busyNote && tell(busyNote), false);
  busy = true;
  hold.write(true);
  said = '';
  let wrote = false;
  now = { ids: [], what, made: false };
  ran = (async () => {
    try {
      const why = await go();
      if (typeof why === 'string') said = why;
      else wrote = true;
    } catch (e) {
      said = (e as Error).message;
    } finally {
      busy = false;
      now = undefined;
      hold.write(false);
      after();
    }
  })();
  return ran.then(() => wrote);
}

const text = { ...inRow, paddingHorizontal: space.md };
export { inRow };
// mutate-skip: layout; the acts in a row stand apart and line up with the sheet's text
export const row = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: space.md,
  paddingHorizontal: space.md,
} as const;

/** The refusal line, when the last gesture was refused. */
export const refusal = () =>
  said ? (
    <Text key="said" accessibilityRole="alert" style={{ ...text, color: ink('danger') }}>
      {said}
    </Text>
  ) : null;

/** A new room's `def:` sheet, opened on top with its `name` field taking the reload's autofocus (F3.4). */
export const openNamed = (file: string | undefined, open: (id: string) => void) =>
  void (file && (focusing(id({ file } as At, ['name']), () => {}).onFocus(), open(`def:${file}`)));

/** `＋` on each side with no exit and, when placed, no room on the cell: a new room that way,
 * its words `~`, in this room's area, its sheet opened on its name. */
export const grows = (r: MapRoom, nodes: Node[], rooms: MapRoom[], open: (id: string) => void) => (
  <View key="grow" style={row}>
    {(r.at
      ? sides(r, rooms)
      : Object.keys(BACK).filter((dir) => !r.exits.some((e) => e.dir === dir))
    ).map((dir) =>
      act(
        WORDS.grow(dir),
        () =>
          void run(async () =>
            openNamed(await ed.grow(r, dir, freeKey('room', 'room', nodes, [])), open),
          ),
      ),
    )}
  </View>
);

/** `＋ Add here`: a new person or item (`npc_<n>`, `item_<n>`), or a child of each template
 * (`<template>_<n>`), placed in this room, its words `~`; then its sheet opens. */
export function addHere(r: MapRoom, nodes: Node[], held: Template[], open: (id: string) => void) {
  const add = (dir: Template['dir'], up?: string) =>
    act(
      up ?? WORDS[dir],
      () => void addTo(r, dir, nodes, held, open, up),
      undefined,
      `${dir}:${up ?? ''}`, // a template named in both kinds, or `Person`, keeps its own button
    );
  return (
    <View key="add" style={row}>
      <Text style={inRow}>{WORDS.add}</Text>
      {add('npcs')}
      {add('items')}
      {held.map((t) => add(t.dir, t.key))}
    </View>
  );
}

/** Adds to room `r` a new `dir` (or a child of template `up`), its words `~`, its sheet kept open. */
export const addTo = (
  r: MapRoom,
  dir: Template['dir'],
  nodes: Node[],
  held: Template[],
  open: (id: string) => void,
  up?: string,
) =>
  run(async () => {
    const taken = held.filter((t) => t.dir === dir).map((t) => t.key);
    const n = nodeOf(dir);
    const key = up ? childKey(dir, up, nodes, taken) : freeKey(n, n, nodes, taken);
    await keptOpen(open, `${n}:${key}`, () => ed.made(r, dir, key, up));
  });

/** Opens sheet `id` before `write`'s calls, which a reload (a write's compile) may split: it keeps only open
 * sheets (loka-hcnlh.161, .163). Closed when nothing was made (refused, unsent), not when a call was cut
 * or its answer lost (.164). Within run(). */
export async function keptOpen(
  open: (id: string) => void,
  id: string,
  write: () => Promise<unknown>,
) {
  open(id);
  await write().catch((e) => {
    if (!now?.made) close(id);
    throw e;
  });
}

/** Deletes `key` from `file`, asking in sheet `shut` for the other files it takes; once it is
 * gone, `shut` and the key's other sheets close (the foot's Delete, and the palette's). */
export const dropIn = (key: string, file: string | undefined, shut: string) =>
  run(async () => {
    if (!file) return WORDS.noFile(key);
    const name = called(file); // while it is still there
    const ask = (files: string[]) =>
      question((answer) => ((asking = { key: shut, files, answer }), after()));
    let yes = true;
    let also: string[] = []; // the other files the delete takes, once asked
    let id: number | undefined; // the delete's journal id: the Undo chip puts it back as Recent does
    const post: Io['post'] = async (route, sent) => {
      const r = await io.post(route, sent);
      id = (r.told as { id?: number } | null)?.id ?? id;
      return r;
    };
    const why = await drop({ ...io, post }, key, file, (files) =>
      ask((also = files)).then((y) => (yes = y)),
    );
    if (why !== '' || !yes) return why; // refused, or declined: nothing written
    // it is gone, and every file it took: their sheets go too (kind and definition), wherever they sit
    const sheetsOf = (f: string, k = stem(f)) => [
      `${nodeOf(f.split('/').at(-2) ?? '')}:${k}`,
      `def:${f}`,
    ];
    new Set([shut, ...sheetsOf(file, key), ...also.flatMap((f) => sheetsOf(f))]).forEach((s) =>
      close(s),
    );
    if (id) saved([id], WORDS.drop(name)); // not ed's journal: run() sees no undoable write of its own
  });

/** A sheet's foot: Delete `key` (`refs` definitions name it, when known), then the other files it
 * takes, asked in the sheet; once it is gone, sheet `shut` and the key's other sheets close. */
export function foot(key: string, file: string | undefined, shut: string, refs?: number) {
  if (asking?.key === shut) {
    const { files, answer } = asking;
    const say = (yes: boolean) => () => ((asking = undefined), answer(yes));
    return (
      <View key="foot" style={row}>
        <Text style={inRow}>{WORDS.also(files)}</Text>
        {main(WORDS.yes, say(true))}
        {act(WORDS.no, say(false))}
      </View>
    );
  }
  const press = () => void dropIn(key, file, shut);
  const name = file ? called(file) : key;
  // named elsewhere: greyed, still pressable so the server's refusal names the referrers; Delete
  // stands a page margin off them, not an act's gap (audit F14.2)
  return (
    <View key="foot" style={{ ...row, columnGap: space.page }}>
      {refs
        ? greyed(WORDS.drop(name), WORDS.refs(refs), 'drop', press)
        : rare(WORDS.drop(name, refs), press)}
      {refs && file ? referredBy(file) : null}
    </View>
  );
}
