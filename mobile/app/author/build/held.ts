// What Build holds back (docs/system/book-ui.md "Author mode"): a thing an Add starts is drawn on its page at once,
// and written, with the modules it needs, when it lacks nothing its schema asks (lacks.ts). Until then the
// file on the disk, and so the world, is as it was.
import { change } from '../../../../kernel/ts/play/edit_model.ts';
import type { Defs } from '../../../../kernel/ts/play/generic.ts';
import {
  fieldName,
  holding,
  type At,
  type Held,
  type Obj,
  type Ops,
  type Step,
} from './formwrite.ts';
import { lacks, type Lack } from './lacks.ts';

const under = (path: Step[], at: Step[]) => at.every((s, i) => s === path[i]);
const name = (l: Lack) => JSON.stringify([l.path, l.need]);
/** `doc` with `ops` in it; undefined when they no longer apply (the file changed under them). */
function applied(doc: unknown, ops: Ops) {
  const after = structuredClone(doc);
  try {
    change(after, ops);
    return after;
  } catch {
    return undefined;
  }
}
const of = (file: string) => holding.filter((h) => h.file === file);
const letGo = (all: typeof holding) => void holding.splice(0, holding.length, ...holding.filter((h) => !all.includes(h))); // prettier-ignore

/** Moves the paths of what was begun as the row `at` of a list, by `ops`, to where that list ends in `doc`: rows before
 * it came or went since. */
function toEnd(at: Step[], ops: Ops, doc: unknown) {
  const list = at.slice(0, -1).reduce<any>((d, s) => d?.[s], doc);
  const row = Array.isArray(list) && typeof at.at(-1) === 'number' && ops[0]!.path.join() === at.join(); // prettier-ignore
  return (path: Step[]) =>
    row && under(path, at) ? path.with(at.length - 1, (list as unknown[]).length) : path;
}
const moved = (ops: Ops, to: (path: Step[]) => Step[]) =>
  ops.map((x) => ({ ...x, path: to(x.path as Step[]) })) as Ops;

/** `file`'s document as Build draws it: the disk's, with what is held for it. */
const drawn = (file: string, doc: unknown) =>
  of(file).reduce((d, h) => {
    const to = toEnd(h.at, h.ops, d);
    h.lacks = h.lacks.map((l) => ({ ...l, path: to(l.path) }));
    [h.ops, h.at] = [moved(h.ops, to), to(h.at)];
    return applied(d, h.ops) ?? (letGo([h]), d);
  }, doc);

/** `g`, a file as read, with what is held for it in its `doc`; `disk` is the document it has. */
export const overlaid = <G extends { doc: unknown }>(file: string, g: G): G & { disk?: unknown } =>
  of(file).length ? { ...g, doc: drawn(file, g.doc), disk: g.doc } : g;

/** Whether what is held for `file` still lacks something at `path` or in it. */
export const short = (file: string, path: Step[]) =>
  of(file).some((h) => h.lacks.some((l) => under(l.path, path)));
/** Said over the thing held at `path`: what it needs before it is written. */
export const begun = (at: At, path: Step[]) => {
  const h = of(at.file).find((x) => x.at.length === path.length && under(x.at, path));
  const names = [...new Set(h?.lacks.map((l) => fieldName(at, l.path)))];
  return h && `Not in the game yet. It still needs: ${names.join(', ')}.`;
};

/** `op`, with the part it goes into when `doc` has none there yet: a part drawn while it lacks everything. */
function rooted(doc: unknown, op: Ops[number]): Ops[number] {
  let at = doc as any;
  const { path, value } = op as { path: Step[]; value?: unknown };
  const gone = path.findIndex((s) => (at = at?.[s]) === undefined);
  if ('delete' in op || gone < 0 || gone === path.length - 1) return op;
  const inside = path.slice(gone + 1).reduceRight<unknown>((v, s) => (typeof s === 'number' ? [v] : { [s]: v }), value); // prettier-ignore
  return { path: path.slice(0, gone + 1), value: inside };
}

/** A riddle's letters hold each its answer takes, in the order of the alphabet: that spells nothing (dialogues.ex `letters`). */
function lettered(doc: unknown, o: Ops): Ops {
  const its = o.find((x) => x.path.includes('riddle') && !('delete' in x))?.path as Step[];
  const at = its?.slice(0, its.indexOf('riddle') + 1);
  const riddle = at?.reduce<any>((d, s) => d?.[s], applied(doc, o));
  if (typeof riddle?.answer !== 'string') return o;
  const spare: string[] = [...(riddle.bank ?? [])];
  const missing = [...riddle.answer.toUpperCase()].filter((c) => {
    const i = spare.indexOf(c);
    return i < 0 || !spare.splice(i, 1);
  });
  const value = [...(riddle.bank ?? []), ...missing].sort();
  return missing.length ? [...o, { path: [...at, 'bank'], value }] : o;
}

/** What is held in `some`, then `o`, as one write to `doc`: each row begun put where its list ends by then. */
function joined(doc: unknown, some: typeof holding, o: Ops): Ops {
  let [now, next, its]: [unknown, Ops, Ops] = [doc, o, []];
  for (const h of some) {
    const to = toEnd(h.at, h.ops, now);
    its = [...its, ...moved(h.ops, to)];
    next = moved(next, to);
    now = applied(doc, its);
  }
  const at = next[0]!.path as Step[];
  const end = toEnd(at, next, now);
  const past = Number(end(at).at(-1)) < Number(at.at(-1)); // a row after one held that is not in `some`
  return lettered(doc, [...its, ...(past ? moved(next, end) : next)]);
}
/** `path`, a row or a field of `file`, goes. */
function closeUp(file: string, path: Step[]) {
  // ponytail: what is held inside a row after the one that goes is let go, as the rows close up; move it up when missed
  const [list, n] = [path.slice(0, -1), path.at(-1)!];
  if (typeof n !== 'number') return;
  const inside = of(file).filter((h) => h.at.length > path.length && under(h.at, list));
  letGo(inside.filter((h) => Number(h.at[list.length]) > n));
}

/** What to send of `o`, written to a file whose document on the disk is `doc`: it and what is held with it, once
 * they are whole. Undefined when nothing is to be sent: `o` is held, or took back what was. */
export function whole(
  file: string,
  doc: unknown,
  root: Obj,
  defs: Defs,
  asked: Ops,
): Ops | undefined {
  const o = [rooted(drawn(file, doc), asked[0]!), ...asked.slice(1)] as Ops;
  const all = of(file);
  const path = o[0]!.path as Step[];
  // what is asked for stands at `h.at`; its first op may lie above that, making the part it goes into
  const near = all.filter(
    (h) => under(path, h.at) || under(h.at, path) || under(path, h.ops[0]!.path as Step[]),
  );
  if ('delete' in o[0]! && near.some((h) => under(h.at, path))) {
    letGo(near);
    return applied(doc, o) ? o : undefined; // it stood on the disk too: that goes as any other
  }
  if (!near.length && o.every((x) => 'delete' in x)) return (closeUp(file, path), o);
  const were = new Set(lacks(root, doc, defs).map(name));
  const short = (ops: Ops) => {
    const after = applied(doc, ops);
    return after === undefined ? [] : lacks(root, after, defs).filter((l) => !were.has(name(l))); // the server says
  };
  for (const some of [all, near]) {
    const ops = joined(doc, some, o);
    if (short(ops).length) continue;
    letGo(some);
    return ops;
  }
  const ops = joined(doc, near, o);
  const [mine, first] = [asked[0]!.path as Step[], ops[0]!.path as Step[]];
  const at = near[0] ? toEnd(near[0].at, near[0].ops, doc)(near[0].at) : first.length < mine.length ? mine : first; // prettier-ignore
  const place = near[0] ? holding.indexOf(near[0]) : holding.length; // where it was: rows held keep their order
  letGo(near);
  holding.splice(place, 0, { file, at, ops, lacks: short(ops) });
  return undefined;
}
