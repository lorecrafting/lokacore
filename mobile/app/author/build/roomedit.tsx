// size: allow 374, one gesture runs at a time, so what tells of it shares its state
// A room page's edits (design §7, slice 2.1): an exit's One-way and Delete, `＋` a new room on a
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
import { space } from '../../book/tokens.ts';
import { typeNew } from './ahead.ts';
import { ink, inRow } from './build.ts';
import { journaled, landed } from './undos.ts';
import type { Hooks } from './field.tsx';
import { BUSY, gone, nameFirst } from './formwrite.ts';
import { hold, question } from './hold.ts';
import { referredBy } from './find.tsx';
import { strip } from './source.ts';
import { kindOf, oneName, refOf, stem } from './refs.ts';
import { anew, moved } from './latest.ts';
import { wrote } from './newborn.ts';
import { shutOne } from './one.ts';
import { at, lastRefusal, pressedIn, refusal, refuse, unread, unsaid } from './refused.tsx';
import { DOWN, known } from './known.ts';
import { act, Foot, greyed, pressing, main, rare } from './sheet.tsx';

const WORDS = {
  grow: (dir: string) => `＋ ${dir}`,
  drop: (name: string) => `Delete ${name}`,
  refs: (n: number) => (n === 1 ? 'used in 1 place' : `used in ${n} places`),
  also: (files: string[]) => `Also deletes ${files.map(kinded).join(', ')}`,
  yes: 'Delete all',
  no: 'Cancel',
  noFile: (key: string) => `${key}: no source file`,
};
// what a delete takes with it: each thing's kind too, as a room and a person may share a name
const kinded = (file: string) => {
  const ref = refOf(file, known.files);
  return ref
    ? `${oneName(ref, known.files, known.story, known.rooms)} · ${kindOf(ref)}`
    : known.titled(file);
};
export type Node = { kind: string; ref: string };
export type Template = { dir: string; key: string }; // one of /templates' abstract definitions

let api: Hooks['api'] | undefined;
let after = () => {}; // reads the map again and redraws (room.tsx `story`)
let close = (_id: string) => {}; // closes a sheet by id (Build.tsx `back`)
let busy = false; // one gesture at a time: a press while one runs does nothing
let ran = Promise.resolve(false); // the gesture running now: whether it wrote
let field = false; // it writes a typed field as the author leaves it
let waiting = 0; // typed fields left while it writes: each is written after it
let waited: string | undefined; // the gesture starting now is one of those, pressed in this spot
let asking: { key: string; files: string[]; answer: (yes: boolean) => void } | undefined;
let saved = (_ids: number[], _what: string) => {}; // Build.tsx's Undo chip
let compiling = false; // a write landed and no compile has answered since
let sending = 0; // writes not yet answered
/** Build.tsx dims the Book under `Building…` from a write's press to its compile (F3.5). */
export const working = () => compiling || sending > 0;
export const compiled = () => void (compiling = false);
/** Whether a call was cut off unanswered (a compile's reload), not refused, nor the server found stopped. */
export const lost = (e: unknown) => e instanceof TypeError && e.message !== DOWN;

/** mapedit's Io over the builder's /__author calls: a missing source rejects. */
let written = (_hide?: boolean) => {}; // `hide`: off this page only, still stored
export const onWrite = (f: (hide?: boolean) => void) => void (written = f);
export const io: Io = {
  post: async (route, sent) => {
    sending++;
    strip.redraw(); // the press shows at once: a slow server's first answer can take seconds
    const [status, told] = await api!(`/${route}`, sent)
      .catch((cut) => (route === 'new' ? landed(api!, sent as never, cut) : Promise.reject(cut)))
      .finally(() => sending--);
    if (status === 502) throw new TypeError(DOWN); // the proxy's 502: unanswered, as a cut call (mapedit.ts)
    const ok = status >= 200 && status < 300;
    compiling ||= ok; // every route posted here writes; set per write, so an earlier write's answer cannot clear it
    if (ok && field && route === 'change') moved(sent, told);
    if (ok && route === 'undo') anew()();
    if (ok) wrote(route, sent, told, io.source);
    if (ok) written(); // Recent's undo too: the strip's chip names only the newest write
    return { ok, told };
  },
  source: async (file) => {
    const [cause, json] = await api!(`/source?file=${encodeURIComponent(file)}`);
    if (cause === 200) return json;
    throw cause === 502 ? new TypeError(DOWN) : new Error(`${file}: not found`, { cause });
  },
  side: async (room, dir) => {
    sending++; // a compile's wait, shown as a write's is
    strip.redraw();
    const [status, told] = await api!(`/side?room=${room}&dir=${dir}`).finally(() => sending--);
    if (status === 200) return told;
    throw status === 502 ? new TypeError(DOWN) : new Error(String(told));
  },
};
/** The running gesture's writes so far: each answered one shows the Undo chip at once, kept for the
 * reload a write's compile may bring before the next (loka-hcnlh.164); `made` until a put-back. */
let now: { ids: number[]; what: string; made: boolean } | undefined;
export const noted: Io = {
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
};
// ponytail: one editor per page; its Undo history and freeKey's handed-out keys end with a reload
export const ed = editor(noted);

export function wire(a: Hooks['api'] | undefined, then: () => void, shut: (id: string) => void) {
  api = a;
  after = then;
  close = (id) => (shutOne(id), shut(id));
}

/** Build.tsx's Undo chip: shown as each of a gesture's writes answers, naming them all so far. */
export const onSaved = (chip: (ids: number[], what: string) => void) => void (saved = chip);
/** A gesture still writing, and the last refusal: Build's chip waits on the one and shows the other. */
export const running = () => busy;
export const typed = () => field; // the gesture writing now is a field's, left just now
/** The writes of the fields left just now, if any run or wait: settled, and their words kept if they were refused. */
export const leaving = () => (busy && field ? allWritten() : undefined);
async function allWritten() {
  while (busy && field) (await ran, await new Promise((r) => setTimeout(r))); // the next takes over at once
}
export { refusal, refused, unsaid } from './refused.tsx';

/** The author has gone to another sheet: the last refusal goes, but not one come as they pressed. */
export const left = () => unread() || unsaid();

/** Shows refusal `why`, nothing sent, in its `place` (refused.tsx); one arriving while a gesture writes is kept, not dropped. */
export const tell = (why: string, place = '') =>
  busy ? void (at(place), refuse(why), after()) : void run(async () => (at(place), why));

/** Runs one gesture; a refusal (a thrown or returned reason) shows in the sheet. Resolves whether it
 * went through: false when refused, or never run (no api; another gesture writing, said only as
 * `busyNote`, as a press pressed twice is a double-tap; loka-x1frg). `what` names its Undo chip. What the write it `waited`
 * for was refused with is kept, seen by no one yet. */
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
  if (busy && field) return next(go, busyNote, what); // not refused (final review F18)
  if (busy) return (busyNote && tell(busyNote), false);
  if (waited === undefined) left();
  at('', waited);
  const before = lastRefusal();
  waited = undefined;
  busy = true;
  field = !!busyNote;
  hold.write(true);
  let wrote = false;
  now = { ids: [], what, made: false };
  ran = (async () => {
    try {
      const why = await go();
      if (typeof why === 'string') refuse(why, before);
      else wrote = true;
    } catch (e) {
      refuse((e as Error).message, before, lost(e));
    } finally {
      busy = false;
      now = undefined;
      hold.write(waiting > 0);
      after();
    }
    return wrote;
  })();
  return ran;
}

let makes: string | undefined; // the press whose page is being made
let last:
  { what: string; into: string; adds: string; made: ReturnType<typeof typeNew> } | undefined; // the last one's words
/** Runs one that opens a new page, once the box the press left is written: what is typed from the press on is for that
 * page's first box. The same pressed again before that has them is not done: said so, but for a double-tap, and what is typed
 * then is for that box too. `adds` is written in `into`, as others may have an Add of that name: a list, with its first line in
 * it, is what the next press adds to. `will`: the box's field, where it is known before the write. */
export async function runNew(
  go: () => Promise<unknown>,
  what = pressing,
  into = '',
  adds = into,
  will?: string,
) {
  const same = last?.what === what && (into === last.into || into === last.adds);
  const typed = same ? last!.made.back() : undefined;
  if (typed !== undefined) return (typed && tell(BUSY), false);
  if (makes !== undefined || (busy && !field && !asking))
    return (what + into !== makes && tell(BUSY), false); // said, but for a double-tap
  makes = what + into;
  let made: ReturnType<typeof typeNew> | undefined;
  const take = () => {
    if ('createElement' in (globalThis.document ?? {}))
      last = { what, into, adds, made: (made ??= typeNew(running, undefined, will)) };
  };
  if (busy && field) take();
  const ok = await run(() => (take(), go()), '', what).finally(() => (makes = undefined));
  made?.(ok);
  return ok;
}

const undone = async () => 'What was pressed after it was not done. Press it again.';
let turn = ''; // the button that waited last and ran
/** `go` once the field writing now is done; no reload between the two, which would lose the words waiting here. A button is
 * not made over words that were refused, nor while another that waited is: it says so. A field always goes on. */
async function next(go: () => Promise<unknown>, busyNote: string, what: string) {
  const [from, press] = [waited ?? pressedIn(), `${what} ${pressing}`];
  waited = undefined;
  waiting++;
  const wrote = await ran;
  waiting--;
  if (!wrote && !busyNote) go = undone;
  if (busy && !field && !busyNote) return (press !== turn && tell(BUSY), false); // said, but for a double-tap
  waited = from;
  if (!busyNote) turn = press;
  return run(go, busyNote, what);
}
export { inRow };
// mutate-skip: layout; the acts in a row stand apart and line up with the sheet's text
export const row = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: space.md,
  paddingHorizontal: space.md,
} as const;

/** New room `key`'s page, opened on top with the cursor in its name, or field `at`. */
export const openNamed = (key: string, file = '', open: (id: string) => void, at?: string) =>
  void (file && (nameFirst(file, at), open((known.born = `room:${key}`))));

/** `＋` on each side with no exit and no room on the cell: a new room that way, in this room's area, opened on its name. */
export const grows = (r: MapRoom, nodes: Node[], rooms: MapRoom[], open: (id: string) => void) => (
  <View key="grow" style={row}>
    {(r.at
      ? sides(r, rooms)
      : Object.keys(BACK).filter((dir) => !r.exits.some((e) => e.dir === dir))
    ).map((dir) =>
      act(
        WORDS.grow(dir),
        () =>
          void runNew(async () => {
            const key = freeKey('room', 'room', nodes, []);
            openNamed(key, await ed.grow(r, dir, key), open);
          }),
      ),
    )}
  </View>
);

/** Adds to room `r` a new `dir` (or a child of template `up`), its words `~`, its sheet kept open. */
export const addTo = (
  r: MapRoom,
  dir: 'npcs' | 'items',
  nodes: Node[],
  held: Template[],
  open: (id: string) => void,
  up?: string,
) =>
  runNew(async () => {
    const taken = held.filter((t) => t.dir === dir).map((t) => t.key);
    const n = nodeOf(dir);
    const key = up ? childKey(dir, up, nodes, taken) : freeKey(n, n, nodes, taken);
    if (!up) nameFirst((r.file ?? '').replace(/rooms\/\w+\.json$/, `${dir}/${key}.json`));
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
  open((known.born = id));
  await write().catch((e) => {
    if (!now?.made) close(id);
    throw e;
  });
}

/** Deletes `key` from `file`, asking in sheet `shut` for the other files it takes; once it is
 * gone, `shut` and the key's other sheets close. */
export const dropIn = (key: string, file: string | undefined, shut: string) =>
  run(async () => {
    at(shut);
    if (!file) return WORDS.noFile(key);
    const name = known.titled(file); // while it is still there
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
    gone([file, ...also]);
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

/** The end of a thing's page: Delete `key` (`refs` definitions name it, when known), and its file, to open; pressed, the
 * other files it takes, asked in the sheet; once it is gone, sheet `shut` and the key's other sheets close. */
export function foot(key: string, file: string | undefined, shut: string, refs?: number) {
  if (asking?.key === shut) {
    const { files, answer } = asking;
    const say = (yes: boolean) => () => ((asking = undefined), at(shut), answer(yes));
    return (
      <View key="foot" style={row}>
        <Text style={inRow}>{WORDS.also(files)}</Text>
        {main(WORDS.yes, say(true))}
        {act(WORDS.no, say(false))}
      </View>
    );
  }
  const press = () => void dropIn(key, file, shut);
  const name = file ? known.titled(file) : key;
  // named elsewhere: greyed, still pressable so the server's refusal names the referrers; Delete
  // stands a page margin off them, not an act's gap (audit F14.2)
  return [
    <View key="foot" style={{ ...row, columnGap: space.page }}>
      {refs
        ? greyed(WORDS.drop(name), WORDS.refs(refs), 'drop', press)
        : rare(WORDS.drop(name), press)}
      {refs && file ? referredBy(file) : null}
    </View>,
    refusal(shut),
    file && <Foot key="source" file={file} />,
  ];
}
