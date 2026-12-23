// A scene's definition sheet in Build (loka-hcnlh.155, audit F9.3; book-ui.md "Build: scene rows"): the
// story first. A modal scene's Plays when, its `.cut` pages, then its steps, each read as a sentence
// (`Narrate: <words>`, `Wait for Continue`) with its type behind Change; then the rest of its fields,
// and the engine's (control, the raw `on`) under a folded Advanced.
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';
import { branchOf } from '../../../../kernel/ts/play/card.ts';
import { least, moved, shapeOf } from '../../../../kernel/ts/play/generic.ts';
import { space } from '../../book/tokens.ts';
import { aiming } from './fieldstyle.ts';
import { block, field, LABEL, side, WORDS as FORM } from './form.tsx';
import { aim, drop, id, opened, set, toggle, type At, type Obj, type Step } from './formwrite.ts';
import { known } from './known.ts';
import { row } from './roomedit.tsx';
import { fixed, picker } from './rules.tsx';
import { pages } from './scene.tsx';
import { act, rare } from './sheet.tsx';
import { playsWhen, trigger } from './trigger.tsx';

export const WORDS = {
  type: {
    narrate: 'Narrate:',
    await_ack: 'Wait for Continue',
    end: 'End',
    choice: 'Choice:',
    branch: 'Show the picked option',
  } as Record<string, string>,
  change: 'Change',
  step: 'Add step',
  advanced: 'Advanced',
};
const LEAD: Record<string, string> = { narrate: 'text', choice: 'prompt' }; // the sentence's words
const ENGINE = ['control', 'on', 'steps']; // drawn by this sheet, not the form's
type Props = Record<string, Obj>;
const PAD = { ...row, paddingLeft: space.md }; // mutate-skip: layout; a step's row, inset as a block's

/** A scene file's sheet, or undefined for one this does not draw (abstract, or an `extends` partial
 * without `control`, which picks no branch): the generic form draws it (generic.tsx `body`). */
export function cutscene(at: At, root: Obj, doc: Obj, file: string) {
  const [s, seen] = shapeOf(root, doc, at.defs, at.seen);
  const i = s.as === 'union' ? branchOf(s.branches, doc) : -1;
  if (s.as !== 'union' || i < 0) return undefined;
  const props = (s.branches[i].properties ?? {}) as Props;
  const inner = { ...at, seen };
  const plays = playsWhen(doc) && !!known.story?.triggers; // trigger() reads them
  const claim = (f: string) => (ENGINE.includes(f) ? () => null : at.claim?.(f));
  const cut = pages(file.replace(/\.json$/, '.cut'), 'steps' in doc);
  const own = props.steps && (!cut || 'steps' in doc); // a `.cut` twin's pages are its steps
  return [
    plays ? trigger(inner, ['on'], doc.on as never, doc.on_end) : null,
    cut,
    own ? steps(inner, props.steps, doc.steps) : null,
    field({ ...inner, claim }, [], s.branches[i], doc),
    advanced(inner, s.branches, props, doc, plays && doc.control === 'modal'), // a dream's credit, quest
  ];
}

/** The steps, each a sentence, then Add step. */
function steps(at: At, node: Obj, value: unknown) {
  const [s, seen] = shapeOf(node, value, at.defs, at.seen);
  if (s.as !== 'array') return block(at, ['steps'], node, value, false);
  const list = Array.isArray(value) ? value : [];
  const first = least(s.items, at.defs) ?? '';
  // no `steps` yet: the first writes the list, as a path through it is refused
  const add = () =>
    Array.isArray(value) ? set(at, ['steps', list.length], first) : set(at, ['steps'], [first]);
  const key = id(at, ['steps']);
  return (
    <View key={key} {...aiming(key, {})}>
      {list.map((_, i) => step({ ...at, seen }, s.items, list, i))}
      {side([], act(WORDS.step, add, undefined, `step ${key}`))}
    </View>
  );
}

/** One step: its sentence (a narrate's words typed in it), Change, Remove, Move up and Copy, Change's
 * picks when open, then its other fields; a step of no known type is the form's block. */
function step(at: At, items: Obj, list: unknown[], i: number) {
  const path = ['steps', i];
  const el = list[i] as Obj;
  const [u, seen] = shapeOf(items, el, at.defs, at.seen);
  const j = u.as === 'union' ? branchOf(u.branches, el) : -1;
  if (u.as !== 'union' || j < 0) return block(at, path, items, el, true);
  const t = String(el.type);
  const lead = LEAD[t];
  const key = id(at, path);
  const change = `${key}:change`;
  const own = lead ? [id(at, [...path, lead])] : [];
  const inner = { ...at, seen, hide: [...fixed(at, path, u.branches[j]), ...own] };
  const words = (
    <Text key="h" style={LABEL}>
      {WORDS.type[t] ?? t}
    </Text>
  );
  const whole = (next: unknown[]) => set(at, ['steps'], next);
  return (
    <View key={key} {...aiming(key, {})}>
      {lead ? (
        sentence(inner, [...path, lead], u.branches[j], el[lead], words)
      ) : (
        <View style={PAD}>{words}</View>
      )}
      <View style={PAD}>
        {act(WORDS.change, () => toggle(change), opened.has(change), `change ${key}`)}
        {rare(FORM.remove, () => drop(at, path, el), `remove ${key}`)}
        {i > 0 ? act(FORM.up, () => whole(moved(list, i, i - 1)), undefined, `up ${key}`) : null}
        {act(FORM.copy, () => whole(moved(list, i)), undefined, `copy ${key}`)}
      </View>
      {opened.has(change) ? picker(at, path, u.branches, el) : null}
      {field(inner, path, u.branches[j], el)}
    </View>
  );
}

/** `Narrate: <words>` on one line: the form's block (a Checks refusal outlines it), its caption the
 * sentence's head; the field's description is the head's, not repeated under it. */
function sentence(at: At, path: Step[], branch: Obj, value: unknown, words: ReactElement) {
  const node = { ...((branch.properties as Props)[String(path.at(-1))] ?? {}), description: '' };
  return block(at, path, node, value, false, () => null, [words, field(at, path, node, value)]);
}

/** Advanced, folded: the scene's control (modal, presentation only) and, unless Plays when owns all
 * of it (a modal scene), its raw `on`; open while a Checks refusal points inside it (aimAt opens only path folds). */
function advanced(at: At, branches: Obj[], props: Props, doc: Obj, owned: boolean) {
  const key = id(at, ['+advanced']);
  const aimed = (f: string) => aim.key.startsWith(id(at, [f]).slice(0, -1)); // `<file>:["f"`, or under it
  const open = opened.has(key) || aimed('control') || (!owned && aimed('on'));
  return [
    side(
      [],
      act(WORDS.advanced, () => toggle(key), open, `fold ${key}`),
    ),
    ...(open
      ? [
          // the root's picker, as the form drew it: a switch writes the whole new branch
          <View key={`${key} control`} {...aiming(id(at, ['control']), {})}>
            {picker(at, [], branches, doc)}
          </View>,
          owned ? null : block(at, ['on'], props.on, doc.on, false),
        ]
      : []),
  ];
}
