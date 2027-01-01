// The fact of a sentence's condition or step (sentencepick.tsx): the one it starts on, what picking another brings
// with it (factrow.ts), and the value it is tested or set to.
import type { ReactNode } from 'react';
import { TextInput } from 'react-native';
import { tagOf } from '../../../../kernel/ts/play/say.ts';
import { ink } from './build.ts';
import { ABOUT, fresh, keeps, refusedValue, settable, suited, takes } from './factrow.ts';
import { INPUT } from './form.tsx';
import { BUSY, drafts, focusing, id, keep, mine, sends, set, still, takenBack, typeIn, type At, type Obj, type Ops, type Step } from './formwrite.ts'; // prettier-ignore
import { known } from './known.ts';
import { newest } from './latest.ts';
import { asks, conflicts } from './theirs.tsx';
import { refusal } from './note.tsx';
import { openOnly } from './sentencepick.tsx'; // a cycle: read at render time only
import type { Leaf } from './sentence.tsx';

export const WORDS = { value: 'A number or a word' };
const factOf = (key: unknown) => known.story?.facts?.find((f) => f.key === key);

/** Newly picked line `v` with a fact its op takes: the one it had, else the first of `keys`; none, when none does. */
export function withFact(v: Obj, keys: string[], path: Step[]): Obj {
  const daily = path.includes('daily_schedule');
  const fits = (k: string) => !factOf(k) || takes(tagOf(v), factOf(k)!, daily);
  const had = v.fact === undefined ? [] : [v.fact as string];
  const fact = settable(tagOf(v), [...had, ...keys], known.story?.facts).find(fits);
  const { fact: _, ...rest } = v;
  return fact === undefined ? rest : suited({ ...rest, fact }, factOf(fact));
}
/** The write of line `l` naming another fact: the whole line, as that fact needs it; one New makes is as `fresh` says. */
export function named(l: Leaf, o: Ops): Ops {
  return o.map((x) => {
    if (x.path.length !== l.path.length + 1 || x.path.at(-1) !== 'fact' || x.delete) return x;
    const made = { value_type: { type: 'bool', default: false }, ...fresh(tagOf(l.v)) };
    const f = factOf(x.value) ?? (made as never);
    return { path: l.path, value: suited({ ...l.v, fact: x.value }, f) };
  });
}
/** Whether a line may say `f`, one of who its fact is about: only of a fact kept for each. */
export function about(v: Obj, f: string) {
  const fact = factOf(v.fact);
  if (!fact || !ABOUT.includes(f)) return true;
  return f === 'with' ? !!fact.npc_pair : !!fact.per_subject && !(f === 'item' && fact.npc_pair);
}
/** Whether `f` must stay on line `v`: who a fact kept for each is read of. */
export const stays = (v: Obj, f: string) => keeps(v, f, factOf(v.fact));

/** What typed words are as a fact's value: a number, or one of its words as its file keeps them. */
const read = (t: string) => (/^-?\d+$/.test(t) ? Number(t) : t.toLowerCase().replaceAll(' ', '_'));

/** The value of the line's fact: a yes or no, one of its words, or a number, refused in place when it is not one. */
export function factValue(
  l: Leaf,
  path: Step[],
  at: At,
  picks: (l: Leaf, path: Step[], at: At, list: unknown[]) => ReactNode,
) {
  const fact = factOf(l.v.fact);
  const kind = fact?.value_type;
  const key = id(at, path);
  const box = `${key}${at.spot ?? ''}`;
  const value = newest(at.file, at.was, path) ?? l.v[String(path.at(-1))];
  if (kind?.type === 'bool') return picks(l, path, at, [true, false]);
  if (kind?.values) return picks(l, path, at, kind.values);
  const shown = typeof value === 'boolean' || value === undefined ? '' : String(value);
  const no = (t = drafts.get(key)?.trim()) => (t ? refusedValue(fact, read(t)) : undefined);
  const write = () => {
    const t = drafts.get(key)?.trim();
    if (no(t) || conflicts(key, shown)) return known.redraw(); // kept, and said below
    drafts.delete(key);
    if (!t || t === shown) return takenBack(box, key);
    const v = String(read(t)); // as it will be shown
    void sends(set(at, path, read(t), BUSY), { key, v, was: shown })?.then((ok) =>
      ok ? (mine(box, shown, v, key), openOnly()) : keep(key, v, box, shown),
    );
  };
  return [
    fact ? null : picks(l, path, at, [true, false]),
    <TextInput
      key={`value ${still(box, shown, key)}`}
      accessibilityLabel={WORDS.value}
      placeholder={WORDS.value}
      placeholderTextColor={ink('dim')}
      style={INPUT}
      defaultValue={drafts.get(key) ?? shown}
      onChangeText={(t) => typeIn(box, key, t)}
      {...focusing(box, write)}
    />,
    no() ? refusal(no()!) : asks(box, key, shown, write),
  ];
}
