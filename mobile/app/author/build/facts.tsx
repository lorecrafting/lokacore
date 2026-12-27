// The Facts page (loka-mgcff.10; the mock-up, docs/design/build-quiet.html): what the game remembers, a line a fact in the
// words its author gave it, then what sets it and what reads it, each by name. Its pencil opens its fields in facts.json.
import { Fragment, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import type { FactUsage } from '../../../../kernel/ts/play/fact_usage.ts';
import { reads } from '../../../../kernel/ts/play/reads.ts';
import { fromRef } from '../../../../kernel/ts/play/storylist.ts';
import { space } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { ink } from './build.ts';
import { tellApart } from './checksaid.ts';
import { made, unread } from './contents.tsx'; // a cycle: read at render time only
import { RULED } from './fieldstyle.ts';
import { deep, formOf } from './first.tsx';
import { aimAt, drop, opened, toggle, type Step } from './formwrite.ts';
import { heading } from './homes.tsx';
import { FINDS } from './hold.ts';
import { known } from './known.ts';
import { note } from './note.tsx';
import { asRead } from './order.ts';
import * as quiet from './quiet.tsx';
import { inRow, refusal, row } from './roomedit.tsx';
import { act, sheets } from './sheet.tsx';
import { asName, plain, thingOf } from './things.ts';

const WORDS = {
  title: 'Facts',
  about: 'What the game remembers.',
  find: 'Search facts',
  whose: { player: 'About the player', instance: 'About the world' } as Record<string, string>,
  edit: (what: string) => `Edit “${what}”`,
  starts: (as: string) => `Starts as ${as}. `,
  value: { true: 'yes', false: 'no' } as Record<string, string>,
  set: 'Set by ',
  read: 'Read by ',
  unset: 'Nothing sets it.',
  unread: 'Nothing reads it.',
  many: (n: number) => `${n} things`,
  fewer: 'Say how many',
  settings: 'the world settings',
  theft: 'a theft',
  kill: 'a death',
  fence: 'whoever buys the item',
  add: '＋ Add a fact',
  cut: 'Remove this fact',
  none: 'No facts yet.',
  nothing: 'Nothing found.',
  loading: 'Loading…',
  file: 'facts.json',
};
const SETTINGS = 'cartridge.json';
const ORDER = 'meaning value_type scopes per_subject npc_pair version'; // its fields as they are asked for
const SHORT = 2; // more names than these are a number. mutate-skip: uncalibrated design value
let sought = '';

type Edge = { from: string; path: string; set?: boolean };
type By = { set: (string | quiet.Value)[]; read: (string | quiet.Value)[] };
/** What a setting at `path` of cartridge.json's `from`, its `world` or its ancestries, does to a fact it names: the engine's
 * own theft sets it, and what buys an item reads it. */
function setting({ from, path, set }: Edge, by: By) {
  const field = /^\.(\w+)/.exec(path)![1]!;
  const say = (names: By['set'], text: string) => {
    const key = `${text} ${from}.${field}`; // one field naming it twice is said once
    if (names.some((n) => typeof n !== 'string' && n.key === key)) return;
    const go = () => {
      aimAt(SETTINGS, [from, field]);
      known.open(`def:${SETTINGS}`);
    };
    names.push({ text, key, open: false, press: go, leads: go });
  };
  if (path === '.theft.stolen') (say(by.set, WORDS.theft), say(by.read, WORDS.fence));
  else if (path.startsWith('.death_credit')) say(by.set, WORDS.kill);
  else say(by[set ? 'set' : 'read'], WORDS.settings);
}
/** `by` with each ref by its name, two of one name told apart. */
function called(by: By): By {
  const refs = [...by.set, ...by.read].filter((n) => typeof n === 'string');
  const name = tellApart(refs.map((ref) => ({ ref, name: plain(ref) })));
  const say = (n: string | quiet.Value) => {
    if (typeof n !== 'string') return n;
    const [text, go] = [name(n, plain(n)), asName(n)];
    return typeof go === 'string' ? text : { ...go, text };
  };
  return { set: by.set.map(say), read: by.read.map(say) };
}
/** What sets and what reads each fact, each thing once. */
function used() {
  const all = new Map<string, By>(); // a thing is its ref until every one is known
  for (const e of (known.story?.graph?.edges ?? []) as (Edge & { to: string })[]) {
    if (fromRef(e.to)?.kind !== 'fact') continue;
    const by = all.get(e.to) ?? { set: [], read: [] };
    all.set(e.to, by);
    const from = fromRef(e.from);
    if (!from) {
      setting(e, by);
      continue;
    }
    const kinds = [e.set && 'set', reads(!!e.set, from.kind) && 'read'] as const;
    for (const k of kinds) {
      const ref = thingOf(e.from)?.ref ?? e.from; // a rule an area copies is one
      if (k && !by[k].includes(ref)) by[k].push(ref);
    }
  }
  return new Map([...all].map(([f, by]) => [f, called(by)]));
}
/** `names` after `head`, or how many where they are many, which a press names; all of them while the line is `open`. */
function told(head: string, names: By['set'], open: boolean, ref: string) {
  const key = `names ${head}${ref}`;
  const turn = () => toggle(key);
  const to = (text: string, label = text) => ({
    ...{ text, key, open: false, press: turn, leads: turn },
    turns: { label, open: opened.has(key) },
  });
  const many = names.length > SHORT && !open;
  if (many && !opened.has(key)) {
    const said = WORDS.many(names.length);
    return [head, to(said, `${head}${said}`)];
  }
  const last = names.length - 1;
  const all = names.flatMap((n, i) => [i === 0 ? head : i === last ? ' and ' : ', ', n]);
  return many ? [...all, ' (', to(WORDS.fewer), ')'] : all;
}
const keyOf = (f: FactUsage) => `fact ${f.ref}`;
const meaning = (f: FactUsage) => (unwritten(f.meaning ?? '~') ? plain(f.ref) : f.meaning!);
/** Whether facts.json holds `f`; undefined while it is read. */
const ours = (f: FactUsage) => {
  const form = formOf(WORDS.file);
  return form === undefined ? undefined : Object.hasOwn(Object(form?.doc.facts), f.key);
};
/** Its fields, as facts.json writes them, and what takes it out: neither says its key, which the line above names. */
function fields(f: FactUsage) {
  const form = formOf(WORDS.file);
  const at: Step[] = ['facts', f.key];
  if (!form) return note(WORDS.loading);
  const held = Object(form.doc.facts);
  const cut = () => drop(form.at, at, held[f.key]);
  // drawn in the order of its keys (form.tsx)
  const own = Object.fromEntries(asRead(ORDER, Object.keys(Object(held[f.key]))).map((k) => [k, held[f.key][k]])); // prettier-ignore
  return [
    deep({ ...form, doc: { ...form.doc, facts: { ...held, [f.key]: own } } }, at, 'bare'),
    <View key="cut" style={row}>
      {act(WORDS.cut, cut)}
    </View>,
  ];
}
function line(f: FactUsage, by: By = { set: [], read: [] }) {
  const open = opened.has(keyOf(f));
  const turn = () => toggle(keyOf(f));
  // one an area's one file holds opens that; one the game made itself, in no file, has no pencil
  const other = known.story?.bundled?.[f.ref];
  const pen = ours(f) !== false ? turn : other && (() => known.open(`def:${other}`));
  const { set, read } = by;
  const first = String(f.value_type.default);
  const said = [
    WORDS.starts(WORDS.value[first] ?? first.replaceAll('_', ' ')),
    ...(set.length ? [...told(WORDS.set, set, open, f.ref), '. '] : [`${WORDS.unset} `]),
    ...(read.length ? [...told(WORDS.read, read, open, f.ref), '.'] : [WORDS.unread]),
  ];
  const all = [
    quiet.words(meaning(f)),
    quiet.sentence(said, false),
    open && ours(f) !== false && quiet.picker(fields(f)),
  ];
  const own = quiet.line(WORDS.edit(meaning(f)), open, pen || undefined, all);
  return <Fragment key={f.ref}>{own}</Fragment>; // not by its words, which two may share (final review F12)
}
const search = () => (
  <View key="search" style={{ ...row, paddingBottom: space.lg }}>
    <TextInput
      accessibilityLabel={WORDS.find}
      {...FINDS}
      placeholder={WORDS.find}
      placeholderTextColor={ink('dim')}
      value={sought}
      onChangeText={(v) => ((sought = v), known.redraw())}
      style={{ ...inRow, flex: 1, ...RULED }} // mutate-skip: layout
    />
  </View>
);
/** The facts that have what is searched for in their words, their key or the names of what sets and reads them. */
function found(all: FactUsage[], by: Map<string, By>) {
  const of = sought.trim().toLowerCase();
  const name = (n: string | quiet.Value) => (typeof n === 'string' ? n : n.text);
  const has = (f: FactUsage) => {
    const { set = [], read = [] } = by.get(f.ref) ?? {};
    return [meaning(f), plain(f.ref), ...[...set, ...read].map(name)].some((w) =>
      w.toLowerCase().includes(of),
    );
  };
  return of ? all.filter(has) : all;
}
let last: string | undefined; // the fact last asked for: it opens once each time the page is come to
let shown: string | undefined;
/** The page's own ref: left, it forgets; one Facts page put in another's place leaves after the new one is drawn. */
const stay = (here: unknown) => void (last = here ? shown : undefined);
function body(ref?: string): ReactNode[] {
  const all = [...(known.story?.facts ?? [])].sort((a, b) => meaning(a).localeCompare(meaning(b)));
  const by = used();
  const rows = found(all, by);
  const scopes = [...new Set(rows.map((f) => f.scopes[0] ?? ''))].sort().reverse(); // the player's first
  const one = all.find((f) => [f.ref, f.key].includes(ref!)); // by its key, one just made
  if (one && ref !== last) opened.add(keyOf(one));
  if (one || !ref) last = shown = ref; // one not told of yet opens once it is
  return [
    refusal(),
    // the one asked for, before the rest
    one && line(one, by.get(one.ref)),
    ...(one
      ? []
      : [
          <View key="about" style={MIDDLE}>
            {note(all.length ? WORDS.about : unread() || WORDS.none)}
          </View>,
        ]),
    all.length ? search() : null,
    all.length && !rows.length ? (
      <View key="nothing" style={MIDDLE}>
        {note(WORDS.nothing)}
      </View>
    ) : null,
    ...scopes.flatMap((s) => [
      <View key={`head ${s}`}>{heading(WORDS.whose[s] ?? s)}</View>,
      ...rows
        .filter((f) => (f.scopes[0] ?? '') === s && f !== one)
        .map((f) => line(f, by.get(f.ref))),
    ]),
    <View key="add" ref={stay} style={row}>
      {act(WORDS.add, () => void made('facts'), undefined, 'add', undefined, undefined, 'rare')}
    </View>,
  ];
}
const MIDDLE = { alignItems: 'center' } as const; // mutate-skip: layout
sheets.facts = { title: () => WORDS.title, body: (ref) => body(ref || undefined) };
export { WORDS as FACTS };
