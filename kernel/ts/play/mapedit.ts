// size: allow 388, every map gesture the builder's sheets run, incl. the Person and Item sheets' put and unput
// The map's edits (editor-map-and-story-rulings.md, Left to E3b; gui-editor-design §3): each gesture
// as write-route calls (§5.1) in order, undone together. No React or fetch here: Build passes its
// routes in; tested from kernel/ts/test/author_mapedit.test.ts.
import { placed } from './card.ts';
import type { At, MapRoom } from './map.ts';
import { freeKey, KEYED, keyOf, NAMED, nodeOf } from './keys.ts';
export { childKey, freeKey, keyOf, NAMED, nodeOf, untaken } from './keys.ts';
import { shop, type Shop } from './shopedit.ts';
import { POOLS } from './world_card.ts';
import { here, lineIn, rule } from './homeedit.ts';
import { line, talk, type After } from './talkedit.ts';
import { addBeat, addPart, bind, dropBeat, dropPart, titleBeat, titlePart } from './outlineedit.ts';

type Told = { ok: boolean; told: unknown };
export type Io = {
  post: (route: string, sent: object) => Promise<Told>;
  source: (file: string) => Promise<{ bytes: string; sha256: string; kind?: string }>;
  /** The room the key to a lock on `room`'s exit `dir` belongs in, if it can be told, and what uses that way (trial.ts `side`). */
  side: (room: string, dir: string) => Promise<{ room?: string; used?: string }>;
};
type Op = { path: (string | number)[]; value?: unknown; delete?: true };
type Exit = { to: string | { key: string }; barrier?: string; hidden_until?: object };
type Doc = { exits?: Record<string, Exit>; rooms?: Record<string, Doc> };
type Row = { room: string } & At;
/** One gesture's write calls: each journals an entry the gesture's undo puts back. */
export type Run = {
  call: (route: string, sent: object) => Promise<{ id: number; files?: string[] }>;
  read: <T>(file: string) => Promise<{ doc: T; was: string }>;
  /** One `/change` of `file` with the ops `edit` builds; none skips it. `was`: the hash they were built on. */
  change: <T>(file: string, edit: (doc: T) => Op[], was?: string) => Promise<void>;
};

/** The direction back through an exit (Loka.Content.Barriers.opposite). */
export const BACK: Record<string, string> = {
  north: 'south',
  south: 'north',
  east: 'west',
  west: 'east',
  up: 'down',
  down: 'up',
};

/** Whether `op` sets what `doc` already holds: writing it again would compile and reload for nothing. */
const stands = (doc: unknown, { path, value, delete: gone }: Op) => {
  const now = path.reduce<unknown>(
    (at, k) => (at as Record<string, unknown> | undefined)?.[k],
    doc,
  );
  return !gone && now !== undefined && JSON.stringify(now) === JSON.stringify(value);
};
const no = (why: string): never => {
  throw new Error(why);
};
const fileOf = (r: MapRoom) => r.file ?? no(`${r.key} has no source file`);
const back = (dir: string) => BACK[dir] ?? no(`${dir} is not a direction`);
const said = (told: unknown) =>
  typeof told === 'string'
    ? told
    : `${(told as { file?: string })?.file ?? 'a file'} changed since the map read it`;
/** The room an exit leads to: a short key, or a full ref's key (rooms_sampler writes those). */
const toKey = (e?: Exit) => (typeof e?.to === 'object' ? e.to.key : e?.to);
/** Where `r`'s exits sit in its file: a room in an area bundle (areas/<a>.json) under `rooms.<key>`. */
const bundled = (r: MapRoom) => /^areas\/[^/]+\.json$/.test(fileOf(r));
const exitsAt = (r: MapRoom) => (bundled(r) ? ['rooms', r.key, 'exits'] : ['exits']);
const exitsOf = (r: MapRoom, doc: Doc) => (bundled(r) ? doc.rooms?.[r.key] : doc)?.exits;
/** Sets one exit of `r`, making `exits` when the room has none. */
const exit = (r: MapRoom, doc: Doc, dir: string, value: Exit): Op =>
  exitsOf(r, doc)
    ? { path: [...exitsAt(r), dir], value }
    : { path: exitsAt(r), value: { [dir]: value } };
const faceOf = async (s: Run, a: MapRoom, dir: string) =>
  exitsOf(a, (await s.read<Doc>(fileOf(a))).doc)?.[dir] ?? no(`${a.key} has no exit ${dir}`);
const roomOf = (rooms: MapRoom[], key: string) =>
  rooms.find((r) => r.key === key) ?? no(`${key} is not on the map`);

/** Drag: writes `r`'s layout row (appending one for an unplaced room); a taken cell refuses. */
const place = (s: Run, r: MapRoom, at: At) =>
  s.change<Row[]>('layout.json', (rows) => {
    const taken = rows.find(
      (o) => o.room !== r.key && o.x === at.x && o.y === at.y && o.z === at.z,
    );
    if (taken) no(`${taken.room} is in that cell`);
    const i = rows.findIndex((o) => o.room === r.key);
    const was = rows[i];
    if (was && was.x === at.x && was.y === at.y && was.z === at.z) return []; // its own cell: no write
    return [{ path: [i < 0 ? rows.length : i], value: { room: r.key, ...at } }];
  });

/** A drop on an empty map: `bin/loka new layout` writes every room's row, the first sorted at 0,0,0,
 * with the knowledge@1 layout.json needs (lib/loka/content/layout.ex:62). A placed map compiled, so has it. */
const first = (s: Run) => s.call('new', { kind: 'layout', name: 'layout' });

/** Draws an exit `a` → `b` going `dir` and, unless one-way, its reciprocal face. */
async function link(s: Run, a: MapRoom, dir: string, b: MapRoom, oneWay: boolean) {
  const home = back(dir);
  if (a.key === b.key) no('an exit leads to another room');
  const add = (from: MapRoom, way: string, to: string) =>
    s.change<Doc>(fileOf(from), (doc) =>
      exitsOf(from, doc)?.[way]
        ? no(`${from.key} already has an exit ${way}`)
        : [exit(from, doc, way, { to })],
    );
  await add(a, dir, b.key);
  if (!oneWay) await add(b, home, a.key);
}

/** Deletes `a`'s exit `dir` and its reciprocal face, if the room it leads to has one. */
async function unlink(s: Run, a: MapRoom, dir: string, rooms: MapRoom[]) {
  const to = toKey(await faceOf(s, a, dir));
  await s.change(fileOf(a), () => [{ path: [...exitsAt(a), dir], delete: true }]);
  const b = rooms.find((r) => r.key === to);
  if (b)
    await s.change<Doc>(fileOf(b), (doc) =>
      toKey(exitsOf(b, doc)?.[back(dir)]) === a.key
        ? [{ path: [...exitsAt(b), back(dir)], delete: true }]
        : [],
    );
}

/** One-way toggle: removes the reciprocal face of `a`'s exit `dir`, or draws it back. */
async function oneWay(s: Run, a: MapRoom, dir: string, rooms: MapRoom[]) {
  const face = await faceOf(s, a, dir);
  if (face.barrier) no(`${face.barrier} needs both faces: take the barrier off first`);
  const b = roomOf(rooms, toKey(face)!);
  await s.change<Doc>(fileOf(b), (doc) => {
    const was = exitsOf(b, doc)?.[back(dir)];
    const to = typeof face.to === 'object' ? { ...face.to, key: a.key } : a.key;
    if (!was) return [exit(b, doc, back(dir), { to })];
    if (toKey(was) !== a.key) no(`${b.key}'s exit ${back(dir)} leads to ${toKey(was)}`);
    return [{ path: [...exitsAt(b), back(dir)], delete: true }];
  });
}

const NO_SIDE =
  'the world does not run now, so it cannot be told on which side of the lock its key belongs: mend what Checks shows first';
/** Barrier drop: a new barrier `key` (`~` words, closed or locked) named on both faces of the exit; a locked
 * one with its key, a new item on the side the player reaches without passing it. */
async function barrier(
  s: Run,
  io: Io,
  a: MapRoom,
  dir: string,
  rooms: MapRoom[],
  key: string,
  locked: boolean,
) {
  const near = await io.side(a.key, dir); // a compile's wait, so before the exits are read: they may change in it
  const face = await faceOf(s, a, dir);
  if (face.barrier) no(`${a.key}'s exit ${dir} already has ${face.barrier}`);
  const b = roomOf(rooms, toKey(face)!);
  const reverse = exitsOf(b, (await s.read<Doc>(fileOf(b))).doc)?.[back(dir)];
  if (toKey(reverse) !== a.key) no('a barrier needs the exit both ways: a one-way exit has none');
  // the compiler takes no door on a hidden way (BARRIER_MISMATCH)
  if (face.hidden_until || reverse?.hidden_until)
    no('a hidden way takes no door or lock: empty its Hidden until first');
  // a lock no reachable key opens stops the world (BARRIER_UNREACHABLE_KEY); before any write, so a refusal changes nothing
  if (near.used) no(`${near.used} uses this way, so it takes no door or lock`);
  if (locked && !near.room) no(NO_SIDE);
  // in the rooms' shared area folder, else at the root (border rule); a bundled pair's at the root too
  const area = a.area === b.area && !bundled(a) ? a.area : null;
  const told = await s.call('new', { kind: 'barriers', name: key, ...(area ? { area } : {}) });
  const file = told.files?.find((f) => f.endsWith(`barriers/${key}.json`));
  if (locked) {
    await made(s, roomOf(rooms, near.room!), 'items', `${key}_key`);
    await s.change(file ?? no(`no barriers/${key}.json was made`), () => [
      { path: ['initial'], value: 'locked' },
      { path: ['key_item'], value: `${key}_key` },
    ]);
  }
  await s.change(fileOf(a), () => [{ path: [...exitsAt(a), dir, 'barrier'], value: key }]);
  await s.change(fileOf(b), () => [{ path: [...exitsAt(b), back(dir), 'barrier'], value: key }]);
}

/** New room from here: `bin/loka new rooms <key> --from <a> <dir>` (its words `~`), in `a`'s area. */
type Grown = [from: MapRoom, dir: string, key: string, name?: string]; // `name`: what the author called it
async function grow(s: Run, ...[a, dir, key, name]: Grown) {
  back(dir);
  if (exitsOf(a, (await s.read<Doc>(fileOf(a))).doc)?.[dir])
    no(`${a.key} already has an exit ${dir}`);
  const where = { from: { room: a.key, direction: dir }, ...(a.area ? { area: a.area } : {}) };
  const told = await s.call('new', { kind: 'rooms', name: key, ...where });
  const file = told.files?.find((f) => f.endsWith(`rooms/${key}.json`));
  if (file && name) await s.change(file, () => [{ path: ['name'], value: { prose: name } }]);
  return file;
}

/** New NPC or item here (`bin/loka new <kind> <key>`, its words `~`), in the room's area, placed in it;
 * with `up`, a child of that template (`--extends`: the engine refuses a crossing or concrete parent). */
async function made(s: Run, r: MapRoom, kind: 'npcs' | 'items', key: string, up?: string) {
  const area = r.area ? { area: r.area } : {};
  const told = await s.call('new', { kind, name: key, ...area, ...(up ? { extends: up } : {}) });
  const file = told.files?.find((f) => f.endsWith(`${kind}/${key}.json`));
  await s.change(file ?? no(`no ${kind}/${key}.json was made`), () => [spot(kind, 'room', r.key)]);
}
/** An NPC's `room` or an item's whole `location` (no old holder stays): holder `kind` `key` (card.ts). */
const spot = (dir: 'npcs' | 'items', kind: string, key: string): Op => {
  const [[field, value]] = Object.entries(placed({}, dir, kind, key));
  return { path: [field], value };
};

/** New <kind> (kernel/ts/play/new.json; `bin/loka new`, its words `~`): an outline or layout has its one
 * fixed name, a NAMED kind the author's `named`, any other a free `<kind>_<n>` (freeKey). Resolves the
 * key made, or '' when a NAMED kind has no name; a refusal throws. */
export async function create(
  io: Io,
  kind: string,
  nodes: { kind: string; ref: string }[],
  templates: string[],
  named = '',
  room?: string, // a cutscene's: it plays on entering the room the player stands in (loka-hcnlh.136)
) {
  const fixed = kind === 'outline' || kind === 'layout';
  const name = fixed
    ? kind
    : NAMED.includes(kind)
      ? KEYED.includes(kind) && named.trim()
        ? keyOf(named, nodeOf(kind)) // as typed, in words
        : named.trim()
      : freeKey(kind.replace(/(us)es$|s$/, '$1'), nodeOf(kind), nodes, templates);
  if (!name) return '';
  if (kind === 'resources' && POOLS.includes(name)) no(`${name} already exists`); // in no file
  if (kind === 'spell' && !/^[a-z]{1,32}$/.test(name))
    no('a spell is cast by one word: letters a to z, 32 at most');
  const { ok, told } = await io.post('new', { kind, name, ...(room && { from: room }) });
  if (!ok) no(said(told));
  const made = (told as { files: string[] }).files.some((f) => f !== 'cartridge.json'); // not a capability merge
  if (!made) no(`${name} already exists`); // the starter reran on its file
  return name;
}

const gone = (field: string): Op => ({ path: [field], delete: true });

/** Move to area: the file moves to `areas/<area>/rooms/`, or to the root for null. */
const move = async (s: Run, r: MapRoom, area: string | null) =>
  s.call('move', { file: fileOf(r), was: (await s.read(fileOf(r))).was, area });

/** One write of a gesture: the file, the hash it was read at (null: no such file yet), and its ops. */
type Write = [string, string | null, Op[]];

async function write(s: Run, writes: Write[]) {
  for (const [file, was, ops] of writes)
    await (was === null ? s.call('change', { file, was, ops }) : s.change(file, () => ops, was));
}
export type Naming = [
  kind: string,
  nodes: { kind: string; ref: string }[],
  templates: string[],
  then: (key: string, file: string, change: (w: Write[]) => Promise<void>) => Promise<void>,
  named?: string, // a KEYED kind's, as typed
];
/** New `kind` for a field to name: made, then what `then` writes with its key and file, as one gesture. */
async function naming(s: Run, io: Io, ...[kind, nodes, templates, then, named]: Naming) {
  let files: string[] = [];
  const post = async (route: string, sent: object) => {
    const told = await s.call(route, sent);
    files = told.files ?? [];
    return { ok: true, told };
  };
  const key = await create({ ...io, post } as Io, kind, nodes, templates, named);
  const own = files.find((f) => f.endsWith(`/${key}.json`));
  await then(key, own ?? files.find((f) => f !== 'cartridge.json')!, async (writes) => {
    // read again: New may have written the same file; one there was not, and New did not write, is made
    for (const [to, was, ops] of writes)
      if (ops.length)
        await (was === null && !files.includes(to)
          ? s.call('change', { file: to, was, ops })
          : s.change(to, () => ops, files.includes(to) ? undefined : (was ?? undefined)));
  });
}

/** Move to a new area, made with its own first room. */
const moveNew = (s: Run, io: Io, r: MapRoom, nodes: Naming[1], areas: string[]) =>
  naming(s, io, 'areas', nodes, areas, async (key) => void (await move(s, r, key)));

/** Undoes journal `ids` in one request, all or none; Build's chip after a reload has only these. */
export async function undo(io: Io, ids: number[]) {
  if (!ids.length) return;
  const r = await io.post('undo', ids.length > 1 ? { ids } : { id: ids[0] });
  if (!r.ok) no(`undo stopped: ${said(r.told)}`);
}

type Done = { ids: number[]; files: Set<string> };
/** Runs one gesture's calls in order; a refusal puts back the calls before it, then throws (an unanswered call
 * puts back nothing). */
async function gesture<T>(io: Io, done: Done[], steps: (s: Run) => Promise<T>) {
  const ids: number[] = [];
  const files = new Set<string>(); // read or written: the rooms whose Undo it is (loka-wfrgk.77)
  let lost = false; // a call never answered (fetch's TypeError, a lost body: a compile's reload): keep what was made
  const heard = <A>(asked: Promise<A>) =>
    asked.catch((e: unknown) => {
      lost = e instanceof TypeError;
      throw e;
    });
  const call: Run['call'] = async (route, sent) => {
    const r = await heard(io.post(route, sent));
    if (!r.ok) no(said(r.told));
    if (!r.told) lost = true; // an ok status whose body never came
    const told = (r.told ?? no(`${route}: no answer`)) as { id: number; files?: string[] };
    ids.push(told.id);
    told.files?.forEach((f) => files.add(f));
    return told;
  };
  const read: Run['read'] = async (file) => {
    const got = await heard(io.source(file));
    files.add(file);
    return { doc: JSON.parse(got.bytes), was: got.sha256 };
  };
  const change: Run['change'] = async (file, edit, was) => {
    const got = await read<never>(file);
    const ops = edit(got.doc);
    if (!ops.every((op) => stands(got.doc, op)))
      await call('change', { file, was: was ?? got.was, ops }); // a stale `was` is refused
  };
  const out = await steps({ call, read, change }).catch(async (e: unknown) => {
    // a put-back would delete what the unanswered call kept; Undo still holds the answered calls (loka-hcnlh.140)
    if (lost && ids.length) done.push({ ids, files });
    if (lost) throw e;
    // ponytail: a put-back refused here (a Hold, an outside edit) is reported with the refusal, not retried
    await undo(io, ids).catch((u: Error) => no(`${(e as Error).message}; ${u.message}`));
    throw e;
  });
  if (ids.length) done.push({ ids, files });
  return out;
}

/** The map's gestures over the caller's routes, and an undo of the last whole gesture. */
// size: allow 60, a flat table: one line per gesture the builder's sheets run
export function editor(io: Io) {
  const done: Done[] = []; // each gesture's journal ids and files, oldest first
  const run = <T>(steps: (s: Run) => Promise<T>) => gesture(io, done, steps);
  return {
    /** How many gestures Undo can put back: a run that raised it wrote (one on its own cell did not). */
    undoable: () => done.length,
    /** The last gesture's journal ids, oldest first. */
    last: () => [...(done.at(-1)?.ids ?? [])],
    async undo() {
      await undo(io, done.at(-1)?.ids ?? no('no map edit to undo'));
      done.pop();
    },
    /** The last gesture's newest journal id if it read or wrote `file`: a card's Undo runs it when newer than its own. */
    newest: (file: string) => (done.at(-1)?.files.has(file) ? done.at(-1)!.ids.at(-1) : undefined),
    place: (r: MapRoom, at: At) => run((s) => place(s, r, at)),
    first: () => run(first),
    link: (a: MapRoom, dir: string, b: MapRoom, one = false) => run((s) => link(s, a, dir, b, one)),
    unlink: (a: MapRoom, dir: string, rooms: MapRoom[]) => run((s) => unlink(s, a, dir, rooms)),
    oneWay: (a: MapRoom, dir: string, rooms: MapRoom[]) => run((s) => oneWay(s, a, dir, rooms)),
    barrier: (a: MapRoom, dir: string, rooms: MapRoom[], key: string, locked: boolean) =>
      run((s) => barrier(s, io, a, dir, rooms, key, locked)),
    grow: (...a: Grown) => run((s) => grow(s, ...a)),
    made: (r: MapRoom, kind: 'npcs' | 'items', key: string, up?: string) =>
      run((s) => made(s, r, kind, key, up)),
    /** Placement (the Person and Item sheets): `file`'s NPC or item now starts in holder `kind` `key`. */
    put: (file: string, dir: 'npcs' | 'items', kind: string, key: string) =>
      run((s) => s.change(file, () => [spot(dir, kind, key)])),
    /** No placement (the sheets' Delete): `file`'s NPC or item starts nowhere until placed again. */
    unput: (file: string, dir: 'npcs' | 'items') =>
      run((s) => s.change(file, () => [gone(dir === 'npcs' ? 'room' : 'location')])),
    /** A line of the person of `file` for room `r`, to write there; `had`: they have some, from whatever file. */
    lineIn: (file: string, r: MapRoom, had: boolean) => run((s) => lineIn(s, file, r, had)),
    move: (r: MapRoom, area: string | null) => run((s) => move(s, r, area)),
    moveNew: (r: MapRoom, nodes: Naming[1], areas: string[]) =>
      run((s) => moveNew(s, io, r, nodes, areas)),
    /** Add dialogue (the Person sheet): a new dialogue `npc` speaks; resolves its file. */
    talk: (npc: string, name: string) => run((s) => talk(s, npc, name)),
    /** A new line of a conversation, after the answer that leads to it; resolves its file. */
    line: (after: After, name: string) => run((s) => line(s, after, name)),
    /** Rules and actions here: a rule that waits for `on` (for every room of `zone`), or one of room `r`'s own. */
    rule: (name: string, area: string | null, on: object, zone?: string, rest?: object) =>
      run((s) => rule(s, name, area, on, zone, rest)),
    here: (kind: 'reactions' | 'actions', name: string, r: MapRoom) =>
      run((s) => here(s, kind, name, r)),
    /** Shop (the Person sheet): the coin and ware it lacks, then the shop; false: the coin wants a name first. */
    shop: (of: Shop) => run((s) => shop(s, of)),
    call: (route: string, sent: object) => run((s) => s.call(route, sent)), // one route, one gesture
    /** Each `[file, was, ops]` written in order, as one gesture (a refusal undoes the earlier ones). */
    change: (...writes: Write[]) => run((s) => write(s, writes)),
    naming: (...a: Naming) => run((s) => naming(s, io, ...a)),
    bind: (part: number, n: number, short: string, known: string[]) =>
      run((s) => bind(s, part, n, short, known)),
    addBeat: (part: number, n: number) => run((s) => addBeat(s, part, n)),
    titleBeat: (part: number, n: number, title: string) => run((s) => titleBeat(s, part, n, title)),
    dropBeat: (part: number, n: number) => run((s) => dropBeat(s, part, n)),
    addPart: () => run(addPart),
    titlePart: (part: number, title: string) => run((s) => titlePart(s, part, title)),
    dropPart: (part: number) => run((s) => dropPart(s, part)),
  };
}
