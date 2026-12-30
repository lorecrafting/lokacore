// size: allow 310, the pages of both kinds of file, their acts and their stage read one another
// A cutscene's pages on its own sheet (docs/system/book-ui.md, A cutscene's own page): one under another,
// each typed where it stands, with its acts behind its number; and the stage, which turns them as the player will. They are a `.cut` file's, or the `narrate` steps of the cutscene's own file.
import type { ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import { branchOf } from '../../../../kernel/ts/play/card.ts';
import { moved, shapeOf } from '../../../../kernel/ts/play/generic.ts';
import { blocks, cut, type Op } from '../../../../kernel/ts/play/scene_structure.ts';
import { space } from '../../book/tokens.ts';
import { unwritten, withBreaks } from '../prose_rules.ts';
import { ink } from './build.ts';
import { spoken } from './fieldstyle.ts';
import { field, INPUT, LABEL } from './form.tsx';
import { BUSY, drafts, focusing, id, keep, nameStep, opened, ops, sent, still, written, wrote, type At, type Obj } from './formwrite.ts'; // prettier-ignore
import { known } from './known.ts';
import { namePage, sending, strays, take, went } from './cutdrafts.tsx';
import { newStep } from './newstep.ts';
import { ed, io, leaving, refused, row, run, runNew, tell } from './roomedit.tsx';
import * as quiet from './quiet.tsx';
import { landing, line, restructured, source, wrap, type Src } from './scene.tsx';
import { face } from './act.tsx';
import { act, greyed, main } from './sheet.tsx';
import { asks, conflicts, turn } from './theirs.tsx';

export const WORDS = {
  page: (n: number) => `Page ${n}`,
  add: 'Add a page',
  after: 'Add a page after',
  up: 'Move up',
  down: 'Move down',
  join: 'Join with the next',
  remove: 'Remove',
  only: 'a cutscene needs a page',
  noUp: 'no page above',
  noDown: 'no page below',
  blank: 'An empty line starts a new page.',
  unwritten: 'Unwritten',
  next: 'Continue',
  again: 'Play again',
  unsaved:
    'Some words are not saved yet. Click into their page, then out, to save them, or discard them.',
  several: 'That page is several pages now. Choose again.',
  changed: 'The pages changed since they were read. Choose again.',
};
/** A page: `key` its row's, `words` as written, `box` where they are typed, `acts` the refusal and press of each. */
export type Page = {
  key: string;
  words: string;
  box: ReactNode;
  acts: ReactNode[];
  keys: Record<string, () => void>;
  more?: () => void; // adds a page after it
};
const firsts = (ls: string[]) => blocks(ls).map(([first]) => first);
/** An act on the pages, `go`: after the words the press just left are written, and not while any (`held`) are unwritten,
 * which an act would put on another page. One that `adds` a page: what is typed from the press on is for it. */
async function onPages(held: () => boolean, adds: boolean, go: () => Promise<unknown>) {
  if (adds) return void runNew(async () => (held() ? WORDS.unsaved : go()));
  const last = leaving(); // a press on an act takes the cursor out of a box, which writes it
  if (last) await last;
  if (held()) return void ((last && refused()) || tell(WORDS.unsaved)); // just refused: that says why
  await run(go);
}

const pagesOf = (all: string[]) => blocks(all).filter(([first]) => all[first]!.trim() !== '---'); // the end mark is the file's, not the author's
/** The box of the page that holds the `nth` line still to write of `file`, counted from the end; none until it is drawn. */
export function unwrittenBox(file: string, nth: number) {
  const all = source(file)?.bytes.split('\n') ?? [];
  const at = all.flatMap((l, n) => (unwritten(l) ? [n] : [])).at(-nth);
  return at === undefined
    ? undefined
    : take(file)[pagesOf(all).findIndex(([a, b]) => a <= at && at <= b)];
}
/** A `.cut` file's pages; none for no such file, undefined while it is read. */
export function cutPages(file: string): Page[] | null | undefined {
  const s = source(file);
  if (!s) return s;
  const all = s.bytes.split('\n');
  const its = pagesOf(all);
  const said = its.map(([a, b]) => all.slice(a, b + 1).map((l) => l.trim()).join('\n')); // prettier-ignore
  const keys = take(file, s.sha256, said);
  const held = () => strays(file, []).length > 0; // any draft of the file, in a box or in none
  return its.map(([first], i) => {
    const does = (op: (n: number) => Op, last = false) =>
      acting(file, s, [first, i], held, op, last);
    const add = does((n) => ({ add: { after: n, kind: 'page' } }), true);
    const up = does((n) => ({ move: n, by: -1 }));
    const down = does((n) => ({ move: n, by: 1 }));
    const draw = (label: string, { why, go }: typeof add) =>
      why === undefined ? act(label, go) : greyed(label, why, label);
    return {
      ...{ key: `${file}:${first + 1}`, words: said[i]!, box: typed(file, s, first + 1, i, said[i]!, keys[i]!) }, // prettier-ignore
      acts: [
        draw(WORDS.after, add),
        draw(WORDS.up, up),
        draw(WORDS.down, down),
        draw(
          WORDS.join,
          does((n) => ({ join: n })),
        ),
        draw(
          WORDS.remove,
          does((n) => ({ remove: n })),
        ),
      ],
      keys: { ArrowUp: up.press, ArrowDown: down.press },
      more: add.press,
    };
  });
}
/** What act `op` (of the page's first line) does to page `i`, drawn from line `first` of `s`: why it cannot, a press, and
 * what Alt with an arrow does. `last`: of a page its words split, it is for the last piece; any other act asks which. */
function acting(
  file: string,
  s: Src,
  [first, i]: [number, number],
  held: () => boolean,
  op: (n: number) => Op,
  last: boolean,
) {
  const no = cut(s.bytes, op(first + 1));
  const why = 'refused' in no ? no.refused : undefined;
  const go = () =>
    void onPages(held, last, async () => {
      const now = await io.source(file); // with the words just written
      const [was, are] = [s, now].map((x) => firsts(x.bytes.split('\n')));
      const at = place(file, [s, now], i, are!.length - was!.length);
      if (!at) return WORDS.changed;
      if (at[0] !== at[1] && !last) return WORDS.several;
      const its = op(are![at[1]!]! + 1);
      const done = cut(now.bytes, its);
      if ('refused' in done) return done.refused;
      if (!last) return restructured(file, now, its, done.after, firsts);
      const add = { file, was: now.sha256, op: its, carry: [] };
      await landing(file, undefined, undefined, () => ed.call('restructure', add));
      namePage(file, at[1]! + 1);
    });
  return { why, go, press: () => (why === undefined ? go() : tell(why)) };
}
let left: { file: string; was: string; i: number } | undefined; // the page typed last, and the bytes it was drawn from
/** Where page `i` as drawn from `s` stands in `now`, `grew` pages longer: its first and last place, as typed words may have
 * split it; none when more than the words typed last changed the file. */
function place(file: string, [s, now]: [Src, Src], i: number, grew: number) {
  if (now.sha256 === s.sha256) return [i, i];
  if (left?.file !== file || left.was !== s.sha256) return undefined;
  return i < left.i ? [i, i] : i > left.i ? [i + grew, i + grew] : [i, i + grew];
}
/** The box a `.cut` page's words are typed in, written as the author leaves it. */
function typed(file: string, s: Src, n: number, i: number, words: string, key: string) {
  const shown = unwritten(words) ? '' : words;
  const write = () => {
    if (conflicts(key, key, shown)) return known.redraw(); // kept, and asked below
    const t = drafts.get(key);
    drafts.delete(key);
    const said = t === undefined ? shown : withBreaks(t);
    if (said === shown) return;
    left = { file, was: s.sha256, i };
    sending.set(key, key);
    const op: Op = { reword: { line: n, words: said } };
    void run(() => ed.call('restructure', { file, was: s.sha256, op, carry: [] }), BUSY).then(
      (ok) => {
        const now = sending.get(key) ?? key;
        sending.delete(key);
        if (ok) (went(file, s.sha256, i, words, said), wrote(key));
        else keep(now, t!, now, shown); // not written: leaving it again writes it
      },
    );
  };
  return [
    <TextInput
      key={`${key} ${still(key, shown)} ${turn(key)}`}
      accessibilityLabel={WORDS.page(i + 1)}
      defaultValue={drafts.get(key) ?? shown}
      placeholder={WORDS.unwritten}
      placeholderTextColor={ink('dim')}
      {...spoken(INPUT, false)}
      onChangeText={(t) => void drafts.set(key, t)}
      {...focusing(key, write, shown ? {} : { first: '' })}
    />,
    asks(key, key, shown, write),
  ];
}

type Told = Obj & { type?: string };
const NEW: Told = { type: 'narrate', text: { prose: '~' } };
const END: Told[] = [{ type: 'await_ack' }, { type: 'end' }];
/** The steps of a cutscene that takes over the screen: its pages, a wait for Continue, its end (scenes.ex). */
const plainly = (steps: Told[]) =>
  steps.map((s) => s?.type).join(' ').replace(/^(narrate )+/, '') === 'await_ack end'; // prettier-ignore

/** Whether `now` is the `steps` drawn, but for the words of the pages written since they were. */
const same = (at: At, now: Told[] = [], steps: Told[]) =>
  now.length === steps.length &&
  steps.every((s, i) => {
    const own = written(id(at, ['steps', i, 'text']));
    return JSON.stringify(own ? { ...now[i], text: s.text } : now[i]) === JSON.stringify(s);
  });
/** Writes what `edit` makes of the file's steps as they stand now, its page `from` landing at `to` (`landing`), or a new one
 * there: never the list as drawn, whose words may be older. Refused when they are not the `steps` drawn, but for the words
 * just typed. */
const toSteps = (
  at: At,
  steps: Told[],
  from: number | undefined,
  to: number | undefined,
  edit: (now: Told[]) => Told[],
) => {
  const adds = from === undefined && to !== undefined;
  void onPages(
    () => [...drafts.keys()].some((k) => k.startsWith(id(at, ['steps']).slice(0, -1))),
    adds,
    async () => {
      const { bytes, sha256 } = await io.source(at.file);
      const now = (JSON.parse(bytes) as { steps?: Told[] }).steps;
      if (!same(at, now, steps)) return WORDS.changed;
      const o = ops(['steps'], edit(now!));
      const why = await landing(at.file, from, adds ? undefined : to, () => sent({ ...at, was: sha256 }, o)); // prettier-ignore
      return adds ? (why ?? nameStep(at.file, ['steps', to, 'text'])) : why;
    },
  );
};
/** The pages among `steps`, the cutscene's own file's (`node` their schema). Only a plain one's may be added, moved or
 * removed: a dream has exactly three. */
export function stepPages(at: At, node: Obj, steps: Told[]): Page[] {
  const [list, seen] = shapeOf(node, steps, at.defs, at.seen);
  const free = plainly(steps);
  const places = steps.flatMap((s, i) => (s?.type === 'narrate' ? [i] : []));
  const go = (i: number, to: number) => () =>
    toSteps(at, steps, i, to, (now) => moved(now, i, to) as Told[]);
  return places.map((i, n) => {
    const step = steps[i]!;
    const [u, inner] =
      list.as === 'array' ? shapeOf(list.items, step, at.defs, seen) : [list, seen];
    const branch = u.as === 'union' ? u.branches[branchOf(u.branches, step)] : undefined;
    const text = (branch?.properties as Record<string, Obj> | undefined)?.text;
    const said = step.text as string | { prose?: string };
    const words = typeof said === 'string' ? (at.words?.(said)?.words ?? '') : (said?.prose ?? '');
    const key = `${at.file}:${i}`;
    const [up, down] = [n > 0, n < places.length - 1];
    const may = (label: string, why: string | false, run: () => void) =>
      why ? greyed(label, why, `${label} ${key}`) : act(label, run, undefined, `${label} ${key}`);
    return {
      ...{ key, words, box: field({ ...at, seen: inner }, ['steps', i, 'text'], text, step.text) },
      acts: free
        ? [
            may(WORDS.after, false, () => toSteps(at, steps, undefined, i + 1, (now) => now.toSpliced(i + 1, 0, NEW))), // prettier-ignore
            may(WORDS.up, !up && WORDS.noUp, go(i, i - 1)),
            may(WORDS.down, !down && WORDS.noDown, go(i, i + 1)),
            may(WORDS.remove, places.length === 1 && WORDS.only, () => toSteps(at, steps, undefined, undefined, (now) => now.toSpliced(i, 1))), // prettier-ignore
          ]
        : [],
      keys: free
        ? { ...(up && { ArrowUp: go(i, i - 1) }), ...(down && { ArrowDown: go(i, i + 1) }) }
        : {},
    };
  });
}
/** Writes a page at the end of a plain cutscene's `steps`, or its first. */
export const addStep = (at: At, steps?: Told[]) =>
  steps?.length
    ? toSteps(at, steps, undefined, steps.length - END.length, (now): Told[] => now.toSpliced(-END.length, 0, NEW)) // prettier-ignore
    : void newStep(at, ['steps', 0, 'text'], ops(['steps'], [NEW, ...END]));
/** Whether a page may be added to `steps`. */
export const grows = (steps: Told[] = []) => !steps.length || plainly(steps);

/** `pages` one under another: each number opens what can be done to it; Alt with an arrow moves it. */
export const drawPages = (pages: Page[]) =>
  pages.map((p, i) => (
    <View key={p.key}>
      {p.acts.length ? (
        line(p.key, WORDS.page(i + 1), p.keys, 0, face('plain'))
      ) : (
        <Text style={{ ...LABEL, paddingHorizontal: space.md }}>{WORDS.page(i + 1)}</Text>
      )}
      {opened.has(p.key) && p.acts.length ? wrap(1, p.acts) : null}
      <View style={{ paddingHorizontal: space.md /* mutate-skip: layout */ }}>{p.box}</View>
    </View>
  ));

/** Where the pages of a file stand as they are turned: how far, and the answer picked. Never kept, never in the playtest. */
let showing: { file: string; at: number; picked?: number } | undefined;
const closed = (el: unknown) => void (el || (showing = undefined)); // its sheet closed: opened again, it is at its first page
type Ask = { prompt: string; answers: { label: string; text: string }[] };
/** `file`'s pages, one at a time as the player reads them: Continue turns one, and after the last it plays again. */
export function stage(file: string, pages: string[], ask?: Ask) {
  const show = (next: Omit<NonNullable<typeof showing>, 'file'>) => () => (
    (showing = { file, ...next }),
    known.redraw()
  );
  const now = showing?.file === file ? showing : { at: 0, picked: undefined };
  const at = Math.min(now.at, pages.length - (ask ? 0 : 1)); // a page of it may be gone meanwhile
  const asking = at >= pages.length;
  const answer = asking && now.picked !== undefined ? ask!.answers[now.picked] : undefined;
  const words = answer ? answer.text : asking ? ask!.prompt : pages[at]!;
  const last = answer || (at === pages.length - 1 && !ask);
  const said = (w: string) => (unwritten(w) ? WORDS.unwritten : w);
  return (
    <View key="stage" ref={closed}>
      {quiet.words(said(words))}
      <View style={{ ...row, paddingHorizontal: 0 }}>
        {asking && !answer
          ? ask!.answers.map((a, i) =>
              act(said(a.label), show({ at, picked: i }), undefined, `answer ${i}`),
            )
          : main(last ? WORDS.again : WORDS.next, show({ at: last ? 0 : at + 1 }), 'turn')}
      </View>
      {pages.length > 1 && quiet.dots(pages.length, at, WORDS.page, (n) => show({ at: n })())}
    </View>
  );
}
