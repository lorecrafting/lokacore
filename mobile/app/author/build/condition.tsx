// A condition as sentences (docs/design/build-open-page.md#the-sentence): its lines joined, its groups set in under
// their heads, and what joins, turns round, regroups or takes away a line. Each gesture writes the whole condition
// kernel/ts/play/say.ts makes of the one read.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import {
  joined,
  joinedAt,
  lines,
  replaced,
  turned,
  without,
  type Line,
} from '../../../../kernel/ts/play/say.ts';
import { id, opened, set, toggle, type At, type Obj, type Step } from './formwrite.ts';
import { acts, button, extending, leaf, line, PROSE, word, wordKey, WORDS } from './sentence.tsx'; // a cycle: read at render time only
import { act } from './sheet.tsx';
import { names, openOnly, verbs } from './sentencepick.tsx';
import { askNow } from './whynot.tsx';

type Whole = { at: At; path: Step[]; branches: Obj[]; root: Obj; put: (next: Obj) => unknown };

/** What adds a line at the group `to` (the root, none given), and its picker while open. */
function adder(c: Whole, op: 'all' | 'any', label: string, to: Step[] = []) {
  const path = [...c.path, ...to, `+${op}`];
  const key = wordKey(c.at, path);
  const open = opened.has(key);
  const put = (fresh: Obj) => c.put(joined(c.root, op, fresh, to));
  const added = [...c.path, ...joinedAt(c.root, op, to)];
  const l = { at: c.at, path, v: {}, branches: c.branches, kind: 'if' as const, put, added };
  return [
    act(label, () => openOnly(open ? undefined : key), open, key),
    open && verbs({ ...l, not: false, late: !!c.at.waits, acts: [] }),
  ] as const;
}
/** What any line can do: turn round, go. */
const own = (c: Whole, l: Line) => [
  button('not', WORDS.not, () => c.put(turned(c.root, l.path)), l.not),
  button('remove', WORDS.remove, () => c.put(without(c.root, l.path))),
];
const nodeAt = (c: Whole, l: Line) => l.at.reduce((v: any, s) => v[s], c.root) as Obj;

/** A group's head; open, its All or One, a new line, and what any line can do. */
function head(c: Whole, l: Line, joint: string) {
  const here = [...c.path, ...l.at];
  const key = wordKey(c.at, here);
  const swap = (op: 'all' | 'any') => () => c.put(replaced(c.root, l.at, { ...nodeAt(c, l), op }));
  const [more, picker] = adder(c, l.group!, WORDS.line, l.at);
  const under = (opened.has(key) || picker) && [
    acts(key, [
      button('all', WORDS.all, swap('all'), l.group === 'all'),
      button('any', WORDS.any, swap('any'), l.group === 'any'),
      more,
      ...own(c, l),
    ]),
    picker,
  ];
  return line(
    c.at,
    here,
    l.depth,
    [joint, word(WORDS.heads[l.group!][l.not ? 1 : 0]!, key)],
    under,
  );
}
function drawn(c: Whole, l: Line) {
  const joint = l.joint ? `${l.joint} ` : '';
  if (!l.pieces) return head(c, l, joint);
  const path = [...c.path, ...l.at];
  const put = (next: Obj) => c.put(replaced(c.root, l.at, next));
  const it = { at: c.at, path, v: nodeAt(c, l), branches: c.branches, kind: 'if' as const };
  const more = { not: l.not, late: !!c.at.waits, acts: own(c, l), put };
  const [said, under] = leaf({ ...it, ...more }, l.pieces);
  return line(c.at, path, l.depth, [joint, said], under);
}

/** A condition: its lines joined, then `and…` and `or…`; `Always` with none. */
export function condition(at: At, path: Step[], branches: Obj[], value: unknown) {
  const all = lines(value, names);
  const put = (next: Obj) => set(at, path, next);
  const none = value === undefined && extending(branches) ? WORDS.pattern : WORDS.always;
  const c: Whole = { at, path, branches, root: value as Obj, put };
  const [and, pickAnd] = adder(c, 'all', all.length ? WORDS.and : WORDS.condition);
  const [or, pickOr] = adder(c, 'any', WORDS.or);
  return (
    <View key={`say ${id(at, path)}`}>
      {all.length ? folded(c, all) : <Text style={PROSE}>{none}</Text>}
      {acts('add', [and, all.length ? or : null])}
      {pickAnd}
      {pickOr}
      {askNow(at, path)}
    </View>
  );
}

/** The lines, a group two deep or more shut to its first line and a count until opened. */
function folded(c: Whole, all: Line[]): ReactNode[] {
  const inside = (l: Line, g: Line) =>
    l !== g && g.at.every((s, i) => l.path[i] === s) && l.path.length > g.at.length;
  const key = (g: Line) => `more ${id(c.at, [...c.path, ...g.at])}`;
  const shut = all.filter((l) => l.group && l.depth >= 2 && !opened.has(key(l)));
  return all.flatMap((l) => {
    const outer = shut.find((g) => inside(l, g));
    if (!outer) return [drawn(c, l)];
    const its = all.filter((x) => inside(x, outer));
    if (l !== its[0]) return [];
    const rest = its.length - 1;
    return [
      drawn(c, l),
      rest ? act(WORDS.more(rest), () => toggle(key(outer)), false, key(outer)) : null,
    ];
  });
}
