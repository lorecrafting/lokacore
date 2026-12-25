// Every thing of the world by its name, for the Project panel (contents.tsx) and its search (search.tsx): what it is,
// where it is, and the page it opens. Read from the last /story; a kind is kernel/ts/play/kinds.ts's.
import { KINDS, type Kind } from '../../../../kernel/ts/play/kinds.ts';
import { toLine } from './conversation.tsx';
import { load } from './generic.tsx';
import { given, learnedBy } from './given.ts';
import { areaName, brings, ruleRows } from './homes.tsx';
import { known } from './known.ts';
import { nameOf, sheetFor, stem } from './refs.ts';
import { whenPlays } from './trigger.tsx';

/** `name` with its key when another of its kind has the same and is in the same place; `where` the room, person or area it is with; `area` a
 * room's own. */
export type Thing = {
  ref: string;
  key: string;
  kind: Kind;
  name: string;
  page: string;
  where?: string;
  area?: string;
};
const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);
const NODE = new Map(KINDS.map((k) => [k.node, k]));
const named = (ref: string) => nameOf(ref, known.story, known.rooms);

const ROOT: Record<string, string> = { attribute: 'attributes.json', resource: 'resources.json' };
const READ = new Set(['fact', 'condition', 'story_point']); // kept with others in one file: what sets and reads it
const TALK = 'talk:'; // a conversation: a line of its speaker's page, no page of its own
/** Opens page `id` of a thing. */
export function visit(id: string, ref?: string) {
  const before = stored();
  if (id.startsWith(TALK)) toLine(id.slice(TALK.length));
  else known.open(id);
  if (ref) keep([ref, ...before]); // the thing itself: its page may be its speaker's, or one it shares
}
/** Whether root file `file` holds `key`. */
const own = (file: string, key: string) => {
  const doc = load(file)?.doc as Record<string, Record<string, object>> | undefined;
  return Object.values(doc ?? {}).some((defs) => Object.hasOwn(Object(defs), key));
};
/** The page thing `ref` of `node` opens: its own, else its file's; what reads it, for one with neither. */
function pageOf(ref: string, node: string) {
  const file = known.story?.homes?.[ref]?.from ?? known.files[ref] ?? known.story?.bundled?.[ref];
  if (READ.has(node)) return `trace:${ref}`;
  if (node === 'dialogue') return file && `${TALK}${ref}`; // else choices written within another's line
  // one kept in its area's one file has no page, but a room: its fields there
  if (node === 'room' || (['npc', 'item'].includes(node) && known.files[ref]))
    return `${node}:${keyOf(ref)}`;
  if (file) return sheetFor(file, known.files);
  const root = ROOT[node];
  // one of the pools every world has, in no file: what changes it
  if (node === 'resource' && !own('resources.json', keyOf(ref))) return `trace:${ref}`;
  return root && `def:${root}`;
}
/** Each placed thing's room, by ref (story.tsx `roomOf`'s edges), and each conversation's speaker. */
function places() {
  const rooms = new Set(known.rooms.map((r) => r.ref));
  const at = new Map<string, string>();
  for (const e of known.story?.graph?.edges ?? []) {
    if (e.path === '.room' && rooms.has(e.to)) at.set(e.from, e.to);
    if (e.path === '.items' && rooms.has(e.from)) at.set(e.to, e.from);
    if (e.path === '.npc') at.set(e.from, e.to);
  }
  return at;
}
/** What `ref` is called: a rule and a cutscene its *when*, spawns and a restock what they bring, any other its name, else its key. */
const called = (ref: string, node: string) =>
  node === 'reaction'
    ? (rules.get(ref) ?? named(ref))
    : (['population', 'replenish'].includes(node) && brings(ref)) ||
      (node === 'scene' && whenPlays(ref)) ||
      named(ref);
let rules = new Map<string, string>();

/** The areas and the behaviours, which are no node of the graph. */
function noNode(): Thing[] {
  const areas = [...new Set(known.rooms.flatMap((r) => r.area ?? []))].map((key) => ({
    ...{
      ref: `area:${key}`,
      key,
      kind: NODE.get('area')!,
      page: `area:${key}`,
      name: areaName(key),
    },
  }));
  // no node holds a behaviour: the ones whose rules a thing runs are known by the file those are written in
  const from = Object.values(known.story?.homes ?? {}).flatMap((h) => h.from ?? []);
  const behaviours = [...new Set(from.filter((f) => f.includes('behaviours/')))].map((file) => ({
    ...{
      ref: file,
      key: stem(file),
      kind: NODE.get('behaviour')!,
      page: `def:${file}`,
      name: stem(file),
    },
  }));
  return [...areas, ...behaviours];
}

function read(): Thing[] {
  const at = places();
  const once = new Set<string>();
  // a rule written once for every room of an area is a rule in each: one thing
  const refs = [...new Set(known.nodes.map((n) => n.ref))].filter((ref) => {
    const { at: home, rule } = known.story?.homes?.[ref] ?? {};
    const written = `${home} ${rule}`;
    return !rule || (!once.has(written) && once.add(written));
  });
  const node = (ref: string) => ref.slice(ref.indexOf(':') + 1, ref.lastIndexOf('/'));
  rules = new Map(
    ruleRows(refs.filter((r) => node(r) === 'reaction')).map((r) => [r.key, r.words]),
  );
  const areaOf = new Map(known.rooms.map((r) => [r.ref, r.area ?? undefined]));
  const made = refs.flatMap((ref): Thing[] => {
    const [kind, page] = [NODE.get(learnedBy(ref) ? 'spell' : node(ref)), pageOf(ref, node(ref))];
    if (!kind || !page) return [];
    const home = known.story?.homes?.[ref]?.at;
    const where = home?.startsWith('area:') ? areaName(home.slice(5)) : home || at.get(ref);
    return [
      {
        ...{ ref, key: keyOf(ref), kind, page, name: called(ref, kind.node) },
        // a rule's words say where it is
        ...(where &&
          kind.node !== 'reaction' && { where: where.includes('/') ? named(where) : where }),
        ...(areaOf.get(ref) && { area: areaOf.get(ref) }),
      },
    ];
  });
  const all = [...made, ...noNode()];
  const count = new Map<string, number>();
  const twin = (t: Thing) => `${t.kind.node} ${t.name} ${t.where ?? ''}`;
  for (const t of all) count.set(twin(t), (count.get(twin(t)) ?? 0) + 1);
  return all
    .map((t) => (count.get(twin(t))! > 1 ? { ...t, name: `${t.name} (${t.key})` } : t))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}
let kept: { of: unknown[]; all: Thing[] } | undefined;
/** Every thing, by name; read again when the world or the game drawn changes, not at each redraw. */
export function things() {
  const of = [known.nodes, known.story, known.files, known.rooms, !!given, load('resources.json')];
  if (!kept || of.some((x, i) => x !== kept!.of[i])) kept = { of, all: read() };
  return kept.all;
}
const LATELY = 'loka-build-lately';
const stored = (): string[] => JSON.parse(globalThis.localStorage?.getItem(LATELY) ?? '[]');
const keep = (ids: string[]) =>
  globalThis.localStorage?.setItem(LATELY, JSON.stringify([...new Set(ids)].slice(0, 20))); // mutate-skip: more than are shown, as some are no thing's
/** Remembers page `id` as the last opened; one that is no thing's, or several things', is never listed. */
export const visited = (id: string) => id.includes(':') && keep([id, ...stored()]);
/** The last `most` things opened, the latest first. */
export function lately(most = 5) {
  const by = new Map<string, Thing | undefined>();
  for (const t of things()) by.set(t.page, by.has(t.page) ? undefined : t).set(t.ref, t);
  return [...new Set(stored().flatMap((id) => by.get(id) ?? []))].slice(0, most);
}
