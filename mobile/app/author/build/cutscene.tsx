// A cutscene's own sheet in Build (docs/design/build-open-page.md, The editors: Cutscene; slice 12): when it plays, its
// pages as the player reads them (cutpages.tsx) with Preview, then what follows and its other fields, then the engine's
// under a folded Advanced: its kind, the raw `steps` and the raw `on`. A dream and a pattern are the same page.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { branchOf } from '../../../../kernel/ts/play/card.ts';
import { shapeOf } from '../../../../kernel/ts/play/generic.ts';
import type { On } from '../../../../kernel/ts/play/scene_trigger.ts';
import {
  addStep,
  blankNote,
  cutPages,
  drawPages,
  grows,
  preview,
  previewing,
  stepPages,
  WORDS as PAGES,
} from './cutpages.tsx';
import { aiming } from './fieldstyle.ts';
import { block, field, side, WORDS as FORM } from './form.tsx';
import { aim, drop, id, opened, toggle, type At, type Obj } from './formwrite.ts';
import { note } from './note.tsx';
import { row } from './roomedit.tsx';
import { textWords } from './generic.tsx'; // a cycle: read at render time only
import { picker } from './rules.tsx';
import { act, rare } from './sheet.tsx';
import { known } from './known.ts';
import { dreams, playsWhen, trigger } from './trigger.tsx';

export const WORDS = {
  once: 'It plays once, and the player cannot skip it.',
  parent: 'Its pages are written in the cutscene it extends.',
  advanced: 'Advanced',
};
const OWN = ['control', 'on', 'steps']; // drawn by this sheet, not the form's
type Props = Record<string, Obj>;
type Told = Obj & { type?: string };

/** Cutscene `file`'s sheet; undefined for a file that is none. */
export function cutscene(at: At, root: Obj, doc: Obj, file: string): ReactNode {
  const { abstract: _, ...whole } = doc; // a pattern's own schema holds nothing else (generic.tsx rootOf)
  const [s, seen] = shapeOf(root, whole, at.defs, at.seen);
  if (s.as !== 'union') return undefined;
  // a pattern, or one that extends another, may leave its kind out: a bed makes it a dream
  const kindless = !Object.hasOwn(doc, 'control');
  const branch = s.branches[kindless ? Number(dreams(doc)) : branchOf(s.branches, doc)] ?? {};
  const props = (branch.properties ?? {}) as Props;
  const raw = { ...at, seen };
  const inner = { ...raw, words: textWords }; // a text key's words, where they are read
  const plays = (kindless || playsWhen(doc)) && !!known.story?.triggers; // trigger() reads them
  const claim = (f: string) => (OWN.includes(f) ? () => null : at.claim?.(f));
  return [
    plays ? trigger(inner, ['on'], doc.on as On, doc.on_end) : null,
    plays ? side([], <View key="once">{note(WORDS.once)}</View>) : null,
    pages(inner, props, doc, file),
    field({ ...inner, claim }, [], branch, doc),
    advanced(raw, s.branches, props, doc, plays && !dreams(doc)), // a dream's credit, quest
  ];
}

/** Its pages, or Preview's one; `Add a page` where one may come. */
function pages(at: At, props: Props, doc: Obj, file: string) {
  const steps = doc.steps as Told[] | undefined;
  const cut = cutPages(file.replace(/\.json$/, '.cut'));
  if (steps === undefined && cut === undefined) return null; // unread: whose the pages are is not known yet
  const own = steps !== undefined || !cut; // its steps stand over a .cut's (scene_merge.ex)
  const all = own ? stepPages(at, props.steps ?? {}, steps ?? []) : cut!;
  const asks = (steps ?? []).findIndex((x) => x?.type === 'choice');
  const shown = preview(
    file,
    all.map((p) => p.words),
    asks < 0 ? undefined : asked(at, steps![asks]!),
  );
  if (previewing(file)) return shown;
  const last = all.at(-1);
  return [
    ...drawPages(all),
    !own ? side([], <View key="blank">{blankNote()}</View>) : null,
    !all.length && doc.extends !== undefined
      ? side([], <View key="parent">{note(WORDS.parent)}</View>)
      : null,
    asks < 0 ? null : choice(at, props, asks, steps![asks]!),
    <View key="pages" style={row}>
      {own && grows(steps) && !dreams(doc)
        ? act(PAGES.add, () => addStep(at, steps), undefined, 'add a page')
        : null}
      {!own && last ? act(PAGES.add, last.more!, undefined, 'add a page') : null}
      {shown}
    </View>,
  ];
}

const wordsAt = (at: At, v: unknown) =>
  typeof v === 'string' ? (at.words?.(v)?.words ?? '') : ((v as Obj)?.prose as string);
const asked = (at: At, step: Told) => ({
  prompt: wordsAt(at, step.prompt),
  answers: ((step.choices ?? []) as Obj[]).map((c) => ({
    label: wordsAt(at, c.label),
    text: wordsAt(at, c.text),
  })),
});
/** What a dream asks after its pages: the question, and each answer with what they read then. */
function choice(at: At, props: Props, i: number, step: Told) {
  const [list, seen] = shapeOf(props.steps, [step], at.defs, at.seen);
  const [u, inner] = list.as === 'array' ? shapeOf(list.items, step, at.defs, seen) : [list, seen];
  if (u.as !== 'union') return null;
  const hide = ['type', 'key'].map((k) => id(at, ['steps', i, k]));
  return (
    <View key="choice">
      {field(
        { ...at, seen: inner, hide },
        ['steps', i],
        u.branches[branchOf(u.branches, step)],
        step,
      )}
    </View>
  );
}

/** Advanced, folded: the cutscene's kind (modal, presentation only), its raw steps and, unless Plays when owns all of it
 * (`owned`), its raw `on`; open while a Checks refusal points inside it (aimAt opens only path folds). */
function advanced(at: At, branches: Obj[], props: Props, doc: Obj, owned: boolean) {
  const key = id(at, ['+advanced']);
  const steps = Object.hasOwn(doc, 'steps');
  const aimed = (f: string) => aim.key.startsWith(id(at, [f]).slice(0, -1)); // `<file>:["f"`, or under it
  const open = opened.has(key) || aimed('control') || aimed('steps') || (!owned && aimed('on'));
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
            {(doc.abstract || doc.extends !== undefined) && Object.hasOwn(doc, 'control')
              ? rare(
                  FORM.remove,
                  () => drop(at, ['control'], doc.control),
                  `remove ${id(at, ['control'])}`,
                )
              : null}
          </View>,
          steps ? block(at, ['steps'], props.steps, doc.steps, true) : null,
          owned ? null : block(at, ['on'], props.on, doc.on, false),
        ]
      : []),
  ];
}
