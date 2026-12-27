// What a field of Everything else holds, in one line: the value of its row (docs/design/build-quiet.html, `.rows`). A thing
// is said by its name, a text by its words, a list by what is in it, or by how many where no short words say one; a choice by
// the kind picked, and what holds fields by which it has. No row is a bare name.
import { branchOf, pickKind, plain } from '../../../../kernel/ts/play/card.ts';
import { shapeOf } from '../../../../kernel/ts/play/generic.ts';
import { asked } from '../../../../kernel/ts/play/say.ts';
import { choice } from './abilitycaptions.ts';
import { list } from './abilitysaid.ts';
import { nameOf, ownCaption } from './captions.ts';
import { WORDS } from './form.tsx'; // a cycle: read at render time only
import { holding, type At, type Obj, type Step } from './formwrite.ts';
import { inWords, told } from './itempage.tsx'; // a cycle: read at render time only
import { timed } from './lasting.tsx'; // a cycle, the same
import { leftFields } from './linedraft.ts';
import { branchNames } from './rules.tsx'; // a cycle, the same
import { headed } from './sentence.tsx'; // a cycle, the same

const LONG = 60; // a row's value, before it is cut
export const NONE = 'none';
/** `all` in a row, or that there is none. */
export const listed = (all: string[]) => (all.length ? list(all) : NONE);
/** `s` within a line: its capital goes, a short name (HP) keeps its own. */
export const low = (s: string) => (/^[A-Z][a-z ]/.test(s) ? s[0]!.toLowerCase() + s.slice(1) : s);
const cut = (s: string) => (s.length > LONG ? `${s.slice(0, LONG).trimEnd()}…` : s);

/** What a shut row says of what is in it and not in the file: something started, words refused. `its` says whose it is. */
export const leftSaid = (its: (file: string, path: Step[]) => boolean) => {
  const l = leftFields().find((l) => its(l.file, l.path));
  const held = holding.some((h) => !h.lost && its(h.file, h.at));
  return (held ? ' Not in the game yet.' : '') + (l ? ` Not saved: “${cut(l.typed)}”` : '');
};
export function valueSaid(at: At, path: Step[], node: Obj | undefined, value: unknown) {
  return cut(
    (whole(at, path, node, value) || kindSaid(at, path, node, value)).replace(/\s+/g, ' '),
  );
}
/** What `whole` has no words for: how many, which kind of it was picked, or which parts it has. */
function kindSaid(at: At, path: Step[], node: Obj | undefined, value: unknown): string {
  if (Array.isArray(value)) return value.length ? String(value.length) : NONE;
  if (!plain(value)) return NONE;
  const [s, seen] = shapeOf(node, value, at.defs, at.seen);
  if (s.as === 'union') {
    const picked = low(branchNames(at, path, s.branches)[branchOf(s.branches, value)] ?? '…');
    const at_ = typeof value.in === 'string' && value[value.in]; // where an item is: which room, person or item
    return at_ ? `${picked}, ${nameOf(String(value.in), at_)}` : picked;
  }
  const props: Obj = s.as === 'object' ? s.props : {};
  const extra: Obj | undefined = s.as === 'object' ? s.each : undefined;
  const parts = Object.keys(value).map((k) => {
    const [inner] = shapeOf(
      (props[k] as Obj | undefined) ?? extra,
      value[k],
      at.defs,
      seen ?? at.seen,
    );
    return low(headed(at, [...path, k], inner, value[k]).name);
  });
  return parts.length || extra ? listed(parts) : WORDS.on.toLowerCase();
}
function whole(at: At, path: Step[], node: Obj | undefined, value: unknown): string | undefined {
  if (value === undefined || value === '') return undefined;
  const given = asked(value); // a behaviour's own, filled where it is given
  if (given) return given;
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
