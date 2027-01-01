// size: allow 356, one recursion over a schema: a shape, its fields and its lists
// The builder's generic schema renderer (design §6.4, slice 2.3): one source file's fields drawn from its kind's schema, each
// gesture one `/change` op (mapedit.ts `change`). What a node draws as is kernel/ts/play/generic.ts `shapeOf`; the server validates.
import type { ReactElement, ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import { addCase } from '../../../../kernel/ts/play/blocks.ts';
import { entered as typedIn, plain } from '../../../../kernel/ts/play/card.ts';
import { least, moved, shapeOf, type Shape } from '../../../../kernel/ts/play/generic.ts';
import { buildType, size, space, type } from '../../book/tokens.ts';
import { ink, inRow, ROW } from './build.ts';
import { aiming, saidWords, spoken, oneLined } from './fieldstyle.ts';
import { reveals } from './reveal.ts';
import { row } from './roomedit.tsx';
import { entry, grid } from './mapentry.tsx';
import { adds } from './mechanic.tsx';
import { rules } from './rules.tsx';
import { headed, sentence, steps } from './sentence.tsx';
import {
  drafts,
  focusing,
  keep,
  drop,
  id,
  opened,
  set,
  toggle,
  type At,
  type Block,
  type Obj,
  type Step,
  BUSY,
  fieldName,
  folds,
  isSaved,
  mine,
  sends,
  still,
  takenBack,
  typeIn,
  wrote,
  runs,
} from './formwrite.ts';
import { lengthAt } from './lasting.tsx'; // a cycle: read at render time only
import { fieldRow } from './fieldrow.tsx'; // a cycle, the same
import { rootDoc } from './generic.tsx'; // the same
import { choice, FLAT, offered, READS } from './abilitycaptions.ts';
import { asRead, asRule, byUse, singular } from './order.ts';
import { begun, full, short, waits } from './held.ts';
import { known } from './known.ts';
import { newest } from './latest.ts';
import { setNew } from './newstep.ts';
import { about, note, refusal } from './note.tsx';
import { numbered, worded } from './numbers.ts';
import { act, unless } from './sheet.tsx';
import { asks, conflicts } from './theirs.tsx';

export const WORDS = {
  add: 'Add…',
  remove: 'Remove',
  up: 'Move up',
  copy: 'Copy',
  item: (one: string) => `Add ${one}`, // a list's: Add step, Add offer
  key: 'Key',
  on: 'On',
  off: 'Off',
  fields: 'Settings', // Add…'s groups (audit F4.7)
  mechanics: 'Mechanics',
  turnOn: '. Turn on',
  first: 'needs another field first',
  waits: 'not while time passes by itself',
  wakes: 'a wait after dying needs How time passes',
  shop: 'needs an item this person holds and one resource that never recovers',
  link: 'needs a link to itself: put the words that name it in [brackets]',
  required: '(required)',
  saved: 'Saved',
};
export const LABEL = { ...buildType.heading, color: ink('dim') }; // a field's visible caption
// a block's name, nearer its value than the field above; read at render: a cycle that loads this file first has no `row` yet
const nameRow = () => ({ ...row, paddingHorizontal: 0, marginTop: space.lg }); // mutate-skip: layout
export const INPUT = {
  ...inRow,
  ...type.body, // as the player reads what is typed
  flex: 1, // mutate-skip: layout
  minWidth: 0, // mutate-skip: layout; a row may shrink the field below its own width, to a phone's
  minHeight: ROW, // mutate-skip: layout; a touch target (audit F13.3)
  borderBottomWidth: size.rule, // mutate-skip: layout
  borderColor: ink('dim'), // mutate-skip: layout
}; // mutate-skip: layout; ruled as about.tsx's Move field

/** `value` at `path` drawn as `node` says. */
export function field(at: At, path: Step[], node: Obj | undefined, value: unknown): ReactNode {
  const [s, seen] = shapeOf(node, value, at.defs, at.seen);
  const inner = {
    ...at,
    seen,
    keyed: undefined,
    ...(path.length && { seed: undefined, mech: undefined, claim: undefined }),
  };
  if (s.as === 'object') return object(inner, path, s, value);
  if (s.as === 'array')
    return steps(inner, path, s.items, value) ?? array(inner, path, s.items, value, at.keyed);
  if (s.as === 'union')
    // a keyed list may sit in a branch
    return (
      sentence(inner, path, s.branches, value) ??
      rules({ ...inner, keyed: at.keyed }, path, s.branches, value)
    );
  if (s.as === 'enum') return picks(at, path, s.options, value);
  if (s.as === 'const') return <Text style={inRow}>{choice(at.kind, s.value)}</Text>;
  if (s.as === 'scalar' && s.type === 'boolean') return picks(at, path, [true, false], value);
  if (s.as === 'scalar' || s.as === 'claimed') return typed(at, path, node, s, value);
  // what a rule gives its pattern has no schema: of it only words can be written here
  if (!node && plain(value) && 'prose' in value)
    return typed(at, path, node, { as: 'claimed', claim: 'TextKey' }, value);
}

// a sheet's top fields, and the one a page draws (first.tsx `deep`), keep off its right edge; a nested block is inside one
const sides = (at: At, path: Step[]) => ({
  paddingLeft: at.flush && path.length === 2 ? 0 : space.md,
  paddingRight: path.length > 1 && path.length !== at.alone ? 0 : space.md,
});
/** A block's name (`own`: none, the line that opened it says it), and On and Off for a flag. */
function bar(at: At, path: Step[], s: Shape, value: unknown, name: ReactNode, flag: boolean) {
  const key = id(at, path);
  return (
    <View key="bar" style={nameRow()}>
      {name}
      {isSaved(key) ? <Text style={LABEL}>{WORDS.saved}</Text> : null}
      {flag && s.as === 'const'
        ? [
            act(WORDS.on, () => set(at, path, s.value), undefined, `on ${key}`, value === s.value),
            act(WORDS.off, () => drop(at, path, value), undefined, `remove ${key}`, value !== s.value), // prettier-ignore
          ]
        : null}
    </View>
  );
}
/** Remove, last in a field's block, saying what goes. */
function cut(at: At, path: Step[], value: unknown, name: string) {
  const [list, n] = [path.slice(0, -1), path.at(-1)];
  const listed = typeof n === 'number';
  const why = listed ? waits(at.file, list, n) : undefined; // its list keeps its places
  const what = listed
    ? singular(list.slice(at.entry ?? 0), at.keyed)
    : name.slice(0, 1).toLowerCase() + name.slice(1);
  const said = `${WORDS.remove} ${what}`;
  const key = `remove ${id(at, path)}`;
  return why ? unless(why, said, () => {}, key) : act(said, () => drop(at, path, value), undefined, key); // prettier-ignore
}
/** A field's block: its name, its value, folded when it holds fields, and last, when it may go, Remove;
 * an optional constant (a flag such as `hidden`) is an On/Off switch: present or absent. The field an open part is
 * made of has no name of its own. */
export function block(
  at: At,
  path: Step[],
  node: Obj | undefined,
  value: unknown,
  removable: boolean,
  drawn = () => field(at, path, node, value), // built only when shown
  head?: ReactNode, // drawn open under this heading, never folded (the Dialogue sheet's choices)
) {
  const key = id(at, path);
  const [s] = shapeOf(node, value, at.defs, at.seen);
  const { told, name, plain: said } = headed(at, path, s, value);
  const holds = s.as === 'object' || s.as === 'array';
  const flat = FLAT[at.kind ?? '']?.includes(path.slice(at.entry ?? 0).join('.'));
  const shut =
    holds && !head && !flat && told !== 'then' && folds(at, path) && !short(at.file, path); // a sentence never, nor what is still to say
  const named = shut
    ? act(name, () => toggle(key), opened.has(key), `fold ${key}`)
    : (head ?? <Text style={LABEL}>{name}</Text>);
  const own = at.open === name ? name : '';
  const flag = s.as === 'const' && removable; // a switch says it all
  const hidden = shut && !opened.has(key);
  return (
    <View key={key} {...aiming(key, sides(at, path))}>
      {own && !flag && !isSaved(key) ? null : bar(at, path, s, value, own ? null : named, flag)}
      {told || said ? null : note(about(at, node))}
      {note(begun(at, path))}
      {hidden || flag ? null : drawn()}
      {hidden || flag || !removable ? null : cut(at, path, value, name)}
    </View>
  );
}

/** `at` inside an area bundle's entry (`reactions.<key>`): the entry's own kind and how it runs, not the file's. */
const entered = (at: At, path: Step[], v: Obj): At =>
  at.kind === 'areas' && path.length === 2
    ? { ...at, kind: String(path[0]), entry: 2, ...runs(String(path[0]), v) }
    : at;

const isNumber = (at: At, node: Obj | undefined, value: unknown) => {
  const [s] = shapeOf(node, value, at.defs, at.seen);
  return s.as === 'scalar' && (s.type === 'integer' || s.type === 'number');
};
/** `keys` in the order the object at `path` is read in. */
function ordered(at: At, path: Step[], s: { props: Obj }, keys: string[], rule: boolean) {
  const reads = READS[[at.kind, ...path.slice(at.entry ?? 0)].join('.')];
  if (rule) return asRule(keys);
  return reads ? asRead(reads, keys) : byUse(keys, s.props, at.mech?.fields ?? []);
}
/** An object's present fields, then Add… (mechanic.tsx) for the absent ones (a map: a typed key's new entry). */
function object(from: At, path: Step[], s: Extract<Shape, { as: 'object' }>, value: unknown) {
  const v: Obj = plain(value) ? value : {};
  const at = entered(from, path, v);
  const root = path.length === (at.entry ?? 0);
  const rule = at.kind === 'reactions' && root;
  const shown = (k: string) =>
    (rule && k === 'when') || Object.hasOwn(v, k) || reveals().includes(id(at, [...path, k])) || short(at.file, [...path, k]); // prettier-ignore
  const drawn = (k: string) => shown(k) && !at.hide?.includes(id(at, [...path, k])); // At.hide
  const keys = [...new Set([...Object.keys(v), ...Object.keys(s.props)])].filter(drawn);
  const spawn = at.kind === 'populations' && root;
  const inOrder = ordered(at, path, s, keys, rule).filter(drawn);
  const rows = !!at.rows && root;
  const cell = (k: string) => {
    const draw = at.claim?.(k) ?? block;
    const args: Parameters<Block> = [
      Object.hasOwn(s.props, k) ? at : { ...at, keyed: true as const },
      [...path, k],
      s.props[k] ?? s.each,
      v[k],
      !s.required.includes(k) && (v[k] !== undefined || k !== 'when'), // an empty Only if has nothing to remove
    ];
    return rows ? fieldRow(draw, ...args) : draw(...args);
  };
  // required ones only: Remove beside a name breaks the row. mutate-skip: layout
  const numbers =
    !rows && (at.open || spawn)
      ? inOrder.filter((k) => s.required.includes(k) && isNumber(at, s.props[k] ?? s.each, v[k]))
      : [];
  const first = numbers.length > 1 ? numbers : [];
  const lead = spawn ? inOrder.slice(0, Math.max(0, inOrder.indexOf(first[0]!))) : []; // who and where come before how many
  return [
    ...lead.map(cell),
    first.length ? grid(first.map((k) => [k, cell(k)])) : null,
    ...inOrder.filter((k) => ![...lead, ...first].includes(k)).map(cell),
    ...adds(at, path, s, shown),
    s.each ? entry(at, path, s.each, v) : null,
  ];
}

/** A root menu's opener, inset like the sheet's text; a nested one sits in its block already. */
export const side = (path: Step[], el: ReactElement) =>
  path.length ? (
    el
  ) : (
    <View key={el.key} style={{ marginHorizontal: space.md }}>
      {el}
    </View>
  ); // mutate-skip: layout
/** A list's elements, each with Remove, Move up and Copy, then Add <one> (Add step). */
function array(at: At, path: Step[], items: Obj, value: unknown, keyed?: true) {
  const list = Array.isArray(value) ? value : [];
  const whole = (next: unknown[]) => set(at, path.length ? path : [], next);
  const own = path.slice(at.entry ?? 0);
  const one = singular(own, keyed);
  const why = waits(at.file, path, undefined, one);
  const ofHour = at.kind === 'npcs' && own[0] === 'daily_schedule' && own.length === 2; // not a list in a case's condition
  return [
    ...list.map((el, i) => (
      <View key={id(at, [...path, i])}>
        {block({ ...at, keyed }, [...path, i], items, el, true)}
        <View style={row}>
          {i > 0 && path.length
            ? unless(why, WORDS.up, () => whole(moved(list, i, i - 1)), `up ${i}`, true)
            : null}
          {path.length && !/^shop,offers(,\d+,stock,items)?$/.test(String(own)) // a shop sells a thing once (commerce.ex)
            ? unless(why, WORDS.copy, () => whole(moved(list, i)), `copy ${i}`)
            : null}
        </View>
      </View>
    )),
    unless(
      full(at.file, path, one),
      WORDS.item(one),
      () =>
        ofHour
          ? whole(addCase(list))
          : Array.isArray(value)
            ? setNew(at, [...path, list.length], least(items, at.defs) ?? '')
            : setNew(at, path, [least(items, at.defs) ?? '']), // no list yet: made with its first
      `item ${id(at, path)}`,
    ),
  ];
}

/** An enum's or a boolean's options, the present one selected. */
const picks = (at: At, path: Step[], options: unknown[], value: unknown) => {
  const pick = (o: unknown) => act(choice(at.kind, o, path.at(-1)), () => set(at, path, o), undefined, String(o), o === value); // prettier-ignore
  const all = options.filter((o) => o === value || offered(at.kind, o));
  return <View key={`picks ${id(at, path)}`} style={{ ...row, paddingHorizontal: 0 }}>{all.map(pick)}</View>; // prettier-ignore
};

/** Where typed words are written: a text key's in text.json, under the key; anything else at its own path. */
const written = (
  at: At,
  path: Step[],
  key: unknown,
  text?: ReturnType<NonNullable<At['words']>>,
) =>
  text ? { at: { ...text.at, undo: fieldName(at, path) }, path: [key as string] } : { at, path };

/** A typed field (a string, a number, a text's words, a definition's key), written when it loses focus. */
// size: allow 51, one field: its draft, what it says of it, its write and its box read one another
function typed(at: At, path: Step[], node: Obj | undefined, s: Shape, value: unknown) {
  const long = at.long?.(at, path, value, s) ?? lengthAt(at, path, node, s, value);
  if (long) return long;
  const number = s.as === 'scalar' && s.type !== 'string';
  const words = s.as === 'claimed' && s.claim === 'TextKey';
  const text = words && typeof value === 'string' ? at.words?.(value) : undefined; // the key's own, in text.json
  if (words && typeof value === 'string' && at.words && !text)
    return <Text style={inRow}>{value}</Text>; // text.json unread: nowhere to write its words
  const own = written(at, path, value, text);
  const key = id(own.at, own.path); // its draft's: words are never kept as the key's
  const box = `${key}${at.spot ?? ''}`; // its focus's: two copies may stand, one takes it back
  const prose = words && (value === undefined || plain(value));
  const now = newest(own.at.file, own.at.was, own.path) ?? text?.words ?? value;
  const shown = String((plain(now) ? now.prose : now) ?? '');
  const one = oneLined(at.kind, String(path.at(-1)), shown);
  const said = (t = drafts.get(key)?.trim()) =>
    t && t !== shown && !words
      ? (number ? numbered : worded)(node, at.defs, rootDoc(at.file), path, t)
      : undefined;
  const write = () => {
    const t = drafts.get(key);
    const n = said();
    if (n?.no || conflicts(key, shown)) return known.redraw(); // kept, and said below
    const v = words ? t && typedIn(t !== shown ? saidWords(t, one) : t) : n?.v;
    drafts.delete(key);
    if (!words) known.redraw(); // what it said of the last try goes
    const its = { key, v: String(v), was: shown };
    if (v !== undefined && v !== '' && its.v !== shown)
      void sends(set(own.at, own.path, prose ? { prose: v } : v, BUSY), its)?.then(
        (ok) =>
          ok ? (mine(box, shown, its.v, key), wrote(id(at, path))) : keep(key, its.v, box, shown), // not written: leaving the field again writes it
      );
    else takenBack(box, key);
  };
  const input = (
    <TextInput
      key={`${key} ${still(box, shown, key)}`} // new words, a new box: a native field keeps its own
      accessibilityLabel={headed(at, path, s, value).name}
      defaultValue={drafts.get(key) ?? (shown === '~' ? '' : shown)} // reopened, it shows a draft not yet written
      placeholder={shown === '~' ? `Unwritten: ${headed(at, path, s, value).name}` : undefined} // ruling 9: typing replaces it
      placeholderTextColor={ink('dim')}
      {...(words ? spoken(INPUT, one) : { style: INPUT })}
      selectTextOnFocus={number && !drafts.has(key)} // a number is replaced whole (audit F4.6); a draft brought back is not
      onChangeText={(t) => typeIn(box, key, t)}
      {...focusing(box, write, { ...(one && { one: '' }), ...(shown === '~' && { first: '' }) })}
    />
  );
  const no = said()?.no;
  const ask = no ? refusal(no) : asks(box, key, shown, write);
  return [input, ask]; // its place the same with a question under it and without: another box would lose the cursor
}
