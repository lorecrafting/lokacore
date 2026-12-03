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
  const titles = new Map(rooms.map((r) => [r.ref, unwritten(r.title) ? undefined : r.title]));
  const name = (k: string) => {
    const ref = refs.get(k) ?? '';
    return story?.names?.[ref] || titles.get(ref) || k; // an empty name or title too
  };
  const rank = (k: string) => (near.has(refs.get(k)) ? 0 : 1);
  return {
    keys: [...keys].sort((a, b) => rank(a) - rank(b) || name(a).localeCompare(name(b))),
    name,
  };
}
