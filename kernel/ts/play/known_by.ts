// The words the player types for a new thing (loka-mgcff.21): a starter knows it by its file key
// (`item_1`), so its first name writes them. Pure; write.ts asks at a name's write, before its journal.
import { isDeepStrictEqual } from 'node:util';
import { placed } from './guard.ts';

const said = (name: any) => (typeof name?.prose === 'string' ? name.prose.trim() : '');
const written = (name: any) => !['', '~'].includes(said(name));
/** What a player may type for `name`: its last word and all of it, as the target rule reads them
 * (commands/target.ts `normalize`): lower case, joined by `_`, no `at` or article before. */
function typed(name: any) {
  const plain = said(name).normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase(); // prettier-ignore
  const words = plain.split(/[^a-z0-9]+/).filter(Boolean);
  while (['at', 'the', 'a', 'an'].includes(words[0])) words.shift();
  return [...new Set([words.at(-1) ?? '', words.join('_')])].filter((w) => w && w.length <= 64);
}
/** Its words are the starter's: only its key, and that key a counted one or its name new. */
const keyOnly = (key: string, words: unknown, was: any, now: any) =>
  isDeepStrictEqual(words, [key]) &&
  written(now) &&
  said(was) !== said(now) &&
  (!written(was) || /_\d+$/.test(key)); // an author's `lantern` known as `lantern` keeps its word

/** A room's detail is said by its first word, which no other detail of the room may hold (room_parts.ex). */
function details(was: any, now: any) {
  let any = false;
  for (const [key, d] of Object.entries<any>(now?.details ?? {})) {
    const title = d?.transport?.title;
    if (!keyOnly(key, d?.aliases, was?.details?.[key]?.transport?.title, title)) continue;
    const others = Object.entries<any>(now.details).filter(([k]) => k !== key);
    const held = others.flatMap(([, o]) => o?.aliases ?? []);
    const free = typed(title).reverse().filter((w) => !held.includes(w)); // prettier-ignore
    if (free.length) [d.aliases, any] = [free, true];
  }
  return any;
}
function one(key: string, was: any, now: any) {
  const words = keyOnly(key, now?.keywords, was?.name, now?.name) ? typed(now.name) : [];
  if (words.length) now.keywords = words;
  return details(was, now) || words.length > 0;
}

/** `after`, the bytes of source file `rel` that were `before`, with those words written; `json` lays it out. */
export function knownBy(
  rel: string,
  before: string | null,
  after: string,
  json: (doc: any) => string,
) {
  const at = placed(rel);
  // mutate-skip: no other file holds a definition, and only text.json has no bytes before
  if (!before || !(at || rel.startsWith('areas/'))) return after;
  try {
    const [was, now] = [JSON.parse(before), JSON.parse(after)];
    const wrote = at
      ? one(at.key, was, now)
      : Object.entries<any>(now) // an area bundle: `{section: {key: definition}}`
          .flatMap(([s, defs]) => Object.keys(defs).map((k) => one(k, was[s]?.[k], defs[k])))
          .includes(true);
    return wrote ? json(now) : after;
  } catch {
    return after; // half-saved: the compile's to report
  }
}
