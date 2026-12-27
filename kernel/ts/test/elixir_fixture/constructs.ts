// JavaScript the kernel uses, one kind to a function, for elixir.test.ts: each answers here and as
// Elixir (kernel/ts/elixir) what the test says it does. Answers are JSON, so an undefined is
// written out as text.
import { pick, total as sum, type Tally } from './helpers.ts';

type Row = { readonly id: string; readonly tags?: readonly string[]; readonly next?: Row };
const ROWS: readonly Row[] = [
  { id: 'b', tags: ['x', 'y'] },
  { id: 'a', next: { id: 'c' } },
];
const { low, high = 9 }: { low: number; high?: number } = { low: 1 };
const STEPS = { up: (n: number) => n + 1, down: (n: number, by = 2) => n - by } as const;

export const early = () => ROWS.map((r) => leave(r));
function leave(r: Row): string {
  if (!r.tags) return 'none';
  for (const t of r.tags) {
    if (t === 'x') continue;
    if (t === 'y') return t;
  }
  return 'end';
}

export function branches() {
  const out: string[] = [];
  for (const n of [0, 1, 2, 3]) {
    let word = 'many';
    if (n === 0) word = 'zero';
    else if (n === 1) {
      out.push('one');
      continue;
    } else word += '!';
    if (n === 3) break;
    out.push(word);
  }
  return out;
}

export function loops() {
  let sum = 0;
  for (let i = 0; i < 5; i++) if (i % 2) sum += i;
  let n = 3;
  while (n > 0) n--;
  do n += 2;
  while (n < 5);
  const keys: string[] = [];
  for (const k in { z: 1, a: 2, 10: 3, 9: 4 }) keys.push(k);
  for (;;) if (++sum > 6) return [sum, n, keys];
}

/** A queue that grows while it is read, and a Set and a Map that do. */
export function growing() {
  const queue = [3];
  for (const n of queue) if (n > 0) queue.push(n - 1);
  const seen = new Set(['a']);
  for (const s of seen) if (s.length < 3) seen.add(`${s}a`);
  const paths = new Map([[1, 'x']]);
  for (const [k, v] of paths) if (k < 3) paths.set(k + 1, v + k);
  return [queue, [...seen], [...paths], paths.size, seen.has('aa')];
}

export function switches() {
  const word = (n: number) => {
    let said = '';
    switch (n) {
      case 0:
      case 1:
        return 'few';
      case 2:
        said = 'two';
      // falls through
      case 3:
        said += '+';
        break;
      default:
        said = 'lots';
    }
    return said;
  };
  const [a, b]: Row[] = JSON.parse('[{"id":"q"},{"id":"q"}]');
  const which = (row: Row) => {
    switch (row) {
      case a:
        return 'a';
      default:
        return 'b';
    }
  };
  return [...[0, 1, 2, 3, 4].map(word), which(a), which(b)];
}

/** An object's keys keep the order they were added, whole numbers first. */
export function order() {
  const o: { [k: string]: number } = { zed: 1, 2: 0, amy: 2 };
  o.new = 3;
  o[1] = 4;
  delete o.zed;
  o.zed = 5;
  const { amy, ...rest } = o;
  return [
    Object.keys(o),
    Object.keys({ b: 1, [amy + 'x']: 2, a: 3 }),
    Object.entries({ b: 1, ['b' + '']: 2, a: 3 }),
    Object.entries({ ...o, amy: 9, bob: 1 }),
    rest,
    Object.values(Object.fromEntries(Object.entries(rest).reverse())),
    amy,
  ];
}

/** Two names for one array or object see each other's changes. */
export function sharing() {
  const tally: Tally = { n: 0, seen: [] };
  const same = tally;
  same.seen.push('a');
  count(tally, 'b');
  const row = { at: 1, tally };
  row.tally.n += 5;
  const rows: { [k: string]: string[] } = {};
  (rows.x ??= []).push('1');
  (rows.x ??= []).push('2');
  const copy = { ...tally, n: 0 };
  copy.n++;
  const fill = (list: string[], word: string) => {
    list.push(word);
    return list.length;
  };
  const filled = fill(Object.keys(rows), 'y');
  return [tally, same === tally, copy.n, rows, copy === tally, filled];
}
function count(t: Tally, word: string) {
  t.n++;
  t.seen.push(word);
}

export function arrays() {
  const a = [5, 1, 10, 2];
  const sorted = [...a].sort((x, y) => x - y);
  const texts = [...a].sort();
  const cut = a.splice(1, 2, 7, 8, 9);
  const last = a.pop();
  a.unshift(0);
  const first = a.shift();
  a[1] = 70;
  return [
    ...[a, sorted, texts, cut, last, first],
    ...[a.slice(-2), a.slice(1, 2), a.at(-1), a.indexOf(8), a.includes(3), a.concat([1], 2)],
    ...[a.findIndex((x) => x === 70), a.find((x) => x > 99) === undefined, a.join('-')],
    a.reduce((n, x, i) => n + x * i, 0),
    [[1], [2, 3]].flat(),
    [[1, 1.5].map(Number.isInteger), [{ k: 1 }].map(Object.keys), [[1], 1].map(Array.isArray)],
    a.flatMap((x, i) => (i ? [x, i] : [])),
    a.filter((_, i) => i > 1),
    [a.every((x) => x > 4), a.some((x) => x > 70)],
    a.filter((x) => x > 6).pop(),
  ];
}

/** Lists kept in a Map, and arrays taken apart as they are made. */
export function grouped() {
  const by = new Map<string, number[]>();
  for (const [k, n] of [
    ['a', 1],
    ['b', 2],
    ['a', 3],
  ] as const) {
    if (!by.has(k)) by.set(k, []);
    by.get(k)!.push(n);
  }
  const [odd, even]: [number[], number[]] = [[], []];
  for (const n of [1, 2, 3]) (n % 2 ? odd : even).push(n);
  const made = Object.assign({ a: 1 }, { b: 2 });
  const upTo = (n: number) => {
    if (n < 0) return null;
    return [0, 1, 2].filter((x) => x < n);
  };
  const some = upTo(2) ? upTo(2)! : [];
  some.push(9);
  const none = by.get('z') ?? [];
  none.push(8);
  const other = by.has('z') ? by.get('z')! : [];
  other.push(7);
  return [[...by], none, other, some, odd, even, made, listed(3).sort((a, b) => b - a), listed(0)];
}
function listed(n: number): number[] {
  if (!n) return [];
  return Array.from({ length: n }, (_, i) => i);
}

/** An array or object is found by which one it is, not by what is in it. */
export function identities() {
  const [a, b]: Row[] = JSON.parse('[{"id":"q"},{"id":"q"}]');
  const none: Row = { id: 'none' };
  const kept = { none, list: [none] };
  const make = (id: string): Row => ({ id });
  const made = make('m');
  const rows = [a, b, a];
  const uniq = <T>(xs: readonly T[]) => [...new Set(xs)].length;
  const place = <T>(xs: readonly T[], x: T) => [xs.indexOf(x), xs.includes(x)];
  const equal = <T>(x: T, y: T) => x === y;
  const mixed: (string | Row)[] = ['q', a, b];
  const by = new Map<Row, number>([
    [a, 1],
    [b, 2],
    [a, 3],
  ]);
  const seen = new Set<unknown>([a, 'q']);
  const told: unknown[] = [];
  by.forEach((n, row) => told.push(n, row.id));
  seen.forEach((x) => told.push(typeof x));
  return [
    ...[rows.indexOf(b), rows.includes(b), rows.includes({ id: 'q' }), a === b, a !== a],
    ...[rows.indexOf({ id: 'q' }), [...new Set(rows)].length, ['q'].indexOf('q')],
    ...[uniq(rows), uniq(['q', 'q']), place(rows, b), place([1, NaN], NaN), equal(a, b)],
    ...[
      equal(a, a),
      equal(NaN, NaN),
      equal('q', 'q'),
      mixed.includes({ id: 'q' }),
      mixed.indexOf(b),
    ],
    ...[[...by.values()], by.get(a), by.get({ id: 'q' }) === undefined, by.delete(b), by.size],
    ...[seen.has(a), seen.has(b), seen.has('q'), seen.delete(b), seen.size],
    [
      kept.none === none,
      kept.list.includes(none),
      kept.list[0] === kept.none,
      [made].includes(made),
    ],
    told,
  ];
}

/** A key that is missing from a record of booleans or numbers. */
export function missing() {
  const flags: { [k: string]: boolean } = { on: true, off: false };
  const counts: { [k: string]: number } = { one: 1 };
  const last = ['on', 'gone'].reduce((_, k) => flags[k], false) ? 1 : 0;
  const said = ['on', 'off', 'gone'].map((k) => (flags[k] ? 'yes' : 'no'));
  return [
    ...[last, said, String(flags.gone && 1), flags.gone || 'or', !flags.gone, flags.on && 1],
    ...[String(counts.gone + 1), String(-counts.gone), counts.gone > 0],
    ...[String(Math.min(counts.gone, 3)), String(Math.max(1, NaN))],
  ];
}

/** Every form of assignment, as a value and as a statement; an array put in a name or a property. */
export function assigning() {
  let n = 10;
  const less = (n -= 3);
  const times = (n *= 2);
  const before = n++;
  const after = --n;
  const o: { list?: number[]; zero: number; one: number } = { zero: 0, one: 1 };
  const got = [
    (o.zero ??= 5),
    (o.zero ||= 7),
    (o.one ||= 8),
    (o.one &&= 9),
    (o.list ??= [1]).length,
  ];
  o.list!.push(2);
  o.list = [3];
  o.list.push(4);
  let list = [5];
  list.push(6);
  const old = list;
  list = [7];
  list.push(8);
  let word = 'a';
  word += 1;
  return [less, times, before, after, got, o, old, list, word, o.zero++, o.zero];
}

/** Arrays and objects a call or a method just made, each written to. */
export function made() {
  const add = (list: number[], n: number) => {
    list.push(n);
    return list.length;
  };
  const passed = [1];
  add(passed, 2);
  const target: { a: number; b?: number } = { a: 1 };
  Object.assign(target, { b: 2 });
  const ordered = [3, 1].sort();
  ordered.push(4);
  const joined = [1].concat([2]);
  joined.push(3);
  const words = 'a b'.split(' ');
  words.push('c');
  const either = (n: number) => (n ? [n] : [0]);
  const picked = either(5);
  picked.push(6);
  const inner = nested();
  inner.push(8);
  function nested() {
    return [7];
  }
  const gather = (n: number): number[] => {
    if (!n) return [];
    const all = [1];
    all.push(n);
    return all;
  };
  const [some, none] = [gather(2), gather(0)];
  some.push(9);
  none.push(9);
  const rows: Row[] = [];
  rows.push(ROWS[1]);
  const [one, ...others] = [1, 2, 3];
  const { [`${'a'}`]: found } = { a: 7 } as { [k: string]: number };
  return [
    passed,
    target,
    ordered,
    joined,
    words,
    picked,
    inner,
    some,
    none,
    rows.length,
    one,
    others,
    found,
  ];
}

/** Values TypeScript gives no single type. */
export function untyped() {
  const [list, word] = JSON.parse('[["a","b"],"cde"]');
  const size = (v: string | readonly string[]) => v.length;
  return [
    ...[list.length, word.length, list[1], word[1], list.includes('a'), word.includes('de')],
    ...[size('four'), size(['one'])],
  ];
}

export function empties() {
  const r: Row = { id: 'q' };
  const n: number | null = pick([null, 0], 0);
  return [
    ...[r.next?.next!.id ?? 'no', r.tags?.length ?? -1, n ?? 'null', n == null, r.next == null],
    ...[n || 'or', n && 'and', !!n, typeof r.next, String(undefined), `${null}`],
    ...['id' in r, 'next' in r, Object.hasOwn(r, 'id')],
    { ...(r.next && { gone: 1 }), kept: 1 },
  ];
}

export function numbers() {
  const far = [Infinity, 3].sort((a, b) => a - b);
  return [
    ...[7 / 2, 6 / 2, -7 % 3, Math.floor(-7 / 2), Math.ceil(1.2), Math.max(1, 4, 2), Math.min()],
    ...[
      Math.abs(-3),
      Math.sign(-9),
      0xff & 0x0f,
      5 ^ 1,
      1 << 31,
      1 << 32,
      -1 >>> 28,
      -1 >>> 60,
      6 | 1,
    ],
    ...[
      Number.isSafeInteger(9007199254740992),
      Number.isInteger(1.5),
      Number('12') < Number.MAX_SAFE_INTEGER,
      +'x' > 0,
    ],
    ...['', '1.5', ' 12 ', '0x1F', '0x10', '1e3', '.5', '5.', '.', '1x', '-2.0', '-Infinity'].map(
      (t) => String(Number(t)),
    ),
    ...[[1, 2].includes(0.5 * 2), new Map([[1, 'x']]).get(0.5 + 0.5), String(1.5 - 0.5)],
    ...[same(NaN), same(1), [NaN].includes(NaN), [NaN].indexOf(NaN)],
    ...[[4, 5].reduce((n, x, i) => n + x * i), -0.5 * 4],
    ...[-(low - 1) ? 'yes' : 'no', -low ? 'yes' : 'no'],
    ...[(255).toString(16), String(0.5), 1 + 2 + 'x', Infinity - Infinity >= 0, far[0], low, high],
  ].map((n) => (n === Infinity ? 'inf' : n));
}

const same = (n: number) => n === n;

export function texts() {
  const s = 'Añ😀z';
  return [
    ...[s.length, s.slice(1, 2), s.slice(-1), s[0], [...s].length, 'é' < 'z', 'a' < 'b'],
    ...['7'.padStart(3, '0'), 'a.b.c'.split('.'), 'a-b-a'.replaceAll('a', 'x'), ' x '.trim()],
    ...['Ab'.toLowerCase(), 'Ab'.toUpperCase(), 'abc'.startsWith('ab'), 'abc'.includes('bc')],
    ...[/^\d+$/.test('12\n'), /^[a-z_]+$/.test('a_b'), 'k:v'.match(/^(\w):(\w)$/)?.[2]],
    ...['{n}!'.replaceAll('{n}', '$& $$'), 'b'.match(/(a)?(b)/)![1] ?? 'none', 'ΑΣ'.toLowerCase()],
    ...['a\u00a0b \u3000c'.split(/\s+/), '\ufeff x\u00a0'.trim(), /^.$/.test('\u2028')],
    ...['ab'.split(''), /[[x]/.test('['), new RegExp('^a', 'u').test('ab')],
    ...[/^\S+$/.test('a\u2003b'), /[\s,]/.test('\u00a0'), /a\.b/.test('axb')],
    'quote " slash \\u0041 hash #{x} line \n',
  ];
}

class Refused extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

export function errors() {
  const risky = (n: number) => {
    try {
      if (n === 1) throw new Refused('one');
      if (n === 2) return 'two';
      return ['ok', n];
    } catch (e) {
      if (e instanceof Refused) return e.code;
      throw e;
    }
  };
  const plain = () => {
    try {
      throw new Error('lost');
    } catch (e) {
      return [e instanceof Refused, (e as Error).message];
    }
  };
  return [...[0, 1, 2].map(risky), plain()];
}

export function functions() {
  const fact = (n: number): number => (n < 2 ? 1 : n * fact(n - 1));
  const name = pick(['up', 'down'] as const, 1);
  const args: [number, number] = [9, 4];
  const { id, tags: [, second = 'none'] = [], next: { id: deep } = { id: 'dflt' } } = ROWS[0];
  let [a, b] = [1, 2];
  [a, b] = [b, a];
  let shift = (n: number, by = 0) => n + by;
  const first = shift(1);
  shift = (n, by = 5) => n * by;
  return [
    ...[first, shift(2), shift(2, 3), String(void 0)],
    fact(5),
    STEPS[name](5),
    STEPS.down(...args),
    sum(1, 2, 3),
    id,
    second,
    deep,
    a,
    b,
    hoisted(),
  ];
  function hoisted() {
    return hidden(3);
    function hidden(n: number) {
      return n * 2;
    }
  }
}
