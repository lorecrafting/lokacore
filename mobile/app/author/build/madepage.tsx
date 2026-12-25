// What a rule's page (rulepage.tsx) and a spell's, an action's, a skill's and a status's (abilitypage.tsx) share
// (loka-mgcff.8): a file read with its parent's, a part of it that reads as it plays until its pencil opens its own fields,
// and the page's end, what it may also have and all that no sentence says.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { pickKind, plain } from '../../../../kernel/ts/play/card.ts';
import { lines, say } from '../../../../kernel/ts/play/say.ts';
import { space } from '../../book/tokens.ts';
import { nameOf, ownCaption } from './captions.ts';
import { deep, formOf, type Form } from './first.tsx';
import { aiming } from './fieldstyle.ts';
import { field } from './form.tsx';
import { aim, id, opened, toggle, type Obj, type Step } from './formwrite.ts';
import { given } from './given.ts';
import { addsKey, inWords, restKey, told } from './itempage.tsx'; // a cycle: read at render time only
import type { Piece } from './itemsaid.ts';
import { known } from './known.ts';
import { leading, leadTo } from './leads.ts';
import { addOne } from './mechanic.tsx';
import { HEADED, RULE } from './order.ts';
import * as quiet from './quiet.tsx';
import { rate } from './questjournal.tsx';
import { reveals } from './reveal.ts';
import { names } from './sentencepick.tsx';
import { keyOf, sentence } from './saidline.tsx';
import { WORDS as SAID } from './sentence.tsx';
import { openTray } from './tray.ts';
import { wholeOf } from './whole.ts';

/** Definition `file` as its page reads it; `whole`: with what its parent gives it, which is said but is not its own. */
export type Made = { file: string; f: Form; whole: Obj; ref?: string; unread: boolean }; // `unread`: the game holds none yet, nor what its parent gives it
/** `file`, compiled in `section` as `ref`; undefined while it is read, null for one whose fields are not its own. */
export function madeOf(file: string, section: string, ref?: string): Made | null | undefined {
  const f = formOf(file);
  if (!f) return f;
  const canon = given?.canon?.() as Record<string, Record<string, object>> | undefined;
  const made = canon?.[section]?.[ref ?? ''];
  return {
    file,
    f,
    whole: wholeOf(f.doc, made),
    ref,
    unread: f.doc.extends !== undefined && !made,
  };
}
export const valueAt = (o: unknown, path: Step[]) =>
  path.reduce<unknown>((v, k) => Object(v)[k], o);
const has = (o: Obj, k: string) => Object.hasOwn(o, k);
/** Whether a Checks refusal points at `path` of its file, or under it. */
export const aimed = ({ f }: Made, path: Step[]) =>
  aim.due && aim.key.startsWith(id(f.at, path).slice(0, -1));

/** Field `k` as it reads, `read`; its pencil pressed, or while it `must` be written, its own fields, under it where it
 * `stays`. What its parent gives is read only. */
export function part(
  m: Made,
  k: string,
  label: string,
  read: ReactNode,
  must: boolean,
  stays = false,
) {
  const { f, file, whole } = m;
  const key = keyOf(file, [k]);
  const own = has(f.doc, k) || whole[k] === undefined;
  if (own && (must || aimed(m, [k]))) opened.add(key);
  const open = own && opened.has(key);
  const turn = own ? () => openTray(open ? undefined : key) : undefined;
  const box = id(f.at, [k]);
  const fields = () => (
    <View key={box} {...aiming(box, INSET)}>
      {field(f.at, [k], f.props[k], f.doc[k])}
    </View>
  );
  return quiet.line(label, open, turn, [(!open || stays) && read, open && quiet.picker(fields())]);
}
/** A run of a condition's or a step's words; the name of a thing with a page is a way there. */
function piece(v: Obj, p: ReturnType<typeof say>[number], i: number): string | quiet.Value {
  const at = p.field ? v[p.field] : undefined;
  const key = plain(at) ? at.key : at;
  const kind = p.field ? pickKind([p.field]) : '';
  const leads = names(kind, String(key)) ? leadTo(kind, key) : undefined;
  return leads ? { text: p.text, key: `${i} ${String(key)}`, open: false, press: leads, leads } : p.text; // prettier-ignore
}
const capital = (t: string) => t.slice(0, 1).toUpperCase() + t.slice(1);
/** `said` as one sentence of Build's. */
const plainly = (said: (string | quiet.Value)[], end = '.') => {
  const [first, ...rest] = said;
  return quiet.sentence([typeof first === 'string' ? capital(first) : (first ?? ''), ...rest, end], false); // prettier-ignore
};
/** Condition `v`, a line each, one within a group set in. */
export function holds(v: unknown, unread = false): ReactNode {
  if (unread) return quiet.sentence([`${SAID.pattern}.`], false);
  const all = lines(v, names);
  if (!all.length) return quiet.sentence([`${SAID.always}.`], false);
  return all.map((l, i) => {
    const node = valueAt(v, l.at) as Obj;
    const joint = l.joint ? `${l.joint} ` : '';
    const said = l.pieces?.map((p, j) => piece(node, p, j)) ?? [
      SAID.heads[l.group!][l.not ? 1 : 0]!,
    ];
    const first = joint ? [joint, ...said] : said;
    return (
      <View key={l.path.join('.') || 'all'} style={{ paddingLeft: l.depth * space.lg }}>
        {i ? quiet.sentence([...first, i === all.length - 1 ? '.' : ''], false) : plainly(first, all.length > 1 ? '' : '.')}
      </View>
    ); // prettier-ignore
  });
}
/** A length of real time, in one unit. */
export const about = (s: number) =>
  s < 120
    ? `${s} second${s === 1 ? '' : 's'}`
    : s < 7200
      ? `${Math.round(s / 60)} minutes`
      : `${Math.round(s / 3600)} hours`;
/** What follows a length of `s` game seconds, where the world's time follows the real clock at a rate of its own: which clock it is
 * on, and how long the player waits. */
export const clocked = (s: unknown) => {
  const by = rate();
  return by && by !== 1 && typeof s === 'number'
    ? ` of game time, about ${about(Math.max(1, Math.round(s / by)))} of real time`
    : '';
};
/** The words of step `s`, a wait's in real time too. */
const stepSaid = (s: Obj) => [
  ...say(s, names).map((p, i) => piece(s, p, i)),
  clocked(s.op === 'wait' ? s.seconds : s.op === 'population.suppress' && s.duration),
];
/** Steps `v` in the order they run: words the player reads as they read them, any other in a sentence. */
export const runs = (m: Made, v: unknown): ReactNode =>
  (Array.isArray(v) ? (v as Obj[]) : []).map((s, i) => (
    <View key={i} style={{ marginTop: i ? space.sm : 0 }} /* mutate-skip: layout */>
      {s.op === 'narrate' ? quiet.words(told(m.f.at, s.text) ?? '…') : plainly(stepSaid(s))}
    </View>
  ));
/** Steps `v` within a sentence. */
export const inShort = (v: unknown) =>
  (Array.isArray(v) ? (v as Obj[]) : [])
    .map((s) =>
      stepSaid(s)
        .map((p) => (typeof p === 'string' ? p : p.text))
        .join(''),
    )
    .join(', then ');
/** Whether steps `v` have words still to be written, or there are none. */
export const unsaid = (m: Made, v: unknown) =>
  !Array.isArray(v) ||
  !v.length ||
  (v as Obj[]).some((s) => s.op === 'narrate' && [undefined, '~'].includes(told(m.f.at, s.text)));

/** What a sentence calls a definition, a text or a condition, and the page it leads to. */
export const naming = (m: Made) =>
  leading((kind, v) =>
    kind === 'text'
      ? (told(m.f.at, v) ?? '…')
      : kind === 'condition'
        ? inWords(v)
        : nameOf(kind, v),
  );
export type Value = (text: string, ...path: Step[]) => Piece;
/** A value the file itself writes is a press; its parent's is read. */
export const valued =
  ({ f, whole }: Made): Value =>
  (text, ...path) =>
    valueAt(f.doc, path) === undefined && valueAt(whole, path) !== undefined
      ? text
      : { path, text };
/** The pattern `d` follows; nothing for one that follows none. */
export const followsSaid = (d: Obj, v: Value): Piece[][] =>
  d.extends ? [['It follows the pattern ', v(String(d.extends).replaceAll('_', ' '), 'extends'), '.']] : []; // prettier-ignore
type Go = Parameters<typeof sentence>[0];
/** Sentence `stop` of the page, each value over its own field. */
export function saying(
  m: Made,
  stop: string,
  label: string,
  said: Piece[][],
  more: Partial<Go> = {},
) {
  const { file, f } = m;
  const asked = pathsOf(said).find((p) => aimed(m, p));
  if (asked) opened.add(keyOf(file, [stop, '', ...asked]));
  const picker = (path: Step[]) =>
    deep(f, path, 'open') ?? (path[1] === undefined && known.first(file, path as string[]));
  return sentence({ file, ...more }, said, label, [stop], picker);
}

/** What Add and a page call field `k`: without its unit, which its box says. */
const called = (m: Made, k: string) =>
  ((m.f.at.kind === 'reactions' ? (HEADED[k] ?? RULE[k]) : ownCaption(m.f.at.kind, [k])) ?? k)
    .replace(/ \(.*\)$/, ''); // prettier-ignore
/** What of `m` the page's lines say: `places`, the stop each root field stands in once it is written ('' for a line of its own),
 * and the paths that a line opens. A field a line says whole is not drawn again among the rest, nor is a part of one. */
export type Lines = { places: Record<string, string>; said: Step[][] };
/** The paths of the values in `pieces`. */
export const pathsOf = (pieces: Piece[][]) =>
  pieces.flat().flatMap((p) => (typeof p !== 'string' && 'path' in p ? [p.path] : []));
/** The end of the page: what it may also have, and the rest. `drop`: its file and Delete; `first`: what comes before the Add. */
export function ending(m: Made, { places, said }: Lines, drop: ReactNode, first?: ReactNode) {
  const { f, file } = m;
  const [adds, rest] = [addsKey(file), restKey(file)];
  const here = (k: string) => has(f.doc, k) || reveals().includes(id(f.at, [k]));
  const whole = (k: string) =>
    said.some((p) => p[0] === k && p.length === 1) || (k in places && !has(f.doc, k));
  const kept = Object.fromEntries(Object.entries(f.props).filter(([k]) => here(k) && !whole(k)));
  const placed = said.some((p) => aimed(m, p)); // its line stands open at the refusal
  if (!placed && Object.keys(kept).some((k) => aimed(m, [k]))) opened.add(rest);
  const root = { as: 'object', props: f.props, required: f.need } as const;
  const start = (k: string) => () => {
    opened.delete(adds);
    if (k in places) openTray(keyOf(file, places[k] ? [places[k], '', k] : [k]));
    else opened.add(rest).add(id(f.at, [k]));
  };
  const shut = (k: string) => Number(!!f.at.mech?.blocked.some((b) => b.field === k)); // those with a module to turn on last
  const chips = Object.keys(f.props)
    .filter((k) => !here(k) && k !== 'abstract' && !said.some((p) => p.length === 1 && p[0] === k)) // one with a line of its own is written there
    .sort((a, b) => shut(a) - shut(b))
    .flatMap((k) => addOne(f.at, root, k, called(m, k), start(k)));
  const fold = (k: string, body: () => ReactNode) => ({
    ...{ open: opened.has(k), turn: () => toggle(k), body },
  });
  const add = chips.length ? fold(adds, () => <View style={CHIPS}>{chips}</View>) : undefined;
  const hide = [
    ...Object.keys({ ...f.props, ...places })
      .filter(whole)
      .map((k) => [k]),
    ...said,
  ];
  const at = { ...f.at, hide: [...(f.at.hide ?? []), ...hide.map((p) => id(f.at, p))] };
  const need = f.need.filter((k) => k in kept);
  const more = () => [
    field(at, [], { type: 'object', properties: kept, required: need }, f.doc),
    drop,
  ];
  return quiet.foot(add, fold(rest, more), first);
}
const INSET = { paddingHorizontal: space.md } as const; // mutate-skip: layout
const CHIPS = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  columnGap: space.md,
  paddingHorizontal: space.md,
} as const; // mutate-skip: layout
