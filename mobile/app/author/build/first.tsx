// Some of a file's fields, drawn on its own page as its All settings sheet draws them (generic.tsx): a room's, person's or
// item's first ones, one of its parts, and one field at any depth (a quest's journal entry).
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { branchOf, definitionOf } from '../../../../kernel/ts/play/card.ts';
import { shapeOf, type Shape } from '../../../../kernel/ts/play/generic.ts';
import { block, field, LABEL } from './form.tsx';
import { id, type At, type Obj, type Step } from './formwrite.ts';
import { reveals } from './reveal.ts';
import { atOf, load, missed } from './generic.tsx'; // a cycle: read at render time only
import { known } from './known.ts';
import { headed } from './sentence.tsx';

export type Form = { at: At; doc: Obj; props: Record<string, Obj>; need: string[] };
/** `file` read, its form's state writing a text key's words where they stand; undefined while it is read, none for
 * one that cannot be, or whose fields are not its own (an area bundle). */
export function formOf(file: string, spot = ''): Form | null | undefined {
  const g = load(file);
  const text = load('text.json');
  if ((!g && !missed.has(file)) || (!text && !missed.has('text.json'))) return undefined;
  const { abstract, ...given } = (g?.doc ?? {}) as Obj;
  // a pattern's fields are its kind's, none needed: the compile never reads one alone (cartridge.md `abstract`)
  const pattern = abstract === true;
  const def = g?.defs[definitionOf(g.defs, g.kind, pattern ? given : g.doc)];
  const props = def?.properties as Record<string, Obj> | undefined;
  if (!g || !props) return null;
  const need = pattern ? [] : ((def?.required ?? []) as string[]);
  // `abstract` and `extends`, which a kind's own fields leave out
  const [whole] = shapeOf(g.root, g.doc, g.defs);
  const all = whole.as === 'object' ? { ...whole.props, ...props } : props;
  return { at: { ...atOf(file, g), spot }, doc: g.doc as Obj, props: all, need };
}

/** A Room, Person or Item sheet's first fields (audit F4.1): its file's name and description, as its
 * All settings sheet draws them; none when they are not its own (an area bundle) or it cannot be read. Undefined
 * while it is read: the sheet draws no rows yet, as the fields would push them from under a finger (loka-4ndk5).
 * A file that extends another shows only those it writes: an absent one is its parent's. `fields`: those of
 * one of its parts instead (parts.ts); `empty` are drawn though it has none (a condition: `Always`); `open`: the part, drawn unfolded. A text key shows its words, written in text.json. */
/** Whether a field with nothing written is drawn: asked for, or added and still to be filled. */
const shown = (at: At, k: string, empty: string[]) =>
  empty.includes(k) || reveals().includes(id(at, [k]));
function firstFields(
  file: string,
  fields = ['name', 'description'],
  spot = '',
  empty = [''],
  open = '',
) {
  const f = formOf(file, spot);
  if (!f) return f === null ? [] : undefined;
  const { doc, props, need } = f;
  const at = open ? { ...f.at, open } : f.at;
  return fields
    .filter((k) => Object.hasOwn(props, k))
    .filter((k) => Object.hasOwn(doc, k) || need.includes(k) || shown(at, k, empty))
    .map((k) =>
      (at.claim?.(k) ?? block)(
        at,
        [k],
        props[k],
        doc[k],
        !need.includes(k) && (doc[k] !== undefined || reveals().includes(id(at, [k]))),
      ),
    );
}
known.first = firstFields;

/** The one field of `f` at `path`, however deep; nothing where the file has none. `as`: `bare`, without its name, which
 * its place on the page says; `open`, never folded. */
export function deep(
  { at, doc, props, need: root }: Form,
  path: Step[],
  as?: 'bare' | 'open',
): ReactNode {
  let node: Obj | undefined = { type: 'object', properties: props, required: root };
  let value: unknown = doc;
  let need = false;
  for (const k of path) {
    let s: Shape = shapeOf(node, value, at.defs, [])[0];
    if (s.as === 'union')
      [s] = shapeOf(s.branches[branchOf(s.branches, value)], value, at.defs, []);
    if (s.as !== 'object' || !Object.hasOwn(Object(value), k)) return null;
    need = s.required.includes(String(k));
    [node, value] = [s.props[k] ?? s.each, (value as Obj)[k]];
  }
  if (as === 'bare') return field(at, path, node, value);
  const name = headed(at, path, shapeOf(node, value, at.defs, [])[0], value).name;
  const head = as && <Text style={LABEL}>{name}</Text>;
  return block({ ...at, alone: path.length }, path, node, value, !need, undefined, head);
}
