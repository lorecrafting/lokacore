// Build's find (docs/system/cartridge.md#author-preview): a key or words to each source
// file:line, and each definition whose refs name that key. The refs come from the compiled artifact,
// where the compiler has already expanded every short ref (lib/loka/content/leaf_refs.ex, resolve.ex).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { current, placed, refuse, sha256 } from './guard.ts';
import { files } from './todo.ts';
import { type Obj, step } from '../src/content/cartridge_refs.ts';
import { scopeSites } from '../src/content/cartridge_scoped_facts.ts';

const CAP = 100; // a one-letter search answers at once; `total` says how many there were
type Ref = { key: string; kind: string; cartridge_id: string };
export type Referrer = { kind: string; by: string; at?: string };

const isRef = (v: object): v is Ref => 'cartridge_id' in v && 'key' in v && 'kind' in v;
/** Every definition `v` names, in artifact order, with the path that names it (`exits.north.to`, an
 * array index as its own step). The one ref walk, shared with the area index (`index.ts`). */
export function refsIn(v: unknown, at = ''): { at: string; kind: string; key: string }[] {
  if (Array.isArray(v)) return v.flatMap((x, i) => refsIn(x, at ? `${at}.${i}` : `${i}`));
  if (!v || typeof v !== 'object') return [];
  if (isRef(v)) return [{ at, kind: v.kind, key: v.key }];
  return Object.entries(v).flatMap(([k, x]) => refsIn(x, at ? `${at}.${k}` : k));
}
// The kinds under which `v` names `q`.
const named = (v: unknown, q: string) =>
  new Set(refsIn(v).flatMap((r) => (r.key.toLowerCase() === q ? [r.kind] : [])));

// 0 when the file never spells the key (say, a copy from `extends`): nothing invented.
const lineOf = (path: string, q: string) =>
  readFileSync(path, 'utf8')
    .split('\n')
    .findIndex((l) => l.toLowerCase().includes(q)) + 1;

/** The definitions that refer to `q`, by section and short name, located in the source when a file is named for them. */
function referrers(source: string, artifact: string, query: string, rels: string[]): Referrer[] {
  const q = query.toLowerCase(); // `named` and `lineOf` take it lowered
  if (!existsSync(artifact)) return [];
  const { canonical } = JSON.parse(readFileSync(artifact, 'utf8')) as { canonical: string };
  const { text, manifest, lock, ...cartridge } = JSON.parse(canonical) as Record<string, unknown>;
  const found: Referrer[] = [];
  for (const [section, value] of Object.entries(cartridge)) {
    const keyed = value && typeof value === 'object' && !Array.isArray(value);
    const defs = keyed && !isRef(value) ? Object.entries(value) : [];
    const whole = defs.length === 0 || !defs.every(([k]) => k.includes('@'));
    for (const [name, def] of whole ? [[section, value] as const] : defs)
      for (const kind of named(def, q)) {
        const short = name.slice(name.lastIndexOf('/') + 1);
        const by = whole ? section : `${section}/${short}`;
        // Scripted actions are authored under actions/.
        const stem = by.replace(/^scripted_actions\//, 'actions/');
        const file = rels.find((r) => r.startsWith(`${stem}.`));
        const line = file ? lineOf(join(source, file), q) : 0;
        found.push({ kind, by, ...(line > 0 && { at: `${file}:${line}` }) });
      }
  }
  return found;
}

/** Every source line holding `q` (case-insensitive) that `keep` takes, and every definition referring to the key `q`. */
export function find(
  source: string,
  artifact: string,
  q: string,
  keep: (hit: { at: string; text: string }) => boolean = () => true,
) {
  const rels = files(source);
  const hits: { at: string; text: string }[] = [];
  let total = 0;
  const lower = q.toLowerCase();
  for (const rel of q ? rels : [])
    readFileSync(join(source, rel), 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (!line.toLowerCase().includes(lower)) return;
        const hit = { at: `${rel}:${i + 1}`, text: line.trim() };
        if (keep(hit) && ++total <= CAP) hits.push(hit);
      });
  return { hits, total, refs: referrers(source, artifact, q, rels) };
}

/** Whether `list`, a thing's `behaviours` as written (names, or `{behaviour, with}`), takes behaviour `key`. */
export const takes = (list: unknown, key: string) =>
  Array.isArray(list) && list.some((b) => (b?.behaviour ?? b) === key);
/** Every definition as written, a file's own and an `areas/<a>.json` bundle's, with its folder and place. */
export function sourceDefs(source: string, rels: string[]) {
  type Def = Record<string, unknown>;
  return rels.flatMap((rel): { dir: string; by: string; at: string; def: Def }[] => {
    const own = placed(rel);
    const bundle = /^areas\/[a-z0-9_]+\.json$/.test(rel);
    if (!bundle && own?.ext !== 'json') return [];
    let doc: Def;
    try {
      doc = JSON.parse(readFileSync(join(source, rel), 'utf8')) ?? {};
    } catch {
      return []; // a file that is not JSON is the compile's to report
    }
    if (!bundle)
      return [{ dir: own!.dir, by: rel.replace(/\.json$/, ''), at: `${rel}:1`, def: doc }];
    return Object.entries(doc).flatMap(([dir, defs]) =>
      Object.entries((defs ?? {}) as Record<string, Def>).map(([k, def]) => {
        const n = lineOf(join(source, rel), `"${k}"`);
        return { dir, by: `${dir}/${k}`, at: `${rel}:${n || 1}`, def };
      }),
    );
  });
}
/** What a delete of `section/key` would leave dangling, so the compile would refuse it: the other
 * definitions whose refs name it as its own kind, and the source files that extend it.
 * ponytail: reads the last good compile, so a definition added under Hold or since a refused compile
 * is not seen; recompile first when that bites. Nor is a behaviour a child hands its parent through `with`
 * (`{"param"}`, no world does it yet): the compile refuses that delete, and Undo takes it back. */
export function users(source: string, artifact: string, section: string, key: string): Referrer[] {
  const rels = files(source);
  // what the compiler expands away, read in the source: a parent, and a behaviour a thing takes
  const names = (dir: string, def: Record<string, unknown>) =>
    dir === section && def?.extends === key
      ? 'extends'
      : section === 'behaviours' && takes(def?.behaviours, key) && 'behaviour';
  const expanded = sourceDefs(source, rels).flatMap(({ dir, by, at, def }) => {
    const kind = names(dir, def);
    return kind ? [{ kind, by, at }] : [];
  });
  if (!existsSync(artifact)) return expanded;
  const c = JSON.parse(JSON.parse(readFileSync(artifact, 'utf8')).canonical);
  const defs = { ...c[section], ...(section === 'actions' && c.scripted_actions) }; // scripted actions are authored under actions/
  const own = Object.keys(defs).find((k) => k.endsWith(`/${key}`)); // `<cartridge>@<version>:<kind>/<key>`
  const kind = own?.slice(own.indexOf(':') + 1, own.lastIndexOf('/'));
  // its own refs, and the layout row the delete drops with a room, leave nothing dangling
  const refs = referrers(source, artifact, key, rels).filter(
    (r) =>
      r.kind === kind &&
      r.by.replace(/^scripted_actions\//, 'actions/') !== `${section}/${key}` &&
      r.by !== 'layout',
  );
  return [...refs, ...expanded];
}

const CLOCKED = /^(fact|time_)/; // the ops and events that name their subject themselves
/** The users of fact `key` that would not take it kept as `spec` says: one for each thing, one for each pair.
 * The loader's own rule over the last good compile; a setting that names a fact outside an op reads it one way only. */
function misfits(source: string, artifact: string, key: string, spec: Obj): Referrer[] {
  if (!existsSync(artifact)) return [];
  const c = JSON.parse(JSON.parse(readFileSync(artifact, 'utf8')).canonical);
  const own = Object.keys(c.facts ?? {}).find((k) => k.endsWith(`/${key}`));
  if (!own || !turned(c.facts[own], spec)) return []; // back to how the world last ran
  const { per_subject, npc_pair, scopes } = spec;
  c.facts[own] = { ...c.facts[own], per_subject, npc_pair, scopes };
  const wrong = scopeSites(c).map((d) => d.path); // none before: it compiled
  const outside = (_: string, v: Obj) =>
    CLOCKED.test(v?.op ?? v?.event) ? { ...v, fact: undefined } : v;
  return users(source, artifact, 'facts', key).filter(({ by }) => {
    const [section, short] = by.split('/') as [string, string?];
    const id = short && Object.keys(c[section]).find((k) => k.endsWith(`/${short}`));
    const at = `.cartridge.${section}${id ? step(id) : ''}`;
    const bare = JSON.parse(JSON.stringify(id ? c[section][id] : c[section], outside));
    return wrong.some((w) => w.startsWith(at)) || named(bare, key).has('fact');
  });
}
const turned = (a: Obj, b: Obj) =>
  ['per_subject', 'npc_pair'].some((f) => (a?.[f] === true) !== (b?.[f] === true));
/** Whether the source still spells `key` anywhere but its own row: what the last good compile read may be gone since. */
const spelt = (source: string, section: string, key: string, now: Obj) =>
  files(source)
    .filter((rel) => rel !== `${section}.json`)
    .map((rel) => readFileSync(join(source, rel), 'utf8'))
    .concat(JSON.stringify({ ...now, [section]: { ...now[section], [key]: undefined } }))
    .some((text) => new RegExp(`\\b${key}\\b`).test(text));
/** Refuses a write to a file of rows (facts, pools, attributes) that takes out a row something still names, or
 * keeps a fact as something that reads or sets it cannot: the compile would refuse it, and the world stop. */
export function spared(source: string, artifact: string, section: string, was: Obj, now: Obj) {
  for (const [key, row] of Object.entries(Object(was[section])) as [string, Obj][]) {
    const kept = Object(now[section])[key];
    const left = !kept
      ? users(source, artifact, section, key)
      : section === 'facts' && turned(row, kept)
        ? misfits(source, artifact, key, kept)
        : [];
    if (left.length && spelt(source, section, key, now)) refuse(400, `${key} ${still([], left)}`);
  }
}

const read = (source: string, rel: string) => {
  try {
    return JSON.parse(readFileSync(join(source, rel), 'utf8'));
  } catch {
    return null; // a missing file, or one that is not JSON, is the compile's to report
  }
};
export type Member = { rel: string; dir: string; key: string };
// a ref's `by` names its artifact section; a scripted action's source dir is actions/
// an extends referrer is its file (areas/<a>/ prefixed), an artifact one its section
const own = (by: string) =>
  by.replace(/^areas\/\w+\//, '').replace(/^scripted_actions\//, 'actions/');
/** What a delete of `file` (`at`: its kind and key) takes with it in one entry, so it leaves nothing
 * dangling, and what outside that set still names a member: a transport's return leg that names it
 * back (each leg's `reverse` names the other), a cutscene's `.cut`, and each template only the set names (death.ex:121-131
 * refuses a template item no population or death names), a template only another taken one names
 * included. The deleted file is the set's first. */
export function taken(
  source: string,
  artifact: string,
  file: string,
  at: { dir: string; key: string },
) {
  const set: Member[] = [{ rel: file, ...at }];
  const add = (rel: string) => set.push({ rel, dir: placed(rel)!.dir, key: placed(rel)!.key });
  const has = (by: string) => set.some((m) => `${m.dir}/${m.key}` === own(by));
  const back = at.dir === 'transports' && read(source, file)?.reverse;
  const leg = back && join(dirname(file), `${back}.json`);
  if (leg && leg !== file && read(source, leg)?.reverse === at.key) add(leg);
  const cut = at.dir === 'scenes' && file.replace(/\.json$/, '.cut'); // a cutscene's steps (CutFiles)
  if (cut && cut !== file && existsSync(join(source, cut))) add(cut);
  const templates = files(source).filter((rel) => {
    const p = placed(rel);
    if (p?.ext !== 'json' || (p.dir !== 'npcs' && p.dir !== 'items')) return false;
    const doc = read(source, rel);
    return doc?.spawn_template === true || doc?.location?.in === 'template';
  });
  for (let grew = true; grew;) {
    grew = false; // a template named only by one taken later in the same pass waits for the next
    for (const rel of templates) {
      if (set.some((m) => m.rel === rel)) continue;
      const by = users(source, artifact, placed(rel)!.dir, placed(rel)!.key).map((r) => r.by);
      if (by.length && by.every(has)) grew = add(rel) > 0;
    }
  }
  const left = set.flatMap((m) => users(source, artifact, m.dir, m.key)).filter((r) => !has(r.by));
  return { set, left };
}
/** A file delete's gate (write.ts remove, GET /users): the set it takes and what outside it still
 * names a member; a .scene is a dialogue (source.ex), a file no dir places takes nothing. */
export function gate(source: string, artifact: string, file: string) {
  const at = placed(file);
  const kind = file.endsWith('.scene') ? 'dialogues' : at?.dir;
  return at && kind
    ? taken(source, artifact, file, { dir: kind, key: at.key })
    : { set: [], left: [] };
}
export const still = (set: Member[], left: Referrer[]) =>
  `${set[1] ? 'are' : 'is'} still named by ${left.map((r) => r.at ?? r.by).join(', ')}: change those first`;
/** The other files a delete takes, each checked like the first (refused 409 with their shas unless
 * `also` sent each one's current sha), and the layout.json row of a deleted room. */
export function others(source: string, file: string, set: Member[], also?: Record<string, string>) {
  const rest = set.slice(1).map((m) => ({ file: m.rel, before: current(join(source, m.rel)) }));
  if (rest.some((o) => also?.[o.file] !== sha256(o.before)))
    refuse(409, { set: rest.map((o) => ({ file: o.file, sha256: sha256(o.before) })) });
  const gone = rest.map((o) => ({ ...o, after: null as string | null }));
  const room = placed(file)?.dir === 'rooms' ? placed(file)!.key : undefined;
  const layout = current(join(source, 'layout.json')); // another file's room matches no row
  try {
    const rows = JSON.parse(layout ?? 'null');
    const kept = Array.isArray(rows) ? rows.filter((r) => r?.room !== room) : rows;
    if (kept?.length < rows?.length) {
      const after = kept.length ? `${JSON.stringify(kept, null, 2)}\n` : null;
      return [...gone, { file: 'layout.json', before: layout, after }];
    }
  } catch {
    // a layout.json that is not JSON is the compile's to report
  }
  return gone;
}
