// size: allow 419, the write routes share one tree, guard and journal; a risky write's trial, /delete's reference gate and row delete join them
// The editor's write path (docs/system/cartridge.md#author-preview): `GET /source`, `/schema/<dir>`,
// `/side` and `/journal`, and the POST routes that change the source tree. Every path a body names goes
// through `guarded` (guard.ts) once; every write is a `.tmp` and a rename, recorded in the journal
// `/undo` puts back from. live.ts checks Host and Origin first.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { files } from './todo.ts';
import { type Bytes, current, DIRS, guarded, named, placed, refuse, Refused } from './guard.ts';
import { newRefused, ROOTS, SCHEMAS, rootFile, sha256, stale, there } from './guard.ts';
import { apply, type Op } from './edit_model.ts';
import { gate, others, still, users } from './find.ts';
import { KINDS } from './kinds.ts';
import { knownBy } from './known_by.ts';
import { edit, located } from './prose.ts';
import { compiledCartridge, ids, restructure, set } from './scene_card.ts';
import { onCopy, risked, side, tried } from './trial.ts';
import { loka, opened, worlds } from './worlds.ts';

type By = 'editor' | 'outside';
export type Changed = { file: string; sha256: string | null; by: By };
export type Change = { file: string; before: Bytes; after: Bytes };
type Entry = { id: number; at: number; what: string; by: By; files: Change[]; of?: number }; // `of`: the entry an undo took back
export type Answer = [status: number, body: unknown];
type Sent = Record<string, any>;
type Tree = ReturnType<typeof tree>;

const CAP = 64 * 1024 * 1024; // journal characters, every entry's before and after
export const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const diff = (a: Map<string, Bytes>, b: Map<string, Bytes>): Change[] =>
  [...new Set([...a.keys(), ...b.keys()])]
    .filter((f) => a.get(f) !== b.get(f))
    .map((file) => ({ file, before: a.get(file) ?? null, after: b.get(file) ?? null }));
const bytesOf = (root: string) =>
  new Map(files(root).map((rel) => [rel, current(join(root, rel))]));
const size = (e: Entry) =>
  e.files.reduce((n, f) => n + (f.before?.length ?? 0) + (f.after?.length ?? 0), 0);

function tree(source: string, push: (changed: Changed[]) => void) {
  const root = realpathSync(source); // macOS: /var is /private/var
  const snapshot = () => bytesOf(root);
  // the bytes as last seen: a burst diffs against them, so an editor write is journaled once
  return {
    root,
    push,
    snapshot,
    cache: snapshot(),
    journal: [] as Entry[],
    ids: Math.floor(Math.random() * 2 ** 40), // a random start, so no run reuses another's ids (a kept Undo chip)
    total: 0,
    busy: 0,
  };
}

function record(t: Tree, what: string, by: By, changes: Change[], of?: number) {
  for (const c of changes) c.after === null ? t.cache.delete(c.file) : t.cache.set(c.file, c.after);
  const entry = { id: ++t.ids, at: Date.now(), what, by, files: changes, ...(of && { of }) };
  t.journal.unshift(entry);
  t.total += size(entry);
  while (t.total > CAP && t.journal.length > 1) t.total -= size(t.journal.pop()!);
  t.push(changes.map(({ file, after }) => ({ file, sha256: sha256(after), by })));
  return entry.id;
}
/** What changed outside the editor since the bytes last seen is journaled and pushed `outside`.
 * ponytail: rereads every source file per burst; fine at showcase size, hash by mtime when not. */
function seen(t: Tree) {
  const changes = diff(t.cache, t.snapshot());
  if (changes.length) record(t, 'outside', 'outside', changes);
}
export function put(root: string, rel: string, after: Bytes) {
  const path = join(root, rel);
  if (after === null) return rmSync(path);
  mkdirSync(dirname(path), { recursive: true });
  rmSync(`${path}.tmp`, { force: true }); // a planted link there is removed, never followed
  try {
    writeFileSync(`${path}.tmp`, after, { flag: 'wx' });
    renameSync(`${path}.tmp`, path);
  } catch (e) {
    rmSync(`${path}.tmp`, { force: true }); // else it is taken for another program's
    throw e;
  }
}
/** Another program saved a file between its read and its write: `post` runs the route again on that. */
class Again extends Error {}
/** All of `changes`, or none when a file is not as it was read: what another program saved is never written over.
 * ponytail: a save in the part of a millisecond between a look and its write is still lost; no file call closes it. */
function written(t: Tree, changes: Change[]) {
  // what goes, last: a server killed midway leaves a moved file in both places, never in none
  const order = [...changes].sort((a, b) => Number(a.after === null) - Number(b.after === null));
  const holds = (c: Change, bytes: Bytes) => current(join(t.root, c.file)) === bytes;
  const look = (c: Change) => {
    if (!holds(c, c.before)) throw new Again();
  };
  order.forEach(look); // before the first write, so few stop midway
  const wrote: Change[] = [];
  try {
    for (const c of order) (look(c), put(t.root, c.file, c.after), wrote.push(c));
  } catch (e) {
    for (const c of wrote) if (holds(c, c.after)) put(t.root, c.file, c.before);
    throw e;
  }
}
function noted(t: Tree, what: string, changes: Change[], of?: number): Answer {
  const id = record(t, what, 'editor', changes, of);
  return [200, { id, file: changes[0].file, sha256: sha256(changes[0].after) }];
}
function done(t: Tree, what: string, changes: Change[]) {
  written(t, changes);
  return noted(t, what, changes);
}
/** The file's bytes, if the caller's `was` is still their sha256; else a 409 with them. */
function fresh(path: string, was: unknown) {
  const bytes = readFileSync(path, 'utf8');
  return sha256(bytes) === was ? bytes : stale(bytes);
}

async function change(t: Tree, sent: Sent): Promise<Answer> {
  const { file, was, ops } = sent;
  const first = file === 'text.json' && was === null; // a new world has no words of its own until its first
  const path = guarded(t.root, file, first ? 'create' : 'read');
  if (!file.endsWith('.json')) refuse(400, 'a scene file changes by /edit, a line at a time');
  const before = first ? null : fresh(path, was);
  let doc: unknown;
  try {
    doc = JSON.parse(before ?? '{}');
  } catch {
    refuse(400, `${file} is not JSON: fix it first`);
  }
  if (!Array.isArray(ops)) refuse(400, 'ops: an array');
  try {
    for (const op of ops) apply(doc, op);
  } catch (e) {
    refuse(400, (e as Error).message); // apply throws only its Refused, which names the reason
  }
  const rows = file.slice(0, -5);
  const key = ROWS.includes(rows) && risked(rows, JSON.parse(before!), doc);
  const fields = [...new Set((ops as Op[]).map((op) => op.path[0]))].join(' '); // Recent names what changed (loka-hcnlh.131)
  const after = knownBy(file, before, json(doc), json);
  if (key) {
    const settled = await tried(t.snapshot, file, after, key);
    if (t.busy) refuse(409, 'a /new is running'); // begun meanwhile
    if (!settled) return change(t, sent);
  }
  return done(t, `change ${file} ${fields}`.trimEnd(), [{ file, before, after }]);
}

const ROWS = ['facts', 'resources', 'attributes']; // root files of `{"<name>": {"<key>": definition}}`
/** Delete one definition: its file and the set it takes (find.ts taken), or with `key` its row of a
 * ROWS file; refused while another definition still names it (the compile would refuse the dangling ref). */
function remove(t: Tree, { file, was, key, also }: Sent, artifact = '') {
  const path = guarded(t.root, file, 'read');
  const section = String(file).replace(/\.json$/, '');
  if (key !== undefined && ROWS.includes(section))
    return unrow(t, path, section, key, was, artifact);
  if (!file.includes('/') || rootFile(file))
    refuse(400, `${file} is a root file: delete its rows, not the file`);
  const { set, left } = gate(t.root, artifact, file);
  if (left.length) refuse(400, `${set.map((m) => m.key).join(', ')} ${still(set, left)}`);
  const before = fresh(path, was);
  return done(t, `delete ${file}`, [
    { file, before, after: null },
    ...others(t.root, file, set, also),
  ]);
}
/** A row takes no other file with it (a template only a row names is the compile's to report). */
function unrow(
  t: Tree,
  path: string,
  section: string,
  key: unknown,
  was: unknown,
  artifact: string,
) {
  if (!named(key)) return refuse(400, 'key: [a-z0-9_]+');
  const left = users(t.root, artifact, section, key);
  if (left.length) refuse(400, `${key} ${still([], left)}`);
  const before = fresh(path, was);
  let doc: any;
  try {
    doc = JSON.parse(before);
  } catch {
    refuse(400, `${section}.json is not JSON: fix it first`);
  }
  if (!Object.hasOwn(doc?.[section] ?? {}, key)) refuse(400, `${section}.json has no ${key}`);
  delete doc[section][key];
  return done(t, `delete ${section} ${key}`, [
    { file: `${section}.json`, before, after: json(doc) },
  ]);
}
function move(t: Tree, { file, was, area }: Sent) {
  const path = guarded(t.root, file, 'read');
  const at = placed(file) ?? refuse(400, `${file} is not a definition file`);
  if (area !== null && !named(area)) refuse(400, 'area: [a-z0-9_]+, or null for the root');
  const target = `${area ? `areas/${area}/` : ''}${at.dir}/${at.key}.${at.ext}`;
  guarded(t.root, target, 'create');
  const bytes = fresh(path, was);
  const cut = at.dir === 'scenes' && at.ext === 'json' && file.slice(0, -4) + 'cut'; // its steps (CutFiles)
  const steps = cut && there(join(t.root, cut)) ? current(guarded(t.root, cut, 'read')) : null;
  const to = target.slice(0, -4) + 'cut';
  if (steps !== null) guarded(t.root, to, 'create');
  return done(t, `move ${file} to ${target}`, [
    { file: target, before: null, after: bytes },
    { file, before: bytes, after: null },
    ...(steps === null
      ? []
      : [
          { file: to, before: null, after: steps },
          { file: cut as string, before: steps, after: null },
        ]),
  ]);
}

/** Takes back `id`, or a gesture's `ids`: all or, when one cannot be, none, as a compile's reload between two requests
 * would lose the second (loka-mgcff.21). */
function undo(t: Tree, { id, ids = [id] }: Sent) {
  if (!Array.isArray(ids) || !ids.length) refuse(400, 'ids: a list of journal ids');
  const known = (n: unknown) => t.journal.some((e) => e.id === n);
  for (const n of ids) if (!known(n)) refuse(404, `no journal entry ${n}`);
  const entries = t.journal.filter((e) => ids.includes(e.id)); // newest first
  const left = new Map<string, Bytes>(); // each file as the entries taken back so far leave it
  const now = new Map<string, Bytes>();
  for (const c of entries.flatMap((e) => e.files)) {
    const path = guarded(t.root, c.file, there(join(t.root, c.file)) ? 'read' : 'create');
    const bytes = left.has(c.file) ? left.get(c.file)! : current(path);
    if (bytes !== c.after) refuse(409, { file: c.file, bytes, sha256: sha256(bytes) });
    if (!left.has(c.file)) now.set(c.file, bytes);
    left.set(c.file, c.before);
  }
  const all = [...left].map(([file, after]) => ({ file, before: now.get(file)!, after }));
  written(
    t,
    all.filter((c) => c.before !== c.after),
  );
  return entries
    .map((e) => {
      const back = e.files.map((c) => ({ file: c.file, before: c.after, after: c.before }));
      return noted(t, `undo ${e.what}`, back, e.id);
    })
    .at(-1)!;
}

const kindOf = (dir: string) => KINDS.find((k) => k.dir === dir);
/** loka.new on a copy, and what it wrote there written here in one go: the entry holds nothing another program saved
 * meanwhile. When it saved anything, New is made again: it may be in these files, take the name, or remove what New names. */
async function create(t: Tree, sent: Sent): Promise<Answer> {
  const { kind, name, from, area, extends: up } = sent;
  const fromOk =
    from === undefined ||
    (['cutscene', 'actions', 'reactions'].includes(kind as string)
      ? named(from)
      : named(from?.room) && named(from?.direction));
  const optional = (v: unknown) => v == null || named(v);
  if (!named(kind) || !named(name) || !fromOk || !optional(area) || !optional(up))
    refuse(400, 'kind, name, area, extends, from or from.room and from.direction: [a-z0-9_]+');
  const why = newRefused(t.root, kind, name);
  if (why) refuse(400, why);
  t.busy++;
  try {
    const before = t.snapshot();
    const changes = await onCopy(before, async (copy) => {
      const refused = await loka([
        kind,
        name,
        ...(from ? ['--from', ...(from.room ? [from.room, from.direction] : [from])] : []),
        ...(area ? ['--area', area] : []),
        ...(up ? ['--extends', up] : []),
        copy,
      ]);
      const plain = refused // mix's CLI line in the builder's words
        ?.replaceAll(`${copy}/`, '')
        .replace(/^\*\* \(Mix\) mix loka\.new: /, '')
        .replace(/^no (\w+)/, (_, dir) => `no ${kindOf(dir)?.many ?? dir}`)
        .replace(/bin\/loka new (\w+) \S+/, (_, dir) => `use New ${kindOf(dir)?.one ?? dir}`);
      return plain === undefined ? diff(before, bytesOf(copy)) : refuse(400, plain);
    });
    seen(t);
    if (diff(before, t.cache).length) throw new Again();
    const files = changes.map((c) => c.file);
    written(t, changes);
    return [200, { id: record(t, `new ${kind} ${name}`, 'editor', changes), files }];
  } finally {
    t.busy--;
  }
}

/** The abstract definitions a new one, or its Pattern, may extend: files at the root or
 * in an area folder; the compile drops them, so /story has none.
 * ponytail: walks and parses every definition file per story change; cache by the watcher's bursts when slow. */
const templates = (root: string) =>
  files(root).flatMap((rel) => {
    const at = placed(rel);
    if (at?.ext !== 'json') return []; // mutate-skip: a file of another kind does not parse and is passed over below
    if (there(join(root, rel))?.isSymbolicLink()) return []; // read nothing outside the tree
    try {
      const doc = JSON.parse(readFileSync(join(root, rel), 'utf8'));
      return doc?.abstract === true ? [{ dir: at.dir, key: at.key }] : [];
    } catch {
      return []; // mutate-skip: a half-written file is the compile's to report
    }
  });

let defs: { $defs: unknown } | undefined;
/** A `.scene`'s dialogue words in the last compile (the push carries only changed keys), for the
 * Scene card's Edit in Book: `dialogue.<key>.` and its nested sets' `dialogue.<key>_`. */
function sceneText(artifact: string | undefined, key: string) {
  if (!artifact || !existsSync(artifact)) return {};
  const { text } = JSON.parse(JSON.parse(readFileSync(artifact, 'utf8')).canonical);
  return Object.fromEntries(
    Object.entries(text as Record<string, string>).filter(([k]) =>
      [`dialogue.${key}.`, `dialogue.${key}_`].some((p) => k.startsWith(p)),
    ),
  );
}
type Last = { places: Record<string, string>; artifact?: string };
type Got = Answer | undefined;
function get(t: Tree, url: string, { places, artifact }: Last): Got | Promise<Got> {
  const { pathname, searchParams } = new URL(url, 'http://localhost');
  if (pathname === '/source') {
    const rel = searchParams.get('file');
    const bytes = readFileSync(guarded(t.root, rel, 'read'), 'utf8');
    const at = placed(rel!);
    const kind = at?.dir ?? rel!.split(/[/.]/)[0];
    const text = at?.ext === 'scene' ? { text: sceneText(artifact, at.key) } : {};
    return [
      200,
      { bytes, sha256: sha256(bytes), kind, key: at?.key ?? null, area: at?.area ?? null, ...text },
    ];
  }
  const schema = /^\/schema\/([a-z_]+)$/.exec(pathname)?.[1];
  if (schema !== undefined) {
    if (![...DIRS, ...ROOTS, 'areas'].includes(schema)) return [404, `no source schema ${schema}`];
    defs ??= JSON.parse(readFileSync(join(SCHEMAS, 'defs.schema.json'), 'utf8'));
    const stub = JSON.parse(readFileSync(join(SCHEMAS, `${schema}.schema.json`), 'utf8'));
    return [
      200,
      { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs!.$defs },
    ];
  }
  if (pathname === '/line')
    return located(t.root, searchParams.get('key') ?? '', searchParams.get('words') ?? '', places);
  if (pathname === '/side') {
    const [room, dir] = ['room', 'dir'].map((k) => searchParams.get(k) ?? '');
    return side(t.snapshot(), room, dir).then((told) => [200, told]);
  }
  if (pathname === '/world') return worlds(t.root);
  if (pathname === '/templates') return [200, templates(t.root)];
  if (pathname === '/journal')
    return [200, t.journal.map(({ files: fs, ...e }) => ({ ...e, files: fs.map((c) => c.file) }))];
}

type Post = (t: Tree, sent: Sent, artifact?: string) => Answer | Promise<Answer>;
const POSTS: Record<string, Post> = {
  '/change': change,
  '/edit': (t, sent) =>
    edit(t.root, sent, (what, c) =>
      done(t, what, [{ ...c, after: knownBy(c.file, c.before, c.after!, json) }]),
    ),
  '/set': (t, sent, artifact) =>
    set(
      t.root,
      sent,
      () => ids(compiledCartridge(artifact)),
      (what, c) => done(t, what, [c]),
    ),
  '/restructure': (t, sent, artifact) =>
    restructure(t.root, sent, (what, cs) => done(t, what, cs), artifact),
  '/delete': remove,
  '/move': move,
  '/undo': undo,
  '/new': create,
  '/world': opened,
};
export const writes = (url: string) => Object.hasOwn(POSTS, url);

async function answered<A extends Answer | undefined>(run: () => A | Promise<A>): Promise<A> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof Refused) return [e.status, e.body] as A;
    throw e;
  }
}

/** The write path over one source tree; `push` carries each write's `changed` to the page and
 * `places` is the last compile's `~` key => file:line and `artifact` its file. */
export function writer(
  source: string,
  push: (changed: Changed[]) => void,
  places: () => Record<string, string> = () => ({}),
  artifact?: string,
) {
  const t = tree(source, push);
  return {
    get: (url: string) => answered(() => get(t, url, { places: places(), artifact })),
    // one at a time beside /new's seconds and a world being made, and none once the watcher leaves for another (worlds.ts)
    post: (url: string, sent: Sent) =>
      answered(async () => {
        if (t.busy) refuse(409, 'a /new is running');
        for (let round = 0; round < 10; round++)
          try {
            return await POSTS[url](t, sent, artifact);
          } catch (e) {
            if (!(e instanceof Again)) throw e;
          }
        return refuse(409, 'Another program keeps saving files here. Try again when it is done.');
      }),
    busy: () => t.busy > 0,
    /** After an fs burst. */
    seen: () => seen(t),
  };
}
