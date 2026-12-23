// A cutscene's pages on its own sheet (docs/design/build-open-page.md, The editors: Cutscene; slice 12): one under another,
// each as the player reads it, typed where it stands, with its acts behind its number; and Preview, which turns them as
// the player will. They are a `.cut` file's, or the `narrate` steps of the cutscene's own file.
import type { ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import { branchOf } from '../../../../kernel/ts/play/card.ts';
import { moved, shapeOf } from '../../../../kernel/ts/play/generic.ts';
import { blocks, cut, type Op } from '../../../../kernel/ts/play/scene_structure.ts';
import { space, type } from '../../book/tokens.ts';
import { unwritten, withBreaks } from '../prose_rules.ts';
import { ink } from './build.ts';
import { spoken } from './fieldstyle.ts';
import { field, INPUT, LABEL } from './form.tsx';
import { BUSY, drafts, focusing, id, keep, opened, set, still, wrote, type At, type Obj } from './formwrite.ts'; // prettier-ignore
import { known } from './known.ts';
import { note } from './note.tsx';
import { ed, row, run } from './roomedit.tsx';
import { acts, line, source, wrap, type Src } from './scene.tsx';
import { face } from './act.tsx';
import { act, greyed, main } from './sheet.tsx';

export const WORDS = {
  page: (n: number) => `Page ${n}`,
  of: (n: number, all: number) => `Page ${n} of ${all}`,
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
  preview: 'Preview',
  stop: 'Stop preview',
  next: 'Continue',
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

/** A `.cut` file's pages; none for no such file, undefined while it is read. */
export function cutPages(file: string): Page[] | null | undefined {
  const s = source(file);
  if (!s) return s;
  const all = s.bytes.split('\n');
  return blocks(all)
    .filter(([first]) => all[first]!.trim() !== '---') // the end mark is the file's, not the author's
    .map(([first, last], i) => {
      const n = first + 1;
      const { press, draw } = acts(file, s, (op) => cut(s.bytes, op), firsts);
      const [up, down]: Op[] = [
        { move: n, by: -1 },
        { move: n, by: 1 },
      ];
      const its: [string, Op][] = [
        [WORDS.after, { add: { after: n, kind: 'page' } }],
        [WORDS.up, up!],
        [WORDS.down, down!],
        [WORDS.join, { join: n }],
        [WORDS.remove, { remove: n }],
      ];
      const words = all.slice(first, last + 1).map((l) => l.trim()).join('\n'); // prettier-ignore
      return {
        ...{ key: `${file}:${n}`, words, box: typed(file, s, n, i, words) },
        acts: its.map(draw),
        keys: { ArrowUp: press(up!), ArrowDown: press(down!) },
        more: press({ add: { after: n, kind: 'page' } }),
      };
    });
}
/** The box a `.cut` page's words are typed in, written as the author leaves it; its draft is kept under its place. */
function typed(file: string, s: Src, n: number, i: number, words: string) {
  const key = `${file} page ${i}`;
  const shown = unwritten(words) ? '' : words;
  const write = () => {
    const t = drafts.get(key);
    drafts.delete(key);
    const said = t === undefined ? shown : withBreaks(t);
    if (said === shown) return;
    const op: Op = { reword: { line: n, words: said } };
    void run(() => ed.call('restructure', { file, was: s.sha256, op, carry: [] }), BUSY).then(
      (ok) => (ok ? wrote(key) : keep(key, t!)),
    ); // not written: leaving it again writes it
  };
  return (
    <TextInput
      key={`${key} ${still(key, shown)}`}
      accessibilityLabel={WORDS.page(i + 1)}
      defaultValue={drafts.get(key) ?? shown}
      placeholder={WORDS.unwritten}
      placeholderTextColor={ink('dim')}
      {...spoken(INPUT, false)}
      onChangeText={(t) => void drafts.set(key, t)}
      {...focusing(key, write)}
    />
  );
}

type Told = Obj & { type?: string };
const NEW: Told = { type: 'narrate', text: { prose: '~' } };
const END: Told[] = [{ type: 'await_ack' }, { type: 'end' }];
/** The steps of a cutscene that takes over the screen: its pages, a wait for Continue, its end (scenes.ex). */
const plainly = (steps: Told[]) =>
  steps.map((s) => s?.type).join(' ').replace(/^(narrate )+/, '') === 'await_ack end'; // prettier-ignore

/** The pages among `steps`, the cutscene's own file's (`node` their schema). Only a plain one's may be added, moved or
 * removed: a dream has exactly three. */
export function stepPages(at: At, node: Obj, steps: Told[]): Page[] {
  const [list, seen] = shapeOf(node, steps, at.defs, at.seen);
  const free = plainly(steps);
  const places = steps.flatMap((s, i) => (s?.type === 'narrate' ? [i] : []));
  const go = (i: number, to: number) => () => {
    const [from, next] = [`${at.file}:${i}`, `${at.file}:${to}`];
    if (opened.delete(from)) opened.add(next); // it stays open where it lands
    void set(at, ['steps'], moved(steps, i, to))?.then(
      (ok) => ok || (opened.delete(next) && void opened.add(from)),
    );
  };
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
            may(WORDS.after, false, () => void set(at, ['steps'], steps.toSpliced(i + 1, 0, NEW))),
            may(WORDS.up, !up && WORDS.noUp, go(i, i - 1)),
            may(WORDS.down, !down && WORDS.noDown, go(i, i + 1)),
            may(WORDS.remove, places.length === 1 && WORDS.only, () => void set(at, ['steps'], steps.toSpliced(i, 1))), // prettier-ignore
          ]
        : [],
      keys: free
        ? { ...(up && { ArrowUp: go(i, i - 1) }), ...(down && { ArrowDown: go(i, i + 1) }) }
        : {},
    };
  });
}
/** Writes a page at the end of a plain cutscene's `steps`, or its first. */
export const addStep = (at: At, steps: Told[] = []) =>
  void set(at, ['steps'], plainly(steps) ? steps.toSpliced(-END.length, 0, NEW) : [NEW, ...END]);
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

/** What Preview shows: the file, how far it is, and the answer picked. Never kept, never in the playtest. */
let showing: { file: string; at: number; picked?: number } | undefined;
type Ask = { prompt: string; answers: { label: string; text: string }[] };
/** Preview's button for `file`, or, on, its page as the player reads it: Continue turns it, and after the last it ends. */
export function preview(file: string, pages: string[], ask?: Ask) {
  const show = (next: typeof showing) => () => ((showing = next), known.redraw());
  if (showing?.file !== file)
    return pages.length ? act(WORDS.preview, show({ file, at: 0 }), undefined, 'preview') : null;
  const { at, picked } = showing;
  const asking = at >= pages.length && !!ask;
  const answer = asking && picked !== undefined ? ask.answers[picked] : undefined;
  const words = answer ? answer.text : asking ? ask.prompt : pages[at];
  const last = answer || (at >= pages.length - 1 && !ask);
  const turn = last || words === undefined ? show(undefined) : show({ file, at: at + 1 });
  return (
    <View key="previewing" style={{ paddingHorizontal: space.md, gap: space.md }}>
      {asking ? null : <Text style={LABEL}>{WORDS.of(at + 1, pages.length)}</Text>}
      <Text style={{ ...type.body, color: ink('fg') }}>
        {unwritten(words ?? '~') ? WORDS.unwritten : words}
      </Text>
      <View style={{ ...row, paddingHorizontal: 0 }}>
        {asking && !answer
          ? ask.answers.map(
              (a, i) =>
              act(unwritten(a.label) ? WORDS.unwritten : a.label, show({ file, at, picked: i }), undefined, `answer ${i}`), // prettier-ignore
            )
          : main(WORDS.next, turn)}
        {act(WORDS.stop, show(undefined))}
      </View>
    </View>
  );
}
/** Whether `file` is being previewed. */
export const previewing = (file: string) => showing?.file === file;
export const blankNote = () => note(WORDS.blank);
