// The sentence in Build (docs/system/book-ui.md, The sentence): a condition, an event and a list of steps
// drawn as kernel/ts/play/say.ts words them, each word that can change a press away from its picker, which
// opens under its line. The picker offers what the compiler takes there (rules.ts `offered`, `waits`).
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { branchOf, plain } from '../../../../kernel/ts/play/card.ts';
import { moved, resolve, type Shape } from '../../../../kernel/ts/play/generic.ts';
import {
  asked,
  askedList,
  OPEN,
  say,
  tagOf,
  type GROUPS,
  type Piece,
} from '../../../../kernel/ts/play/say.ts';
import { buildType, size, space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { aiming } from './fieldstyle.ts';
import { field } from './form.tsx';
import { aim, drop, id, opened, ops, set, type At, type Obj, type Step } from './formwrite.ts';
import { caption, HEADED, RULE } from './order.ts';
import { ownCaption } from './captions.ts';
import { newStep } from './newstep.ts';
import { isLength, unmarked } from './lengths.ts';
import { row } from './roomedit.tsx';
import { full, standsIn, waits } from './held.ts';
import { act, greyed, unless } from './sheet.tsx';
import { condition } from './condition.tsx'; // a cycle: read at render time only
import * as quiet from './quiet.tsx';
import { absent, names, openOnly, verbs, wordField } from './sentencepick.tsx';

export const WORDS = {
  when: HEADED.on!,
  if: HEADED.when!,
  then: HEADED.steps!,
  always: 'Always',
  pattern: 'As in its pattern', // it `extends` another, and writes none of its own
  condition: 'Add condition',
  and: 'and…',
  or: 'or…',
  step: 'Add step',
  not: 'Not',
  all: 'All of these',
  any: 'One of these',
  line: 'Add line',
  remove: 'Remove',
  up: 'Move up',
  copy: 'Copy',
  more: (n: number) => `+${n} more`,
  heads: {
    all: ['all of these:', 'not all of these:'],
    any: ['one of these:', 'none of these:'],
  },
};
export type Kind = keyof typeof GROUPS;
const MARK: Record<Kind, string> = { if: 'has_item', when: 'clock_hour', then: 'narrate' };

/** A union's branches, a `$ref` to another union's among them (a rule's steps: `Step`, then `wait`). */
const flat = (at: At, branches: Obj[]): Obj[] =>
  branches.flatMap((b) => {
    const r = resolve(b, at.defs, [])?.[0] ?? {};
    return r.properties ? [r] : flat(at, (r.anyOf ?? r.oneOf ?? []) as Obj[]);
  });
/** Whether `branches` are an extending definition's, whose absent fields are its pattern's (extends.ex). */
export const extending = (branches: Obj[]) =>
  !((branches[0]?.required ?? []) as string[]).some((f) => f === 'op' || f === 'event');
/** Which sentence `branches` are: a condition, an event, steps; undefined for any other union. */
export function kindOf(at: At, branches: Obj[]): Kind | undefined {
  const has = (tag: string) =>
    flat(at, branches).some((b) => {
      const p = b.properties as Record<string, { const?: unknown }> | undefined;
      return (p?.op ?? p?.event)?.const === tag;
    });
  return (Object.keys(MARK) as Kind[]).find((k) => has(MARK[k]));
}

/** A field's caption, and which sentence it holds, if one. */
export function headed(at: At, path: Step[], s: Shape, value: unknown) {
  const told =
    s.as === 'union'
      ? kindOf(at, s.branches)
      : s.as === 'array'
        ? kindOf(at, [s.items])
        : undefined;
  const own = told
    ? HEADED
    : at.kind === 'reactions' && path.length === (at.entry ?? 0) + 1
      ? RULE
      : {};
  const mine = ownCaption(at.kind, path.slice(at.entry ?? 0), value);
  const said = mine ?? own[String(path.at(-1))] ?? caption(path, value, at.keyed);
  return {
    told,
    name: unmarked(said),
    lasts: !!at.lasts || isLength(said),
    plain: !!mine,
  }; // `plain`: its caption says it all
}

/** What a line needs to be drawn and changed. */
export type Leaf = {
  at: At;
  path: Step[]; // the leaf itself, inside its `not`
  v: Obj;
  branches: Obj[];
  kind: Kind;
  not: boolean;
  late: boolean; // it runs later: after a `wait`, or in a rule with `after`
  acts: ReactNode[]; // the line's own: Not, Remove, Move up, Copy
  put: (next: Obj) => unknown; // another branch in its place
  added?: Step[]; // where a new line will stand, when not at `path`
};
/** The key a line's open picker is kept under: a field's, or its verb's (none named). */
export const wordKey = (at: At, path: Step[], f = '') => `say ${id(at, path)} ${f}`;

export const PROSE = { ...type.body, color: ink('dim') }; // Build's voice, as quiet.tsx `sentence`
/** A word that opens its picker, a faint rule under it: an inline link, so no touch box (as lines.tsx `nameLink`). */
export function word(text: string, key: string) {
  const open = opened.has(key);
  const it = quiet.value(text.trim(), key, () => openOnly(open ? undefined : key), open);
  const [, before, after] = /^(\s*).*?(\s*)$/.exec(text)!; // the rule stands under the words only
  return [before, it, after];
}

/** A line at `depth`: `joint`, its words, then what is open under it. */
export const line = (
  at: At,
  path: Step[],
  depth: number,
  said: ReactNode,
  under: ReactNode,
  top = {},
) => {
  const key = id(at, path);
  const mine = aim.key.startsWith(`${key.slice(0, -1)},`) ? aim.key : key; // a refusal at one of its fields is the line's
  return (
    <View key={key} {...aiming(mine, { paddingLeft: depth * space.lg, ...top })}>
      <Text style={PROSE}>{said}</Text>
      {under}
    </View>
  );
};
export const acts = (key: string, of: ReactNode[]) => (
  <View key={`acts ${key}`} style={{ ...row, paddingHorizontal: 0 }}>
    {of}
  </View>
);

/** A leaf's words and, under them, the picker open. */
export function leaf(l: Leaf, pieces: Piece[]) {
  const key = (f?: string) => wordKey(l.at, l.path, f);
  const said = pieces.map((p, i) =>
    p.field || p.verb ? word(p.text, key(p.field)) : <Text key={i}>{p.text}</Text>,
  );
  const props = (l.branches[branchOf(l.branches, l.v)]?.properties ?? {}) as Record<string, Obj>;
  const written = (OPEN[tagOf(l.v)] ?? []).map((f) => (
    <View key={`open ${f}`}>{field(l.at, [...l.path, f], props[f], l.v[f])}</View>
  ));
  if (asked(l.v) || askedList(l.v))
    return [said, opened.has(key()) && acts(key(), l.acts)] as const; // no other verb: it is another's to give
  const open = Object.keys(props).find((f) => opened.has(key(f)));
  if (!open && !opened.has(key())) return [said, written] as const;
  return [
    said,
    [
      ...written,
      open ? wordField(l, open) : verbs(l),
      acts(key(), [...absent(l, pieces), ...l.acts]),
    ],
  ] as const;
}

export const button = (key: string, label: string, run: () => unknown, on?: boolean) =>
  act(label, () => void run(), undefined, key, on);

/** The event a rule waits for. */
function event(at: At, path: Step[], branches: Obj[], value: unknown) {
  const given = !standsIn(at, path, { anyOf: branches }, value); // else a new rule's, not the author's word
  const v = ((given && value) || {}) as Obj;
  const put = (next: Obj) => set(at, path, next);
  const it: Leaf = { at, path, v, branches, kind: 'when', not: false, late: false, acts: [], put };
  const none = extending(branches) ? WORDS.pattern : '…';
  const pieces: Piece[] = v.event ? say(v, names) : [{ text: none, verb: true }];
  const [said, under] = leaf(it, pieces);
  return line(at, path, 0, said, under);
}

const LATER = {
  marginTop: space.sm, // mutate-skip: layout
  paddingTop: space.sm, // mutate-skip: layout
  borderTopWidth: size.rule, // mutate-skip: layout
  borderStyle: 'dashed', // mutate-skip: layout
  borderColor: ink('dim'), // mutate-skip: layout
} as const;
/** A union that is a sentence, drawn as one; undefined for any other. */
export function sentence(at: At, path: Step[], branches: Obj[], value: unknown) {
  const kind = kindOf(at, branches);
  // a part of the pattern's own (`extends`), with no verb to say: its fields, as the form draws them
  const given = asked(value);
  if (plain(value) && Object.keys(value).length && !value.op && !value.event && !given)
    return undefined;
  if (kind === 'if') return condition(at, path, flat(at, branches), value);
  if (kind === 'when' && given) return line(at, path, 0, given, null);
  if (kind === 'when') return event(at, path, flat(at, branches), value);
  return undefined;
}
/** A list of steps, a sentence each, in the order they run; undefined for any other list. */
// size: allow 55, a step's place, its buttons and its line read one list
export function steps(at: At, path: Step[], items: Obj, value: unknown) {
  if (kindOf(at, [items]) !== 'then') return undefined;
  const given = asked(value);
  if (given) return [line(at, path, 0, given, null)];
  const branches = flat(at, [items]);
  const list = (Array.isArray(value) ? value : []) as Obj[];
  const waited = (i: number) => !!at.late || list.slice(0, i).some((s) => s.op === 'wait');
  const whole = (next: unknown[]) => set(at, path, next);
  const it = (i: number, v: Obj, acts: ReactNode[]): Leaf => {
    const here = [...path, i];
    const put = (next: Obj) => (value === undefined ? whole([next]) : set(at, here, next)); // no list yet: the list
    return {
      at,
      path: here,
      v,
      branches,
      kind: 'then',
      not: false,
      late: waited(i),
      acts,
      put,
    };
  };
  const last = [...path, list.length];
  const add = wordKey(at, last);
  const adds = (next: Obj) => {
    const box = OPEN[tagOf(next)]?.[0]; // the words it is to show, typed at once
    if (!box) return it(list.length, {}, []).put(next);
    return newStep(at, [...last, box], value === undefined ? ops(path, [next]) : ops(last, next));
  };
  const open = opened.has(add);
  const [why, none] = [waits(at.file, path), full(at.file, path)];
  const own = (i: number, v: Obj) => {
    const no = waits(at.file, path, i); // said once a row, by its last dim one
    return [
      i > 0 && unless(why, WORDS.up, () => whole(moved(list, i, i - 1)), `up ${i}`, true),
      unless(why, WORDS.copy, () => whole(moved(list, i)), `copy ${i}`, !!no),
      unless(no, WORDS.remove, () => drop(at, [...path, i], v), `remove ${id(at, [...path, i])}`),
    ];
  };
  return [
    ...list.map((v, i) => {
      const l = it(i, v, own(i, v));
      const [said, under] = leaf(l, say(v, names));
      return line(at, l.path, 0, said, under, v.op === 'wait' ? LATER : {});
    }),
    none
      ? greyed(WORDS.step, none, `item ${id(at, path)}`)
      : act(WORDS.step, () => openOnly(open ? undefined : add), open, `item ${id(at, path)}`),
    open && !none && verbs({ ...it(list.length, {}, []), put: adds }),
  ];
}
