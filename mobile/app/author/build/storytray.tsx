// What the pencils of the Story page (story.tsx) open: a part's title and a beat's, what a beat holds, and what may be done
// with each thing. The outline's edits are roomedit.tsx's `ed`, each one gesture.
import { TextInput, View } from 'react-native';
import * as L from '../../../../kernel/ts/play/storylist.ts';
import { laneOf } from '../../../../kernel/ts/play/flow.ts';
import { size, space } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { RULED } from './fieldstyle.ts';
import { drafts, over } from './formwrite.ts';
import { known } from './known.ts';
import { note } from './note.tsx';
import * as quiet from './quiet.tsx';
import { PLACED, sheetFor } from './refs.ts';
import { ed, inRow, row, run } from './roomedit.tsx';
import { act, rare } from './sheet.tsx';
import { asName, kindOf, things } from './things.ts';
import { openTray } from './tray.ts';

const WORDS = {
  title: 'Story',
  part: (n: number, title: string | null) => [`Part ${n}`, title].filter(Boolean).join('. '),
  beat: (n: number) => `Beat ${n}`,
  editPart: (n: number) => `Edit part ${n}`,
  editBeat: (n: number) => `Edit beat ${n}`,
  written: 'written',
  unwritten: (n: number) => (n === 1 ? '1 line to write' : `${n} lines to write`),
  refused: (n: number) => (n === 1 ? '1 thing to fix' : `${n} things to fix`),
  unreached: 'cannot be reached',
  empty: 'nothing linked yet',
  gone: (shorts: string[]) => `linked, but not in the world: ${shorts.join(', ')}`,
  noBeat: 'No beats yet.',
  go: 'Go there',
  sheet: 'Edit',
  source: 'File',
  trace: 'Trace',
  consequences: 'Consequences',
  flow: 'Flow',
  knowledge: 'Knowledge',
  pacing: 'Pacing',
  add: 'Add a beat here',
  addBeat: '＋ Add a beat',
  addPart: '＋ Add a part',
  number: 'Number of the new beat',
  numbers: (n: number) =>
    `${WORDS.number}. A part’s beats stand in the order of their numbers. Left empty, it is ${n}.`,
  name: 'title',
  retitle: 'Rename',
  remove: 'Remove',
  binds: 'Link…',
  bind: (what: string) => `Link ${what}`,
  loose: (n: number) => `Not in the story yet · ${n}`,
  seeds: 'Seeds with no payoff',
  unpaid: (seed: string, beat: string) => `“${seed}”, planted in ${beat}, is never paid off.`,
  unseeded: (pays: string, beat: string) => `“${pays}”, paid off in ${beat}, is never planted.`,
  none: 'No story yet.', // the world is not read
  noPart:
    'No parts yet. Add a part, then a beat in it, and link the quests and other things that tell it.',
};

let binding: string | undefined; // the beat whose Link… fold is open
const number = (id: string) => `number:${id}`; // a part's new beat number, as typed, kept so too
let go = (_room: string) => {};

const keyOf = (ref: string) => L.fromRef(ref)?.key ?? ref;
/** A thing's sheet, if the last /story named its file. */
export const sheetOf = (ref?: string) =>
  ref && known.files[ref] ? sheetFor(known.files[ref], known.files) : undefined;
// The room a placement edge joins `ref` to, or itself; none, no Go there.
// ponytail: a dialogue gets no Go there; follow its speaker when an author asks
const roomOf = (ref: string) => {
  const rooms = new Map(known.rooms.map((r) => [r.ref, r.key]));
  const e = known.story?.graph.edges.find(
    (e) =>
      PLACED.has(e.path) &&
      ((e.from === ref && rooms.has(e.to)) || (e.to === ref && rooms.has(e.from))),
  );
  return e && rooms.get(e.from === ref ? e.to : e.from);
};
export const title = (id: string) => `title:${id}`; // a beat's or part's typed title, kept with the sheets' drafts
const TWO = { flex: 0, width: size.touch }; // mutate-skip: layout; two digits, as Schedule's hour field
const field = (
  label: string,
  id: string,
  shown?: string,
  width: object = { flex: 1 }, // mutate-skip: layout
  empty = label,
) => (
  <TextInput
    key={`${label}:${id}`}
    accessibilityLabel={label}
    placeholder={empty}
    placeholderTextColor={ink('dim')}
    defaultValue={drafts.get(id) ?? shown}
    onChangeText={(v) => (drafts.set(id, v), over.has(id) || over.set(id, shown ?? ''))}
    style={{ ...inRow, ...width, ...RULED }} // mutate-skip: layout; ruled as about.tsx's Move field
  />
);
/** Its title stays typed until the story shows it (story.tsx `settled`); written, closing the tab asks no more for it. */
const rename = (id: string, now: string, go: (to: string) => Promise<unknown>) =>
  act(WORDS.retitle, async () => {
    const to = drafts.get(title(id)) ?? now;
    if ((await run(() => go(to))) && drafts.has(title(id))) over.set(title(id), to);
  });
// ponytail: /story gives a beat's refs, not its shorts; `dir/key` is bound when the beat binds that key
// under a kind `dir` starts with (npcs: npc), a dialogue's choice as its dialogue
const bound = (short: string, refs: string[]) => {
  const [dir, key] = short.split('/');
  return refs.some((ref) => {
    const n = L.fromRef(ref);
    return n?.key === key && dir.startsWith(n.kind.replace(/^scripted_/, ''));
  });
};

export const ACTS = { ...row, paddingHorizontal: 0 } as const; // mutate-skip: layout; the tray is inset (story.tsx)
const CARDS = new Set(['room', 'npc', 'item']); // the kinds with their own sheet (room.tsx, thing.tsx)
/** What may be done with thing `ref`: each one a page or the room it plays in. Edit is its card (its own sheet,
 * else its fields), File its fields beside a card. */
export function nodeActs(ref: string) {
  const node = L.fromRef(ref)?.kind ?? '';
  const room = roomOf(ref);
  const source = sheetOf(ref);
  const card = CARDS.has(node) ? `${node}:${keyOf(ref)}` : undefined;
  const sheet = card ?? source;
  return (
    <View key={`acts ${ref}`} style={ACTS}>
      {room ? act(WORDS.go, () => go(room)) : null}
      {sheet ? act(WORDS.sheet, () => known.open(sheet)) : null}
      {card && source ? act(WORDS.source, () => known.open(source)) : null}
      {L.TRACED.has(node) ? act(WORDS.trace, () => known.open(`trace:${ref}`)) : null}
      {L.CONSEQUENCES.has(node)
        ? act(WORDS.consequences, () => known.open(`consequences:${ref}`))
        : null}
      {laneOf(ref) ? act(WORDS.flow, () => known.open(`flow:${ref}`)) : null}
    </View>
  );
}

/** The things beat `b` does not hold yet, each to link by its name; a conversation's answer by the conversation's. */
function linkable(b: L.Beat, s: L.Story) {
  const named = (short: string) => {
    const answer = short.split('/')[2];
    const name = things().find((t) => bound(short, [t.ref]))?.name ?? short;
    return answer ? `${name}: ${answer.replaceAll('_', ' ')}` : name;
  };
  return s.shorts
    .filter((short) => !bound(short, b.nodes))
    .map((short) =>
      act(
        WORDS.bind(named(short)),
        () => void run(() => ed.bind(b.part, b.n, short, s.shorts)),
        undefined,
        short,
      ),
    );
}
/** What a beat's pencil opens: its title, what it holds and what each of those may do, each edit one gesture (one Undo). */
export function beatTray(b: L.Beat, s: L.Story) {
  const id = `beat:${b.n}`;
  const drop = async () => {
    await ed.dropBeat(b.part, b.n); // refused: throws, the typed title stays
    drafts.delete(title(id));
    openTray();
  };
  const fold = () => {
    binding = binding === id ? undefined : id;
    known.redraw();
  };
  const now = b.title ?? '';
  return [
    <View key="edit" style={ACTS}>
      {field(WORDS.name, title(id), now)}
      {rename(id, now, (to) => ed.titleBeat(b.part, b.n, to))}
      {rare(WORDS.remove, () => void run(drop))}
      {act(WORDS.knowledge, () => known.open(`knowledge:${b.n}`))}
      {act(WORDS.binds, fold, binding === id)}
    </View>,
    binding === id ? (
      <View key="bind" style={ACTS}>
        {linkable(b, s)}
      </View>
    ) : null,
    ...b.nodes.flatMap((ref) => [
      <View key={ref} style={{ paddingTop: space.sm }}>
        {quiet.sentence([asName(ref), ` · ${[kindOf(ref), ...marks(ref, s)].join(' · ')}`], false)}
      </View>,
      nodeActs(ref),
    ]),
  ];
}

/** What a part's pencil opens: its title, Remove (its beats with it) and a beat of a number of its own. */
export function partTray(part: number, s: L.Story) {
  const id = `part:${part}`;
  const now = L.outlineOf(s)?.parts[part] ?? '';
  const drop = async () => {
    await ed.dropPart(part); // refused: throws, the pick and drafts stay
    // every later part takes the next lower id: drop the part-keyed drafts rather than shift them
    openTray();
    for (const k of [...drafts.keys()])
      if ([title, number].some((of) => k.startsWith(of('part:')))) drafts.delete(k);
    for (const b of L.outlineOf(s)?.beats ?? [])
      b.part === part && drafts.delete(title(`beat:${b.n}`));
  };
  const add = async () => {
    await ed.addBeat(part, Number(drafts.get(number(id))?.trim() || next(s))); // refused: throws, the typed number stays
    drafts.delete(number(id));
    openTray();
  };
  return [
    <View key="edit" style={ACTS}>
      {field(WORDS.name, title(id), now)}
      {rename(id, now, (to) => ed.titlePart(part, to))}
      {rare(WORDS.remove, () => void run(drop))}
    </View>,
    <View key="numbers" style={{ paddingTop: space.sm }}>
      {note(WORDS.numbers(next(s)))}
    </View>,
    <View key="add" style={ACTS}>
      {field(WORDS.number, number(id), undefined, TWO, `${next(s)}`)}
      {act(WORDS.add, () => void run(add))}
    </View>,
  ];
}

/** A new beat's number: the next after every beat of the outline (each n is unique). */
export const next = (s: L.Story) =>
  Math.max(0, ...(L.outlineOf(s)?.beats ?? []).map((b) => b.n)) + 1;

/** What is still to do for thing `ref`: what is wrong with it, what is unwritten, and that nothing leads to it. */
const marks = (ref: string, s: L.Story) => {
  const [wrong, lines] = [s.diagnostics[ref]?.length ?? 0, toWrite(ref, s)];
  return [
    ...(wrong ? [WORDS.refused(wrong)] : []),
    ...(lines ? [WORDS.unwritten(lines)] : []),
    ...(unreached(ref, s) ? [WORDS.unreached] : []),
  ];
};
/** Whether nothing in the game leads to thing `ref`. */
export const unreached = (ref: string, s: L.Story) =>
  Object.values(s.report.unreachable).some((refs) => refs.includes(ref));
export const toWrite = (ref: string, s: L.Story) =>
  (s.todo[ref] ?? []).reduce((n, t) => n + t.placeholders.length, 0);
/** Build.tsx hands in Go to <room>: start in the room. */
export const storySheet = (given: typeof go) => void (go = given);
export const goTo = (room: string) => go(room);
export { WORDS as STORY };
