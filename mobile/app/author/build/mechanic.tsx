// An object's Add… (split from form.tsx, size; audit F4.7): its absent fields under Fields, then at
// the root the fields its cartridge's capabilities gate (allowed.ts) under Mechanics, the refused
// ones greyed with why. Each option shows its schema description; a pick closes the list.
import type { ReactElement } from 'react';
import { Text } from 'react-native';
import { least, type Shape } from '../../../../kernel/ts/play/generic.ts';
import { LABEL, side, WORDS } from './form.tsx';
import {
  about,
  id,
  opened,
  ops,
  own,
  set,
  toggle,
  type At,
  type Mechanics,
  type Step,
  type Write,
} from './formwrite.ts';
import { ownCaption } from './captions.ts';
import { unmarked } from './lengths.ts';
import { reveal } from './reveal.ts';
import { ed, run } from './roomedit.tsx';
import { act, greyed } from './sheet.tsx';

type Props = Extract<Shape, { as: 'object' }>;
const why = (b: Mechanics['blocked'][number]) =>
  b.caps.length ? WORDS.needs(b.caps) + (b.on ? WORDS.turnOn : '') : WORDS.first; // F10.2: the row turns it on
/** Turn a greyed mechanic on: cartridge.json and then the field, one gesture (a refusal undoes both). */
const turn = (at: At, start: (k: string) => unknown, k: string, on: Write) => () => {
  const value = start(k); // none: the field is revealed empty once the capability is on
  const field: Write[] = value === undefined ? [] : [[at.file, at.was, own(at, ops([k], value))]];
  const empty = value === undefined && id(at, [k]); // revealed before the write: web reloads on it
  void run(async () => {
    const why = field.length ? at.gate?.(field[0]![2]) : undefined;
    const caps = on[2].map((o) => String(o.path.at(-1))); // the capabilities this turns on
    if (why && why !== WORDS.needs(caps)) return why; // refused for more: neither is written
    if (empty) reveal(empty, true);
    return ed.change(on, ...field).catch((e) => (empty && reveal(empty, false), Promise.reject(e)));
  });
};

type Named = Props & { label?: string; first?: () => void }; // one field's Add has words of its own (`addOne`), and what goes before its write
/** What Add… calls field `k`. */
const called = (at: At, path: Step[], s: Named, k: string) =>
  s.label ??
  unmarked(ownCaption(at.kind, [...path.slice(at.entry ?? 0), k]) ?? k) +
    (s.required.includes(k) ? ` ${WORDS.required}` : '');

/** Add…'s two groups for the object at `path`: its absent fields, and at the root its absent mechanics. */
function rows(at: At, path: Step[], s: Named, shown: (k: string) => boolean, menu: string) {
  const m = at.mech; // the root only (field)
  const blocked = (m?.blocked ?? []).map((b) => b.field); // Mechanics greys these, offering Turn on
  const theirs = new Set([...(m?.allowed ?? []), ...(m?.hide ?? []), ...blocked]);
  const start = (k: string) => at.seed?.(k) ?? least(s.props[k], at.defs);
  // Add… offers no field whose first write the gate would refuse (generic.tsx `gate`)
  const refused = (k: string) =>
    start(k) === undefined || blocked.includes(k)
      ? undefined
      : at.gate?.(own(at, ops([...path, k], start(k)))); // as it would be sent (formwrite.ts `send`)
  const shut = (f: () => unknown) => () => (opened.delete(menu), f()); // a pick closes the list
  const said = (k: string) => (s.label ? undefined : about(at, s.props[k])); // each option's description
  const name = (k: string) => called(at, path, s, k);
  const pick = (k: string) => shut(() => (s.first?.(), set(at, [...path, k], start(k))));
  const add = (k: string, no = refused(k), key = `add ${k} ${menu}`) =>
    no
      ? greyed(name(k), no, key, undefined, said(k))
      : act(name(k), pick(k), undefined, key, undefined, said(k));
  const hidden = (k: string) => shown(k) || !Object.hasOwn(s.props, k) || !!refused(k);
  const turned = (b: Mechanics['blocked'][number], k = b.field) =>
    greyed(
      name(k),
      why(b),
      `mechanic ${k} ${menu}`,
      b.on && shut(() => (s.first?.(), turn(at, start, k, b.on!)())),
      said(k),
    );
  return [
    Object.keys(s.props)
      .filter((k) => !shown(k) && !theirs.has(k))
      .map((k) => add(k)),
    [
      ...(m?.allowed ?? [])
        .filter((k) => !hidden(k))
        .map((k) => add(k, '', `mechanic ${k} ${menu}`)),
      ...(m?.blocked ?? []).filter((b) => !hidden(b.field)).map((b) => turned(b)),
    ],
  ] as const;
}

/** The Add of root field `k` alone, or of `path`'s, called `label`: nothing where the file has it or cannot take it, or not
 * until it has another field first. */
export function addOne(
  at: At,
  s: Props,
  k: string,
  label: string,
  first?: () => void,
  path: Step[] = [],
) {
  if (at.mech?.blocked.some((b) => b.field === k && !b.on)) return [];
  const only = { ...s, props: { [k]: s.props[k]! }, label, first };
  return rows(at, path, only, () => false, id(at, ['+', ...path, k])).flat();
}

/** An object's Add…: it opens or closes one list, Fields then Mechanics, each headed at the root. */
export function adds(at: At, path: Step[], s: Props, shown: (k: string) => boolean) {
  const menu = id(at, [...path, '+']);
  const [fields, mechanics] = rows(at, path, s, shown, menu);
  if (!fields.length && !mechanics.length) return [];
  const head = act(WORDS.add, () => toggle(menu), opened.has(menu), `add ${menu}`);
  if (!opened.has(menu)) return [side(path, head)];
  const group = (title: string, rows: readonly ReactElement[]) =>
    at.mech && rows.length
      ? [
          <Text key={`${title} ${menu}`} style={LABEL} accessibilityRole="header">
            {title}
          </Text>,
          ...rows,
        ]
      : rows; // a nested Add… has fields only: no heading
  return [head, ...group(WORDS.fields, fields), ...group(WORDS.mechanics, mechanics)].map((row) =>
    side(path, row),
  ); // each row keeps the sheet's sides
}
