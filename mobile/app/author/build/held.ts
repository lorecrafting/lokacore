// What Build holds back (docs/system/book-ui.md "Author mode"): a thing an Add starts is drawn on its page at once,
// and written, with the modules it needs, when it lacks nothing its schema asks (lacks.ts). Until then the
// file on the disk, and so the world, is as it was.
import { change } from '../../../../kernel/ts/play/edit_model.ts';
import { least, type Defs } from '../../../../kernel/ts/play/generic.ts';
import {
  cursor,
  drafts,
  fieldName,
  follow,
  holding,
  opened,
  rekey,
  top,
  type At,
  type Held,
  type Obj,
  type Ops,
  type Step,
} from './formwrite.ts';
import { lacks, same, type Lack } from './lacks.ts';
import { singular } from './order.ts';

const name = (l: Lack) => JSON.stringify([l.path, l.need]);
/** `doc` with `ops` in it; undefined when they do not apply. */
function applied(doc: unknown, ops: Ops) {
  const after = structuredClone(doc);
  try {
    change(after, ops);
    return after;
  } catch {
    return undefined;
  }
}
const under = (path: Step[], at: Step[]) => at.every((s, i) => s === path[i]);
const get = (doc: unknown, path: Step[]) => path.reduce<any>((d, s) => d?.[s], doc);
const of = (file: string) => holding.filter((h) => h.file === file && !h.lost);
const letGo = (all: Held[]) => void holding.splice(0, holding.length, ...holding.filter((h) => !all.includes(h))); // prettier-ignore
/** Whether `h` is a new row at the end of a list; else it is a change at a place the file has. */
const isNew = (h: Held) => {
  const list = get(h.was, top(h).slice(0, -1));
  return Array.isArray(list) && Number(top(h).at(-1)) >= list.length;
};

/** Where row `i` of `was` stands in `now`: undefined when no one row there is it. */
function placed(was: unknown[], now: unknown[], i: number) {
  const but = (list: unknown[]) => list.filter((_, n) => n !== i);
  if (was.length === now.length && (same(was[i], now[i]) || same(but(was), but(now)))) return i;
  if (same(was.slice(0, i + 1), now.slice(0, i + 1))) return i;
  const its = now.flatMap((r, n) => (same(r, was[i]) ? [n] : []));
  return its.length === 1 ? its[0] : undefined;
}
/** What is typed in `row` of `file` and not taken, as writes: it goes with what is held there. */
const typed = (file: string, row: Step[]) =>
  [...drafts].flatMap(([k, value]) => {
    const path: unknown = k.startsWith(`${file}:[`)
      ? JSON.parse(k.slice(file.length + 1))
      : undefined;
    return Array.isArray(path) && under(path, row) && drafts.delete(k) ? [{ path, value }] : [];
  });
/** A thing's file by its folder and name, which it keeps in any area: no two things of a world have the same. */
const tail = (file: string) => file.split('/').slice(-2).join('/');
/** What is typed, open and held in a thing whose file went to another area is in `file`, where it stands now. */
function brought(file: string) {
  const is = (f: string) => f !== file && tail(f) === tail(file);
  for (const k of new Set([...drafts.keys(), ...opened, cursor() ?? ''])) {
    const f = /[^\s:]+\.json/.exec(k)?.[0]; // a field, a pencil's tray, an open list: each names its file somewhere
    if (!f || !is(f)) continue;
    const to = k.replace(f, file);
    rekey(k, to);
    if (opened.delete(k)) opened.add(to);
  }
  for (const h of holding) if (is(h.file)) h.file = file;
}
/** `file` was read, and holds `doc`: what is held for it goes with its row, or to where its list ends now. That has no
 * place any more when its row is not to be told from another: it is kept, and said (`lost`), and written nowhere. */
export function settle(file: string, doc: unknown) {
  brought(file);
  const moved: [Step[], Step[]][] = [];
  for (const h of of(file)) {
    const from = top(h);
    let [was, now, to] = [h.was ?? doc, doc, [] as (Step | undefined)[]] as [any, any, Step[]];
    for (const s of from) {
      const n = !Array.isArray(was) ? s : !Array.isArray(now) ? undefined : Number(s) < was.length ? placed(was, now, Number(s)) : now.length; // prettier-ignore
      to = [...to, n!];
      [was, now] = [was?.[s], now?.[n!]];
    }
    const by = (path: Step[]) => path.map((s, k) => (k < from.length && under(path, from.slice(0, k + 1)) ? to[k]! : s)); // prettier-ignore
    const go = (o: Ops) => o.map((x) => ({ ...x, path: by(x.path as Step[]) })) as Ops;
    const [ops, drawn] = [go(h.ops), h.drawn && go(h.drawn)];
    // what it stands over or makes is as it was: a list that is there again has rows of its own (B6)
    const other = ops.some((x, i) => !same(get(h.was ?? doc, h.ops[i]!.path as Step[]), get(doc, x.path as Step[]))); // prettier-ignore
    const lost =
      to.includes(undefined as never) ||
      other ||
      !applied(doc, ops) ||
      (h.gone && !same(h.was, doc));
    const lacks = h.lacks.map((l) => ({ ...l, path: by(l.path) }));
    holding[holding.indexOf(h)] = lost ? { ...h, lost: true, ops: [...h.ops, ...typed(file, from.slice(0, to.indexOf(undefined as never) + 1 || undefined))] } : { ...h, at: by(h.at), ops, drawn, lacks, was: doc, gone: undefined }; // prettier-ignore
    const row = from.findLastIndex((s, i) => s !== to[i]) + 1;
    if (!lost && row) moved.push([from.slice(0, row), to.slice(0, row)]);
  }
  if (moved.length) follow(file, moved);
}

/** `g`, a file as read, with what is held for it in its `doc`; `disk` is the document it has. */
export const overlaid = <G extends { doc: unknown }>(file: string, g: G): G & { disk?: unknown } =>
  of(file).length
    ? {
        ...g,
        doc: of(file).reduce((d, h) => applied(d, h.drawn ?? h.ops) ?? d, g.doc),
        disk: g.doc,
      }
    : g;

/** Whether what is held for `file` still lacks something at `path` or in it. */
export const short = (file: string, path: Step[]) =>
  of(file).some((h) => h.lacks.some((l) => under(l.path, path)));
/** Whether the `value` drawn at `path` of a held thing only stands in for one still to be given: the least `node` has. */
export const standsIn = (at: At, path: Step[], node: Obj, value: unknown) =>
  short(at.file, path) && same(value, least(node, at.defs));
/** What a field that is headed by what it does (order.ts `TALK`) needs. */
const NEEDS: Record<string, string> = { accept: 'Quest', story_point: 'Story point' };
/** Said over the thing held at `path`: what it needs before it is written. */
export const begun = (at: At, path: Step[]) => {
  const h = of(at.file).find((x) => x.at.length === path.length && under(x.at, path));
  const names = [
    ...new Set(h?.lacks.map((l) => NEEDS[String(l.path.at(-1))] ?? fieldName(at, l.path))),
  ];
  return h && `Not in the game yet. It still needs: ${names.join(', ')}.`;
};
const within = (file: string, list: Step[]) =>
  of(file).filter((h) => top(h).length > list.length && under(top(h), list));
/** Why the rows of the list at `list` keep their places: one of them holds what is not written. None for `row` when it is
 * the one. `one` is what a row is called (order.ts `singular`). */
export function waits(file: string, list: Step[], row?: number, one = singular(list)) {
  const its = within(file, list);
  if (!its.length || its.some((h) => top(h)[list.length] === row)) return undefined;
  const added = its.some((h) => top(h).length === list.length + 1 && isNew(h));
  return `Finish or remove the ${added ? 'new' : 'changed'} ${one} first.`;
}
/** The same, for one more row: one new row waits at a time. */
export const full = (file: string, list: Step[], one = singular(list)) =>
  within(file, list).some((h) => top(h).length === list.length + 1 && isNew(h))
    ? waits(file, list, undefined, one)
    : undefined;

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

/** Why a write at `path` waits: it takes out another row of a list that keeps its places, or adds one after a new one. */
function kept(file: string, doc: unknown, path: Step[], gone: boolean) {
  const n = path.at(-1);
  if (gone) return typeof n === 'number' ? waits(file, path.slice(0, -1), n) : undefined;
  const lists = of(file).map((h) => top(h).slice(0, -1));
  const after = lists.filter((l) => under(path, l) && Number(path[l.length]) > get(doc, l)?.length);
  return after.map((l) => full(file, l)).find(Boolean);
}

/** Whether nothing stands in `v`: a list or a part made to hold what has gone. */
const bare = (v: unknown): boolean =>
  v === undefined || (typeof v === 'object' && !!v && Object.values(v).every(bare));
/** What `doc` lacks once ops are in it, and did not before; of ops that do not apply, nothing: the server says. */
function wanting(doc: unknown, root: Obj, defs: Defs) {
  const were = new Set(lacks(root, doc, defs).map(name));
  return (ops: Ops) => {
    const after = applied(doc, ops);
    return after === undefined ? [] : lacks(root, after, defs).filter((l) => !were.has(name(l)));
  };
}
/** `o`, which takes something out of `list`; the last of a list that needs one goes with the list, where that may go. What
 * is left in one that needs more never goes with it. */
function without(doc: unknown, o: Ops, list: Step[], wants: (o: Ops) => Lack[]): Ops {
  const few = wants(o).find((l) => l.need === 'few');
  if (!few) return o;
  const none = [{ path: list, delete: true as const }];
  const left = Object.keys(get(applied(doc, o), list) ?? {}).length;
  if (left || !list.length || wants(none).length)
    throw new Error(
      `At least ${Number(few.limit) > 1 ? `${few.limit} are` : 'one is'} needed here.`,
    );
  return none;
}
/** What to send of `asked`, written to a file whose document on the disk is `doc`: it and what is held with it, once
 * they are whole, with what `pair` brings along. Undefined when nothing is to be sent: it is held, or took back what was. */
// size: allow 48, what is sent and what is held on are two ends of one choice
export function whole(
  file: string,
  doc: unknown,
  root: Obj,
  defs: Defs,
  asked: Ops,
  pair = (o: Ops) => o,
): Ops | undefined {
  const [all, mine] = [of(file), asked[0]!.path as Step[]];
  const o = [rooted(overlaid(file, { doc }).doc, asked[0]!), ...asked.slice(1)] as Ops;
  const path = o[0]!.path as Step[];
  const gone = 'delete' in o[0]!;
  const isIn = (h: Held) => h.ops.some((x) => under(path, x.path as Step[])); // one switch makes several parts
  const near = all.filter((h) => isIn(h) || under(h.at, path));
  const [list, no] = [path.slice(0, -1), kept(file, doc, path, gone)];
  if (no) throw new Error(no);
  /** `o` with what is held in `some`, on `doc`: a part `o` stands over gives way to it. */
  const joined = (some: Held[]): Ops => {
    const over = some.filter((h) => under(top(h), path));
    const rest = over.flatMap((h) => h.ops.filter((x) => !under(x.path as Step[], path)));
    return [...some.filter((h) => !over.includes(h)).flatMap((h) => h.ops), ...o, ...rest] as Ops;
  };
  const sent = (ops: Ops) => lettered(doc, pair(ops));
  const wants = wanting(doc, root, defs);
  if (gone && !near.some((h) => !under(top(h), path))) {
    const out = without(doc, o, list, wants);
    letGo(near);
    return applied(doc, o) ? sent(out) : undefined; // it stood on the disk too: that goes as any other
  }
  for (const some of [all, near]) {
    const ops = sent(joined(some));
    if (wants(ops).length) continue;
    letGo(some);
    return ops;
  }
  const ops = joined(near);
  const made = near[0] && top(near[0]);
  if (gone && made && get(doc, made) === undefined && bare(get(applied(doc, ops), made)))
    return letGo(near); // its last part went, and it stood nowhere else
  if (Array.isArray(o[0]!.value) && near.some((h) => top(h).length > path.length)) throw new Error(waits(file, path)); // prettier-ignore
  const at = near[0] && !under(near[0].at, mine) ? near[0].at : mine;
  const place = near[0] ? holding.indexOf(near[0]) : holding.length;
  letGo(near);
  const drawn = sent(ops);
  holding.splice(place, 0, { file, at, ops, drawn, lacks: wants(drawn), was: doc });
  return undefined;
}
