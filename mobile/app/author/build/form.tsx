// The builder's generic schema renderer (design §6.4, slice 2.3): one source file's fields drawn
// from its kind's schema, each gesture one `/change` op (mapedit.ts `change`). What a node draws as
// is kernel/ts/play/generic.ts `shapeOf`; the server validates. Labels are placeholders.
import type { ReactElement, ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import { entered as typedIn, plain } from '../../../../kernel/ts/play/card.ts';
import { least, moved, shapeOf, type Shape } from '../../../../kernel/ts/play/generic.ts';
import { size, space, type } from '../../book/tokens.ts';
import { ink, inRow, ROW } from './build.ts';
import { saidWords, spoken } from './fieldstyle.ts';
import { reveals } from './reveal.ts';
import { row } from './roomedit.tsx';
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
  type Obj,
  type Step,
  BUSY,
  about,
  aim,
  isSaved,
  still,
  wrote,
  runs,
} from './formwrite.ts';
import { asRule, byUse, caption, singular } from './order.ts';
import { note } from './note.tsx';
import { act } from './sheet.tsx';

export const WORDS = {
  add: 'Add…',
  remove: 'Remove',
  up: 'Move up',
  copy: 'Copy',
  item: (one: string) => `Add ${one}`, // a list's: Add step, Add offer
  key: 'Key',
  on: 'On',
  off: 'Off',
  fields: 'Fields', // Add…'s groups (audit F4.7)
  mechanics: 'Mechanics',
  needs: (caps: string[]) => `needs ${caps.join(' + ')} turned on`,
  turnOn: '. Turn on',
  first: 'needs another field first',
  shop: 'needs an item this person holds and one resource that never recovers',
  link: 'needs a link to itself: put the words that name it in [brackets]',
  required: '(required)',
  saved: 'Saved',
};
export const LABEL = { ...type.label, color: ink('dim') }; // a field's visible caption
// a block's name: in line with its value and nearer to it than to the field above; read at render, as `row`
// is not set yet when an import cycle loads this file first
const nameRow = () => ({ ...row, paddingHorizontal: 0, marginTop: space.lg }); // mutate-skip: layout
export const INPUT = {
  ...inRow,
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
  if (s.as === 'const') return <Text style={inRow}>{String(s.value)}</Text>;
  if (s.as === 'scalar' && s.type === 'boolean') return picks(at, path, [true, false], value);
  if (s.as === 'scalar' || s.as === 'claimed') return typed(at, path, s, value);
}

/** The field a Checks refusal row points at (checks.tsx): outlined, and scrolled to once. */
export const aiming = (key: string, style: object) =>
  key === aim.key
    ? {
        ref: (el: unknown) => {
          if (el && aim.due)
            ((aim.due = false), (el as Element).scrollIntoView?.({ block: 'center' }));
        },
        style: { ...style, borderWidth: size.rule, borderColor: ink('warning') },
      }
    : { style };
// a sheet's top fields keep off its right edge, as its left; a nested block is inside one already
const edge = (path: Step[]) => (path.length > 1 ? 0 : space.md);
/** A field's block: its name, Remove when it may go, and its value, folded when it holds fields;
 * an optional constant (a flag such as `hidden`) is an On/Off switch: present or absent. */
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
  const shut = (s.as === 'object' || s.as === 'array') && !head && told !== 'then'; // folds; a sentence never
  const flag = s.as === 'const' && removable; // an On/Off switch
  return (
    <View key={key} {...aiming(key, { paddingLeft: space.md, paddingRight: edge(path) })}>
      <View style={nameRow()}>
        {shut
          ? act(name, () => toggle(key), opened.has(key), `fold ${key}`)
          : (head ?? <Text style={LABEL}>{name}</Text>)}
        {isSaved(key) ? <Text style={LABEL}>{WORDS.saved}</Text> : null}
        {flag
          ? act(WORDS.on, () => set(at, path, s.value), undefined, `on ${key}`, value === s.value)
          : null}
        {removable
          ? act(
              s.as === 'const' ? WORDS.off : WORDS.remove,
              () => drop(at, path, value),
              undefined,
              `remove ${key}`,
              s.as === 'const' ? value !== s.value : undefined,
            )
          : null}
      </View>
      {told || said ? null : note(about(at, node))}
      {flag || (shut && !opened.has(key)) ? null : drawn()}
    </View>
  );
}

/** `at` inside an area bundle's entry (`reactions.<key>`): the entry's own kind and how it runs, not the file's. */
const entered = (at: At, path: Step[], v: Obj): At =>
  at.kind === 'areas' && path.length === 2
    ? { ...at, kind: String(path[0]), entry: 2, ...runs(String(path[0]), v) }
    : at;

/** An object's present fields, then Add… (mechanic.tsx) for the absent ones (a map: a typed key's new entry). */
function object(from: At, path: Step[], s: Extract<Shape, { as: 'object' }>, value: unknown) {
  const v: Obj = plain(value) ? value : {};
  const at = entered(from, path, v);
  const rule = at.kind === 'reactions' && path.length === (at.entry ?? 0);
  const shown = (k: string) =>
    (rule && k === 'when') || Object.hasOwn(v, k) || reveals().includes(id(at, [...path, k]));
  const drawn = (k: string) => shown(k) && !at.hide?.includes(id(at, [...path, k])); // At.hide
  const keys = [...new Set([...Object.keys(v), ...Object.keys(s.props)])].filter(drawn);
  return [
    ...(rule ? asRule(keys) : byUse(keys, s.props, at.mech?.fields ?? [])).map((k) =>
      (at.claim?.(k) ?? block)(
        Object.hasOwn(s.props, k) ? at : { ...at, keyed: true },
        [...path, k],
        s.props[k] ?? s.each,
        v[k],
        !s.required.includes(k) && (v[k] !== undefined || k !== 'when'), // an empty Only if has nothing to remove
      ),
    ),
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
/** A map's new entry: its key typed, then Add writes the entry's least value (an existing key: nothing). */
function entry(at: At, path: Step[], each: Obj, map: Obj) {
  const key = id(at, [...path, '+key']);
  const add = () => {
    const k = (drafts.get(key) ?? '').trim();
    drafts.delete(key);
    if (k && !Object.hasOwn(map, k))
      void set(at, [...path, k], at.fresh?.(path, k) ?? least(each, at.defs) ?? '', BUSY)?.then(
        (ok) => ok || keep(key, k), // not written: the typed key waits for another Add
      );
  };
  return (
    <View key={key} style={row}>
      <TextInput
        key={Object.keys(map).length} // a new box once an Add lands: a native field keeps its typed text (audit F4.10)
        accessibilityLabel={WORDS.key}
        placeholder={WORDS.key}
        placeholderTextColor={ink('dim')}
        style={INPUT}
        defaultValue={drafts.get(key)}
        onChangeText={(t) => void drafts.set(key, t)}
      />
      {act(WORDS.add, add, undefined, `entry ${key}`)}
    </View>
  );
}

/** A list's elements, each with Remove, Move up and Copy, then Add <one> (Add step). */
function array(at: At, path: Step[], items: Obj, value: unknown, keyed?: true) {
  const list = Array.isArray(value) ? value : [];
  const whole = (next: unknown[]) => set(at, path.length ? path : [], next);
  return [
    ...list.map((el, i) => (
      <View key={id(at, [...path, i])}>
        {block(at, [...path, i], items, el, true)}
        <View style={row}>
          {i > 0 && path.length
            ? act(WORDS.up, () => whole(moved(list, i, i - 1)), undefined, `up ${i}`)
            : null}
          {path.length
            ? act(WORDS.copy, () => whole(moved(list, i)), undefined, `copy ${i}`)
            : null}
        </View>
      </View>
    )),
    act(
      WORDS.item(keyed ? 'item' : singular(path)), // an author's map key is no field name
      () => set(at, [...path, list.length], least(items, at.defs) ?? ''),
      undefined,
      `item ${id(at, path)}`,
    ),
  ];
}

/** An enum's or a boolean's options, the present one selected. */
const picks = (at: At, path: Step[], options: unknown[], value: unknown) => (
  <View key={`picks ${id(at, path)}`} style={row}>
    {options.map((o) => act(String(o), () => set(at, path, o), undefined, String(o), o === value))}
  </View>
);

/** Where typed words are written: a text key's in text.json, under the key; anything else at its own path. */
const written = (
  at: At,
  path: Step[],
  key: unknown,
  text?: ReturnType<NonNullable<At['words']>>,
) => (text ? { at: { ...text.at, undo: caption(path) }, path: [key as string] } : { at, path });

const LONG = /(description|text)$/; // on a page, the words that keep their paragraphs; the rest are one line
/** A typed field (a string, a number, a text's words, a definition's key), written when it loses focus. */
function typed(at: At, path: Step[], s: Shape, value: unknown) {
  const long = at.long?.(at, path, value, s);
  if (long) return long;
  const number = s.as === 'scalar' && s.type !== 'string';
  const words = s.as === 'claimed' && s.claim === 'TextKey';
  const tall = words && (at.kind === 'dialogues' || (!!at.words && path.at(-1) !== 'name')); // on a page, as the Book's
  const one = at.kind === 'dialogues' ? path.at(-1) === 'label' : !LONG.test(String(path.at(-1)));
  const text = words && typeof value === 'string' ? at.words?.(value) : undefined; // the key's own, in text.json
  if (words && typeof value === 'string' && at.words && !text)
    return <Text style={inRow}>{value}</Text>; // text.json unread: nowhere to write its words
  const own = written(at, path, value, text);
  const key = id(own.at, own.path); // its draft's: words are never kept as the key's
  const box = `${key}${at.spot ?? ''}`; // its focus's: two copies may stand, one takes it back
  const prose = words && (value === undefined || plain(value));
  const shown = text?.words ?? String((plain(value) ? value.prose : value) ?? '');
  const write = () => {
    const t = drafts.get(key);
    const v = t === undefined ? undefined : typedIn(tall ? saidWords(t, one) : t, number);
    drafts.delete(key);
    if (v !== undefined && !Number.isNaN(v) && String(v) !== shown)
      void set(own.at, own.path, prose ? { prose: v } : v, BUSY)?.then(
        (ok) => (ok ? wrote(id(at, path)) : keep(key, t!)), // not written: leaving the field again writes it
      );
  };
  const keys = at.pick?.(path, value);
  const input = (
    <TextInput
      key={`${key} ${still(box, shown)}`} // new words, a new box: a native field keeps its own
      accessibilityLabel={String(path.at(-1))}
      defaultValue={drafts.get(key) ?? (shown === '~' ? '' : shown)} // reopened, it shows a draft not yet written
      placeholder={shown === '~' ? `Unwritten: ${headed(at, path, s, value).name}` : undefined} // ruling 9: typing replaces it
      placeholderTextColor={ink('dim')}
      {...(tall ? spoken(INPUT, one) : { style: INPUT })}
      selectTextOnFocus={number && !drafts.has(key)} // a number is replaced whole (audit F4.6); a draft brought back is not
      onChangeText={(t) => void drafts.set(key, t)}
      {...focusing(box, write)}
    />
  );
  return keys?.length ? [input, picks(at, path, keys, value)] : input; // a reference's keys, as picks
}
