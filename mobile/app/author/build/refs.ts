// A reference field's picks in their order (loka-hcnlh.128, audit F6.1): what the Book's room holds
// first (a room field: that room), then the rest, each by its name; the key is the name of the unnamed.
import { COMMANDS } from '../../../../kernel/ts/play/allowed.ts';
import { unwritten } from '../prose_rules.ts';

type Node = { ref: string; kind: string };
type Room = { ref: string; key: string; title: string };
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

/** `keys` of `kind` ordered for a pick, and each key's name, with its key where another has the same: those joined to room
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
  const called = (k: string) => (refs.has(k) ? nameOf(refs.get(k)!, story, rooms) : k);
  // two that a typed name could mean: named alike but for case, or one by another's key
  const seen = new Map<string, number>();
  for (const w of keys.flatMap((k) => (called(k) === k ? [k] : [k, called(k)])))
    seen.set(w.toLowerCase(), (seen.get(w.toLowerCase()) ?? 0) + 1);
  const twin = (k: string) => seen.get(called(k).toLowerCase())! > (called(k).toLowerCase() === k ? 2 : 1); // prettier-ignore
  const name = (k: string) => (called(k) !== k && twin(k) ? `${called(k)} (${k})` : called(k));
  const rank = (k: string) => (near.has(refs.get(k)) ? 0 : 1);
  return {
    keys: [...keys].sort((a, b) => rank(a) - rank(b) || name(a).localeCompare(name(b))),
    name,
  };
}

export const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);
/** A ref's name in a builder label (loka-hcnlh.131): its written name or room title, else its key;
 * never `~` (ruling 9). An empty name or title is unwritten too. */
export function nameOf(ref: string, story: Told | undefined, rooms: Room[]) {
  const title = rooms.find((r) => r.ref === ref)?.title;
  return story?.names?.[ref] || (title && !unwritten(title) ? title : '') || keyOf(ref);
}
/** A ref's name, with its key when another of its kind has the same: five rats are told apart. */
export function oneName(
  ref: string,
  files: Record<string, string>,
  story: Told | undefined,
  rooms: Room[],
) {
  const name = nameOf(ref, story, rooms);
  const kind = ref.slice(0, ref.lastIndexOf('/') + 1);
  const twin = (r: string) => r !== ref && r.startsWith(kind) && nameOf(r, story, rooms) === name;
  return Object.keys(files).some(twin) ? `${name} (${keyOf(ref)})` : name;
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
/** `<name> (<kind>)` for a ref (`<cartridge>@<version>:<kind>/<key>`): a sheet head, a referrer. */
export const nameKind = (ref: string, story: Told | undefined, rooms: Room[]) =>
  `${nameOf(ref, story, rooms)} (${ref.slice(ref.indexOf(':') + 1, ref.lastIndexOf('/'))})`;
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
