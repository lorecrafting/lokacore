// What a field of Everything else holds, in one line: the value of its row (docs/design/build-quiet.html, `.rows`). A thing
// is said by its name, a text by its words, a list by what is in it; undefined for one no short line says.
import { pickKind, plain } from '../../../../kernel/ts/play/card.ts';
import { shapeOf } from '../../../../kernel/ts/play/generic.ts';
import { choice } from './abilitycaptions.ts';
import { list } from './abilitysaid.ts';
import { nameOf, ownCaption } from './captions.ts';
import type { At, Obj, Step } from './formwrite.ts';
import { inWords, told } from './itempage.tsx'; // a cycle: read at render time only
import { timed } from './lasting.tsx'; // a cycle, the same
import { headed } from './sentence.tsx'; // a cycle, the same

const LONG = 60; // a row's value, before it is cut
const cut = (s: string) => (s.length > LONG ? `${s.slice(0, LONG).trimEnd()}…` : s);

export function valueSaid(at: At, path: Step[], node: Obj | undefined, value: unknown) {
  const said = whole(at, path, node, value);
  return said && cut(said.replace(/\s+/g, ' '));
}
function whole(at: At, path: Step[], node: Obj | undefined, value: unknown): string | undefined {
  if (value === undefined || value === '') return undefined;
  const [s] = shapeOf(node, value, at.defs, at.seen);
  if (s.as === 'claimed' && s.claim === 'TextKey') return told(at, value);
  const { told: kind, lasts } = headed(at, path, s, value);
  if (kind === 'if') return inWords(value);
  if (s.as === 'array') return Array.isArray(value) ? each(at, path, s.items, value) : undefined;
  if (typeof value === 'number') return lasts ? timed(value) : String(value);
  const named = s.as === 'claimed' || (s.as === 'scalar' && s.type === 'string');
  if (named) return nameOf(pickKind(path), value);
  if (plain(value)) return undefined;
  return choice(at.kind, value, path.at(-1));
}
/** A list by what is in it, or none where a part of it has no words of its own. */
function each(at: At, path: Step[], items: Obj, value: unknown[]) {
  const own = path.slice(at.entry ?? 0);
  const all = value.map((v, i) => ownCaption(at.kind, [...own, i], v) ?? whole(at, [...path, i], items, v)); // prettier-ignore
  return all.length && all.every(Boolean) ? list(all as string[]) : undefined;
}
