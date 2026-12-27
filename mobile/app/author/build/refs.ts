// A reference field's picks in their order (loka-hcnlh.128, audit F6.1): what the Book's room holds
// first (a room field: that room), then the rest, each by its name; the key is the name of the unnamed.
import { COMMANDS } from '../../../../kernel/ts/play/allowed.ts';
import { KINDS } from '../../../../kernel/ts/play/kinds.ts';
import { unwritten } from '../prose_rules.ts';
import { pool, stat } from './itemsaid.ts';

type Node = { ref: string; kind: string };
type Room = { ref: string; key: string; title: string; area?: string | null };
type Told = {
  graph?: { edges: { from: string; to: string; path: string }[] };
  names?: Record<string, string>;
};
/** The edges from what starts in a room (a person, a cutscene; an item) to that room. */
export const PLACED = new Set(['.room', '.location.room']);

/** What a room's `actions` may name (scripted_actions.ex `known`): the game's actions, quests and dialogues, as `nodes` of
 * one kind, and the commands. */
export const offers = (nodes: Node[]) => {
  const own = nodes.filter((n) => ['action', 'quest', 'dialogue'].includes(n.kind));
  return {
    nodes: own.map((n) => ({ ...n, kind: 'action' })),
    keys: [...new Set([...own.map((n) => keyOf(n.ref)), ...COMMANDS])],
  };
};

type Edge = { from: string; to: string; path: string };
const INSIDE = new Set([...PLACED, '.location.npc', '.location.item']);
const placed = new WeakMap<Edge[], Map<string, string>>(); // of one /story: what each thing starts in
/** Where each thing starts: its room, or who or what holds it; one a spawn brings, where that comes in. */
function starts(edges: Edge[]) {
  const all = new Map<string, string>();
  const homes = new Map(edges.flatMap((e) => (e.path === '.home' ? [[e.from, e.to]] : [])));
  for (const e of edges)
    if (e.path === '.npc' && homes.has(e.from)) all.set(e.to, homes.get(e.from)!);
  for (const e of edges) if (INSIDE.has(e.path)) all.set(e.from, e.to);
  return all;
}
/** The place `ref` is told apart by, in words: a room's is its area. */
export function placeOf(ref: string, story: Told | undefined, rooms: Room[]) {
  const area = rooms.find((r) => r.ref === ref)?.area;
  if (area) return area[0]!.toUpperCase() + area.slice(1).replaceAll('_', ' ');
  const edges = story?.graph?.edges;
  if (!edges) return undefined;
  if (!placed.has(edges)) placed.set(edges, starts(edges));
  const where = placed.get(edges)!.get(ref);
  return where && spaced(nameOf(where, story, rooms), where);
}
/** `name`, or where it is only the key of `ref`, that key as words. */
const spaced = (name: string, ref: string) =>
  name === keyOf(ref) ? name.replaceAll('_', ' ') : name;
/** `name` of `ref`, told apart from the rest of `alike`, called the same: by its place, and by a number where they share
 * that. A key is Build's own and never said. */
function apart(name: string, ref: string, alike: string[], story: Told | undefined, rooms: Room[]) {
  if (alike.length < 2) return name;
  const where = placeOf(ref, story, rooms);
  const same = alike.filter((r) => placeOf(r, story, rooms) === where).sort();
  const nth = same.length > 1 && `${same.indexOf(ref) + 1} of ${same.length}`;
  const by = [nth, where].filter(Boolean).join(', ');
  return by ? `${name} (${by})` : name;
}

/** `keys` of `kind` ordered for a pick, and each key's name, told apart from any other of the same: those joined to room
 * `here` (its key) first. */
export function ordered(
  kind: string,
  keys: string[],
  nodes: Node[],
  story: Told | undefined,
  rooms: Room[],
  here?: string,
) {
  const at = rooms.find((r) => r.key === here)?.ref;
  const near = new Set<string | undefined>(at ? [at] : []); // no room known: nothing first
  for (const e of story?.graph?.edges ?? [])
    if (PLACED.has(e.path) && (e.from === at || e.to === at)) near.add(e.from).add(e.to);
  const refs = new Map(
    nodes
      .filter((n) => n.kind === kind)
      .map((n) => [n.ref.slice(n.ref.lastIndexOf('/') + 1), n.ref]),
  );
  const short = { resource: pool, attribute: stat }[kind]; // `hp` and `str`, as the Book says them
  const called = (k: string) => {
    const name = refs.has(k) ? spaced(nameOf(refs.get(k)!, story, rooms), k) : k;
    return short?.(name) ?? name;
  };
  const alike = Map.groupBy(keys, (k) => called(k).toLowerCase()); // a typed name's case is not looked at
  const refAt = (k: string) => refs.get(k) ?? k;
  const all = Map.groupBy(refs.keys(), (k) => called(k).toLowerCase());
  const name = (k: string) => {
    const by = called(k).toLowerCase();
    const twins = alike.get(by) ?? []; // none for what is not one of `keys`
    if (twins.length < 2) return called(k);
    const every = new Set([...twins, ...(all.get(by) ?? [])]); // numbered as its page is, among those not picked from too
    return apart(called(k), refAt(k), [...every].map(refAt), story, rooms);
  };
  const rank = (k: string) => (near.has(refs.get(k)) ? 0 : 1);
  return {
    keys: [...keys].sort((a, b) => rank(a) - rank(b) || name(a).localeCompare(name(b))),
    name,
  };
}

/** `name` without what tells it from another of the same. */
export const bare = (name: string) => name.replace(/ \([^()]*\)$/, '');
export const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);
/** A ref's name in a builder label (loka-hcnlh.131): its written name or room title, else its key;
 * never `~` (ruling 9). An empty name or title is unwritten too. */
export function nameOf(ref: string, story: Told | undefined, rooms: Room[]) {
  const title = rooms.find((r) => r.ref === ref)?.title;
  return story?.names?.[ref] || (title && !unwritten(title) ? title : '') || keyOf(ref);
}
/** A ref's name, told apart from another of its kind with the same, five rats by where they are. One with none, its key as words. */
export function oneName(
  ref: string,
  files: Record<string, string>,
  story: Told | undefined,
  rooms: Room[],
) {
  const name = nameOf(ref, story, rooms);
  const kind = ref.slice(0, ref.lastIndexOf('/') + 1);
  const alike = Object.keys(files).filter((r) => r === ref || (r.startsWith(kind) && nameOf(r, story, rooms) === name)); // prettier-ignore
  return apart(spaced(name, ref), ref, alike, story, rooms);
}
/** A text key in a label: its thing's name and what of it (`Old Bram › room line`), else the key. */
export function lineName(
  key: string,
  files: Record<string, string>,
  story: Told | undefined,
  rooms: Room[],
) {
  const [kind, own, ...part] = key.split('.');
  const ref = part.length && Object.keys(files).find((r) => r.endsWith(`:${kind}/${own}`));
  if (!ref) return key;
  return [oneName(ref, files, story, rooms), ...part.map((p) => p.replaceAll('_', ' '))].join(
    ' › ',
  );
}
/** The graph's kind `node` in the author's word. */
export const kindSaid = (node: string) => KINDS.find((k) => k.node === node)?.one ?? node;
/** What kind of thing `ref` is, in the same. */
export const kindOf = (ref: string) =>
  kindSaid(ref.slice(ref.indexOf(':') + 1, ref.lastIndexOf('/')));
/** `<name> (<kind>)` for a ref (`<cartridge>@<version>:<kind>/<key>`): a sheet head, a referrer. */
export const nameKind = (ref: string, story: Told | undefined, rooms: Room[]) =>
  `${spaced(nameOf(ref, story, rooms), ref)} (${kindOf(ref)})`;
/** A source file's ref under the last /story (`files`: ref → file), if it defines one. */
export const refOf = (file: string, files: Record<string, string>) =>
  Object.keys(files).find((r) => files[r] === file);
/** The sheet `file` opens at: a quest's own page, else its fields. An abstract one, in no game, has no page. */
export const sheetFor = (file: string, files: Record<string, string>) => {
  const [, quest] = /:quest\/(\w+)$/.exec(refOf(file, files) ?? '') ?? [];
  return quest ? `quest:${quest}` : `def:${file}`;
};
/** The files that hold no one thing (guard.ts ROOTS, the map's layout aside), by what they hold; the /story names none. */
export const ROOT: Record<string, string> = {
  'cartridge.json': 'World settings',
  'facts.json': 'Facts',
  'resources.json': 'Pools',
  'attributes.json': 'Attributes',
  'text.json': 'Text',
};
/** A file with no ref in a label: its key, the path's last segment with no extension. */
export const stem = (file: string) => keyOf(file).replace(/\.\w+$/, '');
/** A file in a label: its ref's `oneName`, else its stem; never a path. */
export const fileName = (
  file: string,
  files: Record<string, string>,
  story: Told | undefined,
  rooms: Room[],
) => {
  const ref = refOf(file, files);
  return ref ? oneName(ref, files, story, rooms) : (ROOT[file] ?? stem(file));
};
