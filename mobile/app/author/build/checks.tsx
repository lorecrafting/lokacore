// size: allow 315, one sheet: each kind of row, and what drops one, read the same drafts and refusals
// The Checks sheet (docs/system/book-ui.md#author-mode): what is wrong (the Book lines not saved, what the last compile
// refused), what is worth a look, then what is still to write (GET /todo), each thing by its name.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { firstWords } from '../../../../kernel/ts/play/script.ts';
import type { Mend, MendLine } from '../../../../kernel/ts/play/storylist.ts';
import { buildType, space } from '../../book/tokens.ts';
import type { Message } from '../live.ts';
import { checks, ink, standing, type Check } from './build.ts';
import {
  byThing,
  fieldOf,
  keyOf,
  refused,
  tellApart,
  type Missing,
  type Refused,
} from './checksaid.ts';
import { go, unsaved, type Hooks } from './field.tsx';
import { aim, aimAt, discardField, drafts, id, unaim, type At, type Step } from './formwrite.ts';
import { heading } from './homes.tsx';
import { onward, sheetOf, type Todo } from './onward.tsx';
import { needed, said as wordsOf } from './given.ts';
import { cutPages } from './cutpages.tsx';
import { discard, leftFields, putBack } from './linedraft.ts';
import { known } from './known.ts';
import { linkWord } from './linkword.tsx';
import { type Finding, findings, findingSaid, openAt } from './lintsaid.ts';
import { openSource } from './source.ts';
import { asName, led, plain, thingIn, visit } from './things.ts';
import { unwritten } from '../prose_rules.ts';
import * as quiet from './quiet.tsx';
import { io } from './roomedit.tsx';
import { PROSE } from './sentence.tsx';
import { act, rare } from './sheet.tsx';
import type { Said } from './play.tsx';

const WORDS = {
  nothing: 'Nothing to check.',
  fix: 'To fix',
  look: 'Worth a look',
  write: 'Still to write',
  unsaved: 'not saved.',
  dropped: 'discarded.',
  unconfirmed: 'not confirmed.',
  unwritten: 'unwritten',
  discard: 'Discard',
  putBack: 'Restore',
  world: 'The world',
  editor: 'Open the file in the code editor',
  mend: {
    rooms: ['The player cannot reach ', '.'],
    dear: ['The player can never hold enough to pay for ', '.'],
    ungiven: ['Some things cost ', ', and nothing gives the player any.'],
    loss: ['The player makes money by selling ', '.'],
    endless: ['Nothing ends the story: no rule leads to ', '.'],
    unended: ['The ending cannot be reached: the player never gets to what sets off ', '.'],
    unsaid: ['Nothing says ', '.'],
  } satisfies Record<keyof Mend, string[]>,
  from: (who: string) => ` from ${who}`,
  backTo: (who: string) => ` back to ${who}`,
  ending: 'the ending',
  unwrittenLine: 'an unwritten line',
  all: (n: number) =>
    n === 2 ? 'Write both, one after another' : `Write all ${n}, one after another`,
};
type Api = Hooks['api'];
type Act = { api: Api; close: () => void; redraw: () => void; name: ReturnType<typeof tellApart> };

/** `close` shuts the sheet after a check's link went somewhere; `redraw` redraws the strip. */
export function checked(heard: Message & Said, api: Api, close: () => void, redraw: () => void) {
  const files = todo(heard, api, redraw) ?? [];
  const listed = new Set(files.map((f) => f.file));
  const rows = checks(needed(heard));
  // a line of a file /todo lists stands there; any other (one a pattern gives, or before /todo answers) by its key
  const keys = rows.flatMap((c) =>
    c.unwritten && !listed.has(heard.placeholders![c.key!]!.replace(/:\d+$/, '')) ? c.key! : [],
  );
  const left = byThing(files, keys);
  const why = refused(heard);
  const [open, untaken] = [unsaved(), heard.unconfirmed ?? []];
  const of = [...open.map((l) => l.id.split('\n')[0]!), ...untaken.map((u) => u.key)].map(keyOf);
  const fields = leftFields().map((l) => ({ ...l, ...fieldOf(l.file, l.path) }));
  const to = { api, close, redraw, name: tellApart([...why, ...of, ...fields, ...left]) };
  const said = why.map((r, i) => ({ ...r, i, row: refusalRow(r, rows[i]!, i, to) }));
  const [look, wrong] = [said.filter((r) => r.warns), said.filter((r) => !r.warns)];
  const typed = [...open.map((l) => typedRow(l, to)), ...fields.map((l) => leftRow(l, to))];
  const odd = untaken.map(({ key }) => keyRow(key, to));
  const found = findings(heard).map((f, i) => foundRow(f, `found ${i}`, to));
  const under = (words: string, all: ReactNode[]) => (all.length ? [heading(words), ...all] : []);
  const all = [
    ...under(WORDS.fix, [...typed, ...together(wrong), ...odd]),
    ...under(WORDS.look, [...together(look), ...found, ...mendRows()]),
    ...under(
      WORDS.write,
      left.map((m) => missingRow(m, to)),
    ),
    write(files),
  ];
  return all.some(Boolean)
    ? all
    : [
        <View key="nothing" style={ROW}>
          <Text style={PROSE}>{WORDS.nothing}</Text>
        </View>,
      ];
}
/** One thing's refusals one after another, in the order each was first told of. */
const together = (all: (Refused & { row: ReactNode })[]) => {
  const refs = [...new Set(all.map((r) => r.ref))];
  return refs.flatMap((ref) => all.filter((r) => r.ref === ref).map((r) => r.row));
};
const row = (key: string, said: (string | quiet.Value)[], more?: ReactNode) => (
  <View key={key} style={ROW}>
    {quiet.sentence(said, false)}
    {more}
    {told(key)}
  </View>
);
const ROW = { paddingHorizontal: space.md, paddingVertical: space.sm } as const; // mutate-skip: layout
/** What a press on row `at` runs once the last note is dropped, given how to say why its line did not open. */
const pressed =
  (at: string, { close, redraw }: Act, run: (why: (n: string) => void) => unknown) =>
  () => {
    // prettier-ignore
    unrefuse();
    if (run((note) => ((refusal = { at, note }), redraw()))) close();
    redraw();
  };
/** A refusal: its thing by name, the way to its field (form.tsx outlines it), or to its page where the thing as a whole is
 * refused; a file Build has no page for opens in the owner's editor, and says so; one of no file opens nothing. */
function refusalRow(r: Refused, c: Check, i: number, to: Act) {
  const key = `refused ${i}`;
  if (!r.name) return row(key, [`${WORDS.world}: ${r.said}`]);
  const why = (note: string) => (refusal = { at: key, note });
  if (r.unshown) {
    const edit = (say: (note: string) => void) =>
      void openSource({ file: c.file! }).then((note) => note && say(note));
    const said = `${to.name(r.ref!, r.name)}: ${r.said}`;
    return row(key, [said], act(WORDS.editor, pressed(key, to, edit), undefined, 'editor'));
  }
  const press = () => {
    to.close();
    const whole = c.at ? undefined : thingIn(sheetOf(c.file!).slice('def:'.length));
    if (whole) return visit(whole.page, whole.ref);
    if (c.at) aimAt(c.file!, c.at);
    known.open(sheetOf(c.file!));
  };
  return row(
    key,
    [led(to.name(r.ref!, r.name), c.file!, pressed(key, to, press)), `: ${r.said}`],
    r.link && linkWord(key, r.link, to.redraw, why),
  );
}
const foundRow = (f: Finding, at: string, to: Act) =>
  row(at, findingSaid(f, (key) => pressed(at, to, (why) => go(key, why)))); // prettier-ignore
/** How many things are found to mend: Checks counts each, but not while a refusal stands, which is then all it tells. */
export const mends = (heard: Message) =>
  standing(heard)
    ? 0
    : findings(heard).length + Object.values(known.story?.mend ?? {}).flat().length;
/** What the reports find to mend (kernel/ts/play/mend.ts), a sentence each; a name in it is the way to its line. */
function mendRows() {
  const all = known.story?.mend;
  if (!all) return [];
  const line =
    (whose: (who: string) => string) =>
    ({ at, path, of }: MendLine) => {
      const name = led(plain(of ?? at), `${at} ${path.join('.')}`, () => openAt(at, path));
      return of ? [name, whose(plain(at))] : [name];
    };
  const at = (file: string, path: string[], words: string) => [
    led(words, path.join('.'), () => (aimAt(file, path), known.open(`def:${file}`))),
  ];
  const found: Record<keyof Mend, (string | quiet.Value)[][]> = {
    rooms: all.rooms.map((ref) => [asName(ref)]),
    dear: all.dear.map(line(WORDS.from)),
    ungiven: all.ungiven.map((ref) => [asName(ref)]),
    loss: all.loss.map(line(WORDS.backTo)),
    endless: all.endless.map((p) => at('cartridge.json', p.split('.'), WORDS.ending)),
    unended: all.unended.map((ref) => [asName(ref)]),
    unsaid: all.unsaid.map((key) => at('text.json', [key], opening(wordsOf(key)))),
  };
  return (Object.keys(found) as (keyof Mend)[]).flatMap((k) => {
    const [n, [before, after]] = [found[k].length, WORDS.mend[k]];
    const named = found[k].flatMap((p, i) => (i ? [i < n - 1 ? ', ' : ' or ', ...p] : p));
    return n ? row(`mend ${k}`, [before!, ...named, after!]) : [];
  });
}
/** The first words of a line, by which its author knows it. */
const opening = (words: string) =>
  unwritten(words) ? WORDS.unwrittenLine : `“${firstWords(words, 40)}”`;
/** A line the compile did not take. */
function keyRow(key: string, to: Act) {
  const id = `odd ${key}`;
  const { ref, name, field } = keyOf(key);
  const press = pressed(id, to, (why) => go(key, why));
  return row(id, [led(to.name(ref, name), key, press), `: ${[field, WORDS.unconfirmed].filter(Boolean).join(' ')}`]); // prettier-ignore
}
/** A thing's lines still to write, each the way to the box it is written in, whence `Next` goes on; its name goes to the first. */
function missingRow({ ref, name, lines }: Missing, to: Act) {
  const id = `todo ${ref}`;
  const press = (l: Missing['lines'][number]) =>
    pressed(id, to, (why) => (l.file ? onward(todos.rows ?? [], l.file, l.at) : go(l.key, why)));
  const all = lines.map((l) => led(l.field, l.key, press(l)));
  return row(id, [
    led(to.name(ref, name), ref, press(lines[0]!)),
    ': ',
    ...all.flatMap((v, i) => (i ? [', ', v] : [v])),
    '.',
  ]);
}
/** A Book line left with what was typed in it unsaved, those words with it (no page may draw the line now),
 * and Discard; once discarded, Restore in the same place, so a second quick tap harms nothing. */
function typedRow({ id, typed, dropped }: ReturnType<typeof unsaved>[number], to: Act) {
  const [key = '', i] = id.split('\n');
  const { ref, name, field } = keyOf(key);
  const press = pressed(`typed ${id}`, to, (why) => go(key, why, +(i ?? 0)));
  const swap = () => ((dropped ? putBack : discard)(id), to.redraw());
  const line = [field, i && +i + 1, dropped ? WORDS.dropped : WORDS.unsaved];
  return row(
    `typed ${id}`,
    [led(to.name(ref, name), id, press), `: ${line.filter(Boolean).join(' ')}`],
    typedWords(
      typed,
      dropped
        ? act(WORDS.putBack, swap, undefined, 'discard')
        : rare(WORDS.discard, swap, 'discard'),
    ),
  );
}
const typedWords = (typed: string, press: ReactNode) => (
  <View key="words" style={{ flexDirection: 'row', alignItems: 'center' }}>
    <View style={{ flex: 1 }}>{quiet.words(unwritten(typed) ? WORDS.unwritten : typed)}</View>
    {press}
  </View>
);
/** A field left with what was typed in it refused, which its row may hide; Discard leaves what the file holds. */
function leftRow(l: ReturnType<typeof leftFields>[number] & ReturnType<typeof fieldOf>, to: Act) {
  const at = `typed ${l.key}`;
  const press = pressed(at, to, () => {
    to.close();
    aimAt(l.file, l.path);
    known.open(`def:${l.file}`);
  });
  const drop = () => (discardField(l.key), known.redraw(), to.redraw());
  return row(
    at,
    [led(to.name(l.ref, l.name), l.key, press), `: ${l.field} ${WORDS.unsaved}`],
    typedWords(l.typed, rare(WORDS.discard, drop, 'discard')),
  );
}
let read: unknown; // the /story the files were last read under
/** Reads the files with words not saved, once under each /story: those they have by now were saved after all, the page gone
 * before its answer, and are not to come back once undone (loka-kl6f7). */
export function landed() {
  for (const at of drafts.keys()) if (at.includes('.cut page ')) cutPages(at.split(' page ')[0]!); // each box drops its own
  if (read === known.files) return;
  read = known.files;
  for (const file of new Set(leftFields().map((l) => l.file)))
    void io
      .source(file)
      .then(({ bytes }) => {
        const has = (path: Step[]) => path.reduce((v: any, s) => v?.[s], JSON.parse(bytes));
        for (const { key, path, typed, ...l } of leftFields())
          if (l.file === file && String(has(path)?.prose ?? has(path)) === typed)
            drafts.delete(key);
        known.redraw();
      })
      .catch(() => {}); // gone, not reached or no JSON: read again under the next
}
/** Why the last pressed check's line did not open (field.tsx `go`), shown under its row. */
let refusal = { at: '', note: '' };
const told = (at: string) =>
  refusal.at === at && (
    <Text key="refusal" style={{ ...buildType.hint, color: ink('dim') }}>
      {refusal.note}
    </Text>
  );
/** Drops the note: on a row press, Checks opening and each message (a compile can reorder the rows). */
export const unrefuse = () => void (refusal = { at: '', note: '' });
/** A compile heard: no row's note stands, nor the outline of a field no row refuses (an Undo too), once
 * its sheet has scrolled to it. */
export function reheard(m: Message) {
  unrefuse();
  if (!aim.due && !checks(m).some((c) => c.at && id({ file: c.file } as At, c.at) === aim.key))
    unaim(aim.key);
}
let todos: { of: unknown; rows?: Todo[] } = { of: undefined };
/** GET /todo's files, asked again after each message (the last rows stay until it answers); a failed ask lists none,
 * and none are known before the first answers. */
function todo(heard: Message, api: Api, redraw: () => void) {
  if (todos.of !== heard) {
    const mine = (todos = { of: heard, rows: todos.rows });
    const answer = (rows?: Todo[]) => todos === mine && ((mine.rows = rows), redraw());
    api('/todo')
      .then(([status, rows]) => answer(status === 200 ? (rows as Todo[]) : undefined))
      .catch(() => answer());
  }
  return todos.rows;
}
/** The missing lines as last heard, for the bar that goes through them (onward.tsx). */
export const missing = (heard: Message, api: Api, redraw: () => void) => todo(heard, api, redraw);
/** Starts at the first of all the missing lines. */
function write(files: Todo[]) {
  const n = files.reduce((sum, f) => sum + f.placeholders.length, 0);
  return (
    n > 1 && (
      <View key="onward" style={{ paddingHorizontal: space.md }}>
        {act(WORDS.all(n), () => onward(files), undefined, 'onward')}
      </View>
    )
  );
}
