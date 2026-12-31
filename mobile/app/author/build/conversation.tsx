// A person's conversations as a script, on a page of their own, `talking:<key>` (docs/system/book-ui.md, Conversations):
// each folds to its first words; open, its lines stand under it, each after the answer that leads to it, and one
// line at a time is drawn whole (generic.tsx `first`, choices.tsx its answers).
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import {
  firstWords,
  scripts,
  type Dialogues,
  type Line,
} from '../../../../kernel/ts/play/script.ts';
import { buildType, size, space } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { boxes } from './ahead.ts';
import { arrive, ask } from './arrive.ts';
import { ink } from './build.ts';
import { focusing, id, nameFirst, opened, remake, type At } from './formwrite.ts';
import { given } from './given.ts';
import { known } from './known.ts';
import { reveal } from './reveal.ts';
import { questsIn } from './questways.ts'; // a cycle: read at render time only
import { lost, refusal, row, run, runNew } from './roomedit.tsx';
import { talk } from './person.tsx'; // a cycle: read at render time only
import { act, sheets } from './sheet.tsx';
import { linePage, offered, play } from './talkpage.tsx'; // a cycle: read at render time only
import { compiledOf, doc, heldIn, named } from './thing.tsx'; // a cycle: read at render time only
import { leads } from './things.ts'; // a cycle: read at render time only
import { unplaced } from './unplaced.tsx';

const WORDS = {
  first: 'The first that fits is used.',
  after: (answer: string) => `after “${answer}”`,
  unwritten: 'unwritten line',
  answer: 'unwritten answer',
  always: 'always opens first',
  word: (w: string) => `opens on the word “${w}”`,
  shut: 'nothing opens it',
  quest: (name: string) => `Quest: ${name}`,
  close: 'Close',
  title: (name: string) => `Talking to ${name}`,
  add: 'Add conversation',
};
type Doc = Record<string, any>;
const FIELDS = ['policy', 'prompt', 'choices', 'keyword', 'entry', 'riddle', 'quest', 'name'];
const INNER = FIELDS.filter((f) => f !== 'entry'); // a line only an answer leads to: it opens nothing
const DIM = { ...buildType.note, color: ink('dim') };

const compiled = () => (given?.canon().dialogues ?? {}) as unknown as Dialogues;
/** Dialogue `ref`'s source: its own file, or its place in its area's one file. */
function source(ref: string): Doc | undefined {
  const [file, bundle] = [known.files[ref], known.story?.bundled?.[ref]];
  if (file) return doc(file);
  return bundle ? (doc(bundle) as Doc | undefined)?.dialogues?.[ref.split('/').at(-1)!] : undefined;
}
/** `value`'s words, a text key's or its own; '' unwritten. */
export function wordsOf(value: unknown) {
  const text = typeof value === 'string' ? doc('text.json')?.[value] : (value as Doc)?.prose;
  return typeof text === 'string' && !unwritten(text) ? firstWords(text) : '';
}
/** The first words of line `ref`; none while it has none. */
export const lineWords = (ref: string) => wordsOf(source(ref)?.prompt) || undefined;
export const lineName = (ref: string) => lineWords(ref) ?? WORDS.unwritten;

/** What the player says as answer `answer` of line `ref`; else that it is unwritten. */
export const answerWords = (ref: string, answer: string) =>
  wordsOf(source(ref)?.choices?.[answer]?.label) || WORDS.answer;

const refOfNpc = (n: Dialogues[string]['npc']) =>
  `${n.cartridge_id}@${n.cartridge_version}:${n.kind}/${n.key}`;
/** The lines of the conversations dialogue `ref` is in, itself among them. */
export function beside(ref: string): Line[] {
  const n = compiled()[ref]?.npc;
  if (!n) return [];
  const all = scripts(compiled(), refOfNpc(n));
  const lines = all.filter((s) => s.some((l) => l.ref === ref)).flat();
  return lines.filter((l, i) => lines.findIndex((x) => x.ref === l.ref) === i);
}

const OPEN = 'line '; // the open line's key among formwrite's open folds, kept over a reload with them
const SHUT = '-'; // before a line's ref: it was the last open, and was shut
/** Which of a person's lines stands open: the last opened, unless shut since; before any was, their only conversation. */
function standing(all: Line[][]) {
  const kept = [...opened].find((k) => k.startsWith(OPEN))?.slice(OPEN.length) ?? '';
  const last = kept.replace(SHUT, '');
  if (all.flat().some((l) => l.ref === last)) return kept; // no line is called by a shut one's
  return all.length === 1 ? all[0]![0]!.ref : '';
}
export function stand(ref: string) {
  for (const k of [...opened]) if (k.startsWith(OPEN)) opened.delete(k);
  opened.add(OPEN + ref);
}
// the line made last: under its Hold no compile has it yet
let coming: { ref: string; file: string; who: string } | undefined;
/** Runs `write`, which makes line `name` in the world of `beside`: it stands open, its words asked for, from before (its
 * compile's reload may come first); not made, what stood open does again. A call the reload cut has made it. */
export async function making(beside: string, name: string, write: () => Promise<unknown>) {
  const [ref, file] = [
    `${beside.slice(0, beside.indexOf(':'))}:dialogue/${name}`,
    `dialogues/${name}.json`,
  ];
  const n = compiled()[beside]?.npc;
  const who = n ? refOfNpc(n) : coming?.ref === beside ? coming.who : beside; // a line not compiled yet: its speaker
  const was = [...opened].find((k) => k.startsWith(OPEN))?.slice(OPEN.length) ?? '';
  let kept = false;
  stand(ref);
  const focus = focusing(id({ file } as At, ['prompt']), () => {});
  const guarded = async () => {
    focus.onFocus();
    await write().catch((e) => ((kept = lost(e)), Promise.reject(e))); // its file is no refusal to show (`run`)
    coming = { ref, file, who };
  };
  const made = await runNew(guarded);
  if (made || kept) return made;
  focus.onBlur();
  stand(was);
  known.redraw();
  return false;
}
/** The page of all that person `key` says. */
export const talkingTo = (key: string) => known.open(`talking:${key}`);
sheets.talking = {
  title: (key) => WORDS.title(named('npc', key)),
  body: (key) => {
    const who = compiledOf('npc', key);
    return [
      refusal(),
      who && conversations(who.ref),
      <View key="add" style={row}>
        {act(WORDS.add, () => talk(key), undefined, 'add conversation')}
      </View>,
    ];
  },
};
/** To line `ref` on that page, at `answer` when named; one in an area's file, to that file. */
export function toLine(ref: string, answer = '') {
  const npc = compiled()[ref]?.npc.key;
  const file = known.files[ref];
  if (!file || !npc) return known.open(`def:${file ?? known.story?.bundled?.[ref] ?? ''}`);
  stand(ref);
  if (answer) play(file, answer);
  talkingTo(npc);
  ask(spot(file, answer)); // the last asked for is scrolled to
}
/** To the words the player presses to open line `ref`, the cursor in their box. */
export function toName(ref: string) {
  const file = known.files[ref];
  if (file) {
    const box = id({ file } as At, ['name']);
    reveal(box, true); // a line that extends another draws only what it writes
    nameFirst(file);
    const drawn = globalThis.document && boxes().find((b) => b.dataset.box === box);
    if (drawn)
      drawn.focus(); // not made anew: what it has may be on its way to the file
    else remake(box);
  }
  (leads(ref) ?? (() => toLine(ref)))();
}
/** Whether they stand on its speaker's page: a press offers it, and it has a file of its own. */
export function hasName(ref: string) {
  const l = known.files[ref] && beside(ref).find((o) => o.ref === ref);
  return !!l && offered(compiled()[ref] as Doc, !l.from && !l.shut);
}
/** Where a press on the page asks for: a line, or an answer in it. */
export const spot = (file: string, answer: string) => `line ${file} ${answer}`;

/** The conversations of person `who` (a ref). */
export function conversations(who: string): ReactNode {
  const all = scripts(compiled(), who);
  const late =
    coming?.who === who && !(coming.ref in compiled()) && opened.has(OPEN + coming.ref) && coming;
  const now = late ? late.ref : standing(all);
  const at = all.findIndex((s) => s.some((l) => l.ref === now)); // a line two lead to: under the first
  return (
    <View
      style={{
        paddingHorizontal: space.md,
        paddingTop: space.lg,
      }} /* mutate-skip: layout, clear of the title */
    >
      {all.length > 1 ? <Text style={DIM}>{WORDS.first}</Text> : null}
      {all.map((s, i) =>
        (i === at ? s : s.slice(0, 1)).map((l) => drawn(l, l.ref === now, all.flat().length < 2)),
      )}
      {late ? <View key={late.ref}>{linePage(late.ref, late.file, true)}</View> : null}
    </View>
  );
}

/** What opens a conversation, when it is not the first that fits. */
function opens({ ref, shut }: Line) {
  const d = compiled()[ref] as unknown as { entry?: boolean; keyword?: string };
  if (shut) return WORDS.shut;
  return d.keyword ? WORDS.word(d.keyword) : d.entry && WORDS.always;
}
/** Line `l`: how it is reached, its first words, and, open, the whole of it; `alone`: they say nothing else. */
function drawn(l: Line, open: boolean, alone: boolean) {
  const { ref, from } = l;
  const answer = from && source(from.ref)?.choices?.[from.choice]?.label;
  const how = from ? WORDS.after(wordsOf(answer) || WORDS.answer) : opens(l);
  const file = known.files[ref] ?? known.story?.bundled?.[ref];
  const page =
    open && known.files[ref] ? linePage(ref, known.files[ref], !from && !l.shut) : undefined;
  const turn = () => (stand(open ? SHUT + ref : ref), known.redraw());
  return (
    <View
      key={ref}
      style={[{ paddingLeft: from ? space.lg : 0 }, open && !page && WHOLE]}
      ref={known.files[ref] ? arrive(spot(known.files[ref], '')) : undefined}
    >
      {how ? <Text style={DIM}>{how}</Text> : null}
      <View style={{ ...row, paddingHorizontal: 0 }}>
        {open && alone ? null : act(open ? WORDS.close : lineName(ref), turn, open, `line ${ref}`)}
        {open && !page
          ? questsIn(ref).map((q) => act(WORDS.quest(q.words), q.open, undefined, q.key))
          : null}
        {open && file && !page ? heldIn(file) : null}
      </View>
      {open && unplaced(file)}
      {open && (page ?? whole(ref, !from))}
    </View>
  );
}
const whole = (ref: string, opener: boolean) => (
  <View
    style={{
      marginHorizontal: -space.md /* mutate-skip: layout; its fields are inset for a sheet */,
    }}
  >
    {known.files[ref] &&
      known.first(known.files[ref], opener ? FIELDS : INNER, undefined, opener ? ['policy'] : [])}
  </View>
);
const WHOLE = {
  borderTopWidth: size.rule,
  borderBottomWidth: size.rule,
  borderColor: ink('dim'),
  marginVertical: space.sm,
  paddingBottom: space.lg,
} as const; // mutate-skip: layout
