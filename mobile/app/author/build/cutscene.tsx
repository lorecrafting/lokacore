// A cutscene's own page in Build (loka-mgcff.7; the mock-up, docs/design/build-quiet.html): its pages, turned as the player
// turns them, whose pencil opens them all to be written (cutpages.tsx); then a sentence for when it plays and what follows;
// then, shut, its other fields and the engine's. A dream and a pattern are the same page.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { branchOf } from '../../../../kernel/ts/play/card.ts';
import { shapeOf } from '../../../../kernel/ts/play/generic.ts';
import type { On } from '../../../../kernel/ts/play/scene_trigger.ts';
import {
  addStep,
  cutPages,
  drawPages,
  grows,
  stage,
  stepPages,
  WORDS as PAGES,
  type Page,
} from './cutpages.tsx';
import { space } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { nameOf } from './captions.ts';
import type { Piece } from './itemsaid.ts';
import * as quiet from './quiet.tsx';
import { keyOf, sentence } from './saidline.tsx';
import { openTray } from './tray.ts';
import { lost } from './cutdrafts.tsx';
import { aiming } from './fieldstyle.ts';
import { block, field, side, WORDS as FORM } from './form.tsx';
import {
  aim,
  drafts,
  drop,
  id,
  opened,
  toggle,
  type At,
  type Obj,
  type Step,
} from './formwrite.ts';
import { note } from './note.tsx';
import { row } from './roomedit.tsx';
import { picker } from './rules.tsx';
import { act, rare } from './sheet.tsx';
import { known } from './known.ts';
import { dreams, plays, playsWhen, triggers, unused } from './trigger.tsx';

export const WORDS = {
  said: 'Edit when it plays',
  pages: 'Edit the pages',
  parent: 'Its pages are written in the cutscene it extends.',
  twice:
    'Its pages are written twice: here and in its .cut file. The world does not build until one is gone.',
  cut: "Keep the .cut file's",
  advanced: 'Advanced',
};
const OWN = ['control', 'on', 'steps']; // drawn by this sheet, not the form's
type Props = Record<string, Obj>;
type Told = Obj & { type?: string };

/** What it does once it has played. */
function follows(end: Obj, name: (kind: string, v: unknown) => string) {
  const facts = ((end.assign ?? []) as Obj[]).map(
    (a) => `${name('fact', a.fact)} becomes ${String(a.value)}`,
  );
  const kind = ['story_point', 'quest'].find((k) => end[k] !== undefined);
  return [...facts, ...(kind ? [plays({ [kind]: end[kind], outcome: end.outcome } as On)] : [])];
}
/** When it plays, what follows and how it looks. */
function said(doc: Obj, when: boolean): Piece[][] {
  const v = (text: string, p: string): Piece => ({ path: [p], text });
  const on = (doc.on ?? {}) as On;
  const set = Object.keys(on).length > 0;
  const after = doc.on_end ? follows(doc.on_end as Obj, nameOf) : [];
  return [
    ...(when && set ? [['It plays once, when ', v(plays(on), 'on'), '. The player cannot skip it.']] : []),
    ...(when && !set ? [['It does not play yet: ', v('pick when', 'on'), '.']] : []),
    ...(doc.on_end ? [['Then ', v(after.join(' and ') || '…', 'on_end'), '.']] : []),
    ...(doc.treatment ? [['It is drawn as a ', v(String(doc.treatment), 'treatment'), '.']] : []),
  ]; // prettier-ignore
}
const SAID = ['on_end', 'treatment']; // by its sentence, once it has them
/** Whether a Checks refusal points at field `f` of `at`'s file, or under it. */
const aimed = (at: At, f: string) => aim.key.startsWith(id(at, [f]).slice(0, -1));
const without = (o: Obj, ks: string[]) =>
  Object.fromEntries(Object.entries(o).filter(([k]) => !ks.includes(k)));

/** Cutscene `file`'s page, `drop` its Delete; undefined for a file that is none. */
export function cutscene(at: At, root: Obj, doc: Obj, file: string, drop: ReactNode): ReactNode {
  const { abstract: _, ...whole } = doc; // a pattern's own schema holds nothing else (generic.tsx rootOf)
  const [s, seen] = shapeOf(root, whole, at.defs, at.seen);
  if (s.as !== 'union') return undefined;
  // a pattern, or one that extends another, may leave its kind out: a bed makes it a dream
  const kindless = !Object.hasOwn(doc, 'control');
  const branch = s.branches[kindless ? Number(dreams(doc)) : branchOf(s.branches, doc)] ?? {};
  const inner = { ...at, seen };
  const when = (kindless || playsWhen(doc)) && !!known.story?.triggers; // triggers() reads them
  const cut = cutPages(cutOf(file));
  const props = (branch.properties ?? {}) as Props;
  return [
    pages(inner, props, doc, file, cut),
    when || SAID.some((k) => doc[k]) ? sentences(inner, branch, doc, when) : null,
    rest(inner, s.branches, branch, doc, when && !dreams(doc), cut === null, drop), // a dream's credit, quest
  ];
}
/** When it plays and what follows, each value over what it may be. */
function sentences(at: At, branch: Obj, doc: Obj, when: boolean) {
  const [props, need] = [branch.properties as Props, (branch.required ?? []) as string[]];
  const pick = ([k]: Step[]) =>
    k === 'on'
      ? triggers(at, ['on'], doc.on as On, doc.on_end)
      : block({ ...at, open: String(k) }, [k!], props[k!], doc[k!], !need.includes(String(k)));
  const asked = aim.due && ['on', ...SAID].find((k) => aimed(at, k) && (k !== 'on' || when));
  if (asked) opened.add(keyOf(at.file, ['is', '', asked]));
  const gone = when && unused(at, doc.on as On);
  return [
    sentence({ file: at.file }, said(doc, when), WORDS.said, ['is'], pick).line,
    gone && side([], <View key="gone">{note(gone)}</View>),
  ];
}
/** The end of the page, shut: its fields that no sentence says, then the engine's and Delete. */
function rest(
  at: At,
  all: Obj[],
  branch: Obj,
  doc: Obj,
  owned: boolean,
  free: boolean,
  drop: ReactNode,
) {
  const props = (branch.properties ?? {}) as Props;
  const over = [...OWN, ...SAID.filter((k) => doc[k])];
  const key = `${at.file} rest`;
  const mine = Object.keys({ ...props, control: 1 }).filter(
    (k) => ![...over, 'steps'].includes(k) || k === 'control' || (k === 'on' && !owned),
  );
  if (aim.due && mine.some((k) => aimed(at, k))) opened.add(key);
  const need = ((branch.required ?? []) as string[]).filter((f) => !over.includes(f));
  const body = () => [
    field(
      at,
      [],
      { ...branch, properties: without(props, over), required: need },
      without(doc, over),
    ),
    advanced(at, all, props, doc, owned, free),
    drop,
  ];
  return quiet.foot(undefined, { open: opened.has(key), turn: () => toggle(key), body });
}

/** Its pages: one at a time as the player reads them, or, its pencil pressed or words still to write, all to be written. */
function pages(at: At, props: Props, doc: Obj, file: string, cut: ReturnType<typeof cutPages>) {
  const steps = doc.steps as Told[] | undefined;
  if (steps === undefined && cut === undefined) return null; // unread: whose the pages are is not known yet
  const own = steps !== undefined || !cut;
  const theirs = doc.extends !== undefined && steps === undefined; // a first page here would replace them all
  const all = own ? stepPages(at, props.steps ?? {}, steps ?? []) : cut!;
  if (!all.length && theirs) return side([], <View key="parent">{note(WORDS.parent)}</View>);
  const question = steps?.find((x) => x?.type === 'choice');
  const asks = question && asked(at, question);
  const key = keyOf(file, ['pages']);
  const said = all.map((p) => p.words);
  // then open till its pencil shuts it, as words are written where they stand
  if (!all.length || blank(said, asks) || unsaved(file) || (aim.due && aimed(at, 'steps')))
    opened.add(key);
  const open = opened.has(key);
  return quiet.line(WORDS.pages, open, () => openTray(open ? undefined : key), [
    steps && cut && (
      <View key="twice">
        {note(WORDS.twice)}
        {act(WORDS.cut, () => drop(at, ['steps'], steps), undefined, 'keep the cut')}
      </View>
    ),
    open ? writing(at, props, doc, all, own) : stage(file, said, asks),
  ]);
}
/** Whether any of its words are still to write; '' is a text key's while text.json is read. */
const blank = (said: string[], asks?: ReturnType<typeof asked>) =>
  [...said, ...(asks ? [asks.prompt, ...asks.answers.flatMap(Object.values)] : [])].some(unwritten);
/** Whether words typed in a page of cutscene `file` are not saved: their box stays, and so do those that lost their page. */
const unsaved = (file: string) =>
  [...drafts.keys()].some(
    (k) => k.startsWith(`${file}:["steps"`) || k.startsWith(`${cutOf(file)} page `),
  );
const cutOf = (file: string) => file.replace(/\.json$/, '.cut');
/** Every page in its box, `own` file's or its .cut's. */
function writing(at: At, props: Props, doc: Obj, all: Page[], own: boolean) {
  const steps = doc.steps as Told[] | undefined;
  const asks = (steps ?? []).findIndex((x) => x?.type === 'choice');
  const more = own ? grows(steps) && !dreams(doc) && (() => addStep(at, steps)) : all.at(-1)?.more;
  return (
    <View key="writing" style={OUT}>
      {drawPages(all)}
      {lost(cutOf(at.file))}
      {!own && <View style={INSET}>{note(PAGES.blank)}</View>}
      {asks >= 0 && choice(at, props, asks, steps![asks]!)}
      <View style={row}>{more ? act(PAGES.add, more, undefined, 'add a page') : null}</View>
    </View>
  );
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

/** Advanced, folded: the cutscene's kind (modal, presentation only), its raw steps (none yet: only with no `.cut`, `free`) and,
 * unless Plays when owns all of it (`owned`), its raw `on`; open while a Checks refusal points inside it (aimAt opens only path folds). */
function advanced(at: At, branches: Obj[], props: Props, doc: Obj, owned: boolean, free: boolean) {
  const key = id(at, ['+advanced']);
  const steps = Object.hasOwn(doc, 'steps');
  const open = opened.has(key) || aimed(at, 'control') || (!owned && aimed(at, 'on'));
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
          steps || free ? block(at, ['steps'], props.steps, doc.steps, steps) : null,
          owned ? null : block(at, ['on'], props.on, doc.on, false),
        ]
      : []),
  ];
}
const INSET = { paddingHorizontal: space.md } as const; // mutate-skip: layout
const OUT = { marginHorizontal: -space.md } as const; // mutate-skip: layout
