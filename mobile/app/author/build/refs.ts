// A reference field's picks in their order (loka-hcnlh.128, audit F6.1): what the Book's room holds
// first (a room field: that room), then the rest, each by its name; the key is the name of the unnamed.
import { unwritten } from '../prose_rules.ts';

type Node = { ref: string; kind: string };
type Room = { ref: string; key: string; title: string };
type Told = {
  graph?: { edges: { from: string; to: string; path: string }[] };
  names?: Record<string, string>;
};
const PLACED = new Set(['.room', '.items']); // a placement edge (story.tsx `roomOf`): an NPC's room, a room's items

/** `keys` of `kind` ordered for a pick, and each key's name: those joined to room `here` (its key) first. */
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
  const name = (k: string) => (refs.has(k) ? nameOf(refs.get(k)!, story, rooms) : k);
  const rank = (k: string) => (near.has(refs.get(k)) ? 0 : 1);
  return {
    keys: [...keys].sort((a, b) => rank(a) - rank(b) || name(a).localeCompare(name(b))),
    name,
  };
}

const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);
/** A ref's name in a builder label (loka-hcnlh.131): its written name or room title, else its key;
 * never `~` (ruling 9). An empty name or title is unwritten too. */
export function nameOf(ref: string, story: Told | undefined, rooms: Room[]) {
  const title = rooms.find((r) => r.ref === ref)?.title;
  return story?.names?.[ref] || (title && !unwritten(title) ? title : '') || keyOf(ref);
}
/** `<name> (<kind>)` for a ref (`<cartridge>@<version>:<kind>/<key>`): a sheet head, a referrer. */
export const nameKind = (ref: string, story: Told | undefined, rooms: Room[]) =>
  `${nameOf(ref, story, rooms)} (${ref.slice(ref.indexOf(':') + 1, ref.lastIndexOf('/'))})`;
/** A source file's ref under the last /story (`files`: ref → file), if it defines one. */
export const refOf = (file: string, files: Record<string, string>) =>
  Object.keys(files).find((r) => files[r] === file);
/** A file with no ref in a label: its key, the path's last segment with no extension. */
export const stem = (file: string) => keyOf(file).replace(/\.\w+$/, '');
/** A file in a label: its ref's name, else its stem; never a path. */
export const fileName = (
  file: string,
  files: Record<string, string>,
  story: Told | undefined,
  rooms: Room[],
) => {
  const ref = refOf(file, files);
  return ref ? nameOf(ref, story, rooms) : stem(file);
};
