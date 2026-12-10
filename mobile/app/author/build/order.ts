// A sheet's fields in the order an author uses them (audit F4.4, loka-hcnlh.133): its name, its
// description, its other words, where it is, then the rest as the file has them, then its mechanics.
// Only a definition's own fields move: an author-keyed map's keys (a `resource_starts` named `name`) stay.
import type { Step } from './formwrite.ts';

const WORDS = new Set(['room_line', 'keywords', 'words', 'dark_description']); // and each `*_variants`
const PLACE = new Set(['room', 'location', 'exits']);

const rank = (k: string, mechanic: boolean) =>
  k === 'name' || k === 'title'
    ? 0
    : k === 'description'
      ? 1
      : WORDS.has(k) || k.endsWith('_variants')
        ? 2
        : PLACE.has(k)
          ? 3
          : mechanic
            ? 5
            : 4;

/** `keys` by use; a stable sort, so each group keeps the file's order. `own`: the definition's fields. */
export const byUse = (keys: string[], own: object, mechanics: string[]) =>
  keys
    .map((k) => [Object.hasOwn(own, k) ? rank(k, mechanics.includes(k)) : 4, k] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, k]) => k);

/** A field's caption: a top-level `name` or `title` reads `Name` (builder-words.md); else its schema name. */
export const caption = (path: Step[]) =>
  path.length === 1 && (path[0] === 'name' || path[0] === 'title') ? 'Name' : String(path.at(-1));
