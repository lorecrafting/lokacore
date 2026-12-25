// The Checks sheet (docs/system/book-ui.md#author-mode): the Book lines not saved, the last compile's checks, then the files
// still holding `~` placeholders (GET /todo).
import { Pressable, Text, View } from 'react-native';
import { size, space, type } from '../../book/tokens.ts';
import type { Message } from '../live.ts';
import { checks, ink, ROW } from './build.ts';
import { go, onPage, unsaved, type Hooks } from './field.tsx';
import { ownCaption } from './captions.ts';
import { aim, aimAt, id, unaim, type At, type Step } from './formwrite.ts';
import { onward, pathOf, sheetOf, type Todo } from './onward.tsx';
import { needed } from './given.ts';
import { caption } from './order.ts';
import { discard, putBack } from './linedraft.ts';
import { fileName, lineName, stem } from './refs.ts';
import { known } from './known.ts';
import { unwritten } from '../prose_rules.ts';
import { act, rare } from './sheet.tsx';
import type { Said } from './play.tsx';

const WORDS = {
  nothing: 'Nothing to check.',
  unsaved: (line: string) => `${line}: not saved`,
  dropped: (line: string) => `${line}: discarded`,
  discard: 'Discard',
  putBack: 'Restore',
  // placeholder: the owner writes these words
  todo: (name: string, n: number) => `${name} · ${n} unwritten`,
  all: (n: number) => `Write all ${n}, one after another`,
};
type Api = Hooks['api'];
const thing = (file: string) => fileName(file, known.files, known.story, known.rooms);
const lineOf = (key: string) => lineName(key, known.files, known.story, known.rooms);
const LINK = {
  minHeight: ROW,
  justifyContent: 'center',
  paddingHorizontal: space.md,
} as const;

// a thing heads its missing lines, which stand in under it
const THING = { ...LINK, borderTopWidth: size.rule, borderColor: ink('line') };
const LINE = { ...LINK, paddingLeft: space.md + space.page };
/** `close` shuts the sheet after a check's link went somewhere; `redraw` redraws the strip. */
export function checked(heard: Message & Said, api: Api, close: () => void, redraw: () => void) {
  const files = todo(heard, api, redraw) ?? [];
  // an unwritten line this page does not draw is its file's row below, once /todo lists it: not a second one here
  const rows = checks(needed(heard), thing, lineOf).filter(
    (c) => !c.unwritten || !files.length || onPage(c.key!),
  );
  const typed = unsaved().map((l) => typedRow(l, close, redraw));
  const said = !rows.length
    ? !files.length &&
      !typed.length && (
        <Text key="nothing" style={{ ...type.small, color: ink('fg'), padding: space.md }}>
          {WORDS.nothing}
        </Text>
      )
    : rows.flatMap((c, i) => [
        c.key || c.file ? (
          <Pressable
            key={i}
            accessibilityRole="link"
            onPress={() => {
              unrefuse();
              const why = (note: string) => ((refusal = { at: i, note }), redraw());
              // a refusal row: its file's sheet alone, at the field (form.tsx outlines it)
              if (c.at) (close(), aimAt(c.file!, c.at), known.open(`def:${c.file}`));
              else if (c.key ? go(c.key, why) : void api('/open', { file: c.file })) close();
              redraw();
            }}
            style={LINK}
          >
            <Text style={{ ...type.small, color: ink('fg') }}>{c.label}</Text>
          </Pressable>
        ) : (
          <Text key={i} style={{ ...type.small, color: ink('fg'), padding: space.md }}>
            {c.label}
          </Text>
        ),
        told(i),
      ]);
  return [...typed, said, all(files), ...files.flatMap(fileRows)];
}
/** A Book line left with what was typed in it unsaved, those words with it (no page may draw the line now),
 * and Discard; once discarded, Restore in the same place, so a second quick tap harms nothing. */
function typedRow(
  { id, typed, dropped }: ReturnType<typeof unsaved>[number],
  close: () => void,
  redraw: () => void,
) {
  const [key, i] = id.split('\n');
  const line = i ? `${lineOf(key)} › ${+i + 1}` : lineOf(key);
  const press = () => {
    unrefuse();
    if (go(key, (note) => ((refusal = { at: id, note }), redraw()), +(i ?? 0))) close();
    redraw();
  };
  const swap = () => ((dropped ? putBack : discard)(id), redraw());
  return (
    <View key={`typed ${id}`}>
      <View style={{ flexDirection: 'row', paddingRight: space.md }}>
        <Pressable accessibilityRole="link" onPress={press} style={{ ...LINK, flex: 1 }}>
          <Text style={{ ...type.small, color: ink(dropped ? 'dim' : 'warning') }}>
            {dropped ? WORDS.dropped(line) : WORDS.unsaved(line)}
          </Text>
          <Text style={{ ...type.small, color: ink('fg') }}>
            {unwritten(typed) ? 'unwritten' : typed}
          </Text>
        </Pressable>
        {dropped
          ? act(WORDS.putBack, swap, undefined, 'discard')
          : rare(WORDS.discard, swap, 'discard')}
      </View>
      {told(id)}
    </View>
  );
}
/** Why the last pressed check's line did not open (field.tsx `go`), shown under its row. */
let refusal: { at: string | number; note: string } = { at: -1, note: '' };
const told = (at: string | number) =>
  refusal.at === at && (
    <Text key="refusal" style={{ ...type.label, color: ink('dim'), padding: space.md }}>
      {refusal.note}
    </Text>
  );
/** Drops the note: on a row press, Checks opening and each message (a compile can reorder the rows). */
export const unrefuse = () => void (refusal = { at: -1, note: '' });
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
/** The missing lines `ats` of `file` in words: each its field's name, with its place in a list, and in an area's one file
 * whose it is; two of one name also say which part of the thing each is in. */
function linesIn(file: string, ats: string[]) {
  if (file === 'text.json') return ats.map(lineOf);
  if (!file.endsWith('.json')) return ats; // `line 3`
  const area = /^areas\/\w+\.json$/.test(file);
  const paths = ats.map((at) => pathOf(file, at));
  const short = paths.map((p) => nameIn(area, file, p));
  return short.map((s, i) =>
    short.indexOf(s) === short.lastIndexOf(s) ? s : nameIn(area, file, paths[i]!, true),
  );
}
/** A part of a sentence (sentence.tsx), which has no name of its own on the page: a step's words, a service's. */
function inSentence(own: Step[], i: number) {
  if (own[i] === 'steps') return 'Then';
  if (own[i] === 'benefit') return 'What it gives';
  return own[i] === 'text' && ['steps', 'benefit'].some((k) => own.includes(k))
    ? 'Words'
    : undefined;
}
function nameIn(area: boolean, file: string, path: Step[], whole = false) {
  const [kind, own] = area ? [String(path[0]), path.slice(2)] : [file.split('/').at(-2) ?? stem(file), path]; // prettier-ignore
  const places = own.filter((s) => typeof s === 'number').map((n) => n + 1);
  const name = ownCaption(kind, own) ?? (own.length === 1 ? caption(own) : undefined);
  // under a key of the author's, or an exit's way: the line says whose it is
  const theirs = own.some((s, i) => own[0] === 'exits' || (typeof s === 'string' && !ownCaption(kind, own.slice(0, i + 1)))); // prettier-ignore
  const part = (s: Step, i: number) =>
    typeof s === 'number'
      ? s + 1
      : (ownCaption(kind, own.slice(0, i + 1)) ?? inSentence(own, i) ?? s);
  const from = own[0] === 'world' ? 1 : 0; // `world` is the page itself
  const said = name && !whole && !theirs ? [name, ...places].join(' ') : own.map(part).slice(from).join(' › '); // prettier-ignore
  return area ? `${String(path[1]).replaceAll('_', ' ')} › ${said}` : said;
}
/** A file's thing with its count of lines still to write, then those lines, each opening the box it is written in
 * (a `.scene`'s: its sheet alone), whence `Next` goes on. */
const fileRows = ({ file, placeholders }: Todo) => {
  const link = (key: string, label: string, run: () => void, look: object, face: object) => (
    <Pressable key={key} accessibilityRole="link" onPress={run} style={look}>
      <Text style={{ ...face, color: ink('fg') }}>{label}</Text>
    </Pressable>
  );
  const [sheet, names] = [sheetOf(file), linesIn(file, placeholders)];
  return [
    link(
      `todo ${file}`,
      WORDS.todo(thing(sheet.slice('def:'.length)), placeholders.length),
      () => known.open(sheet),
      THING,
      type.control,
    ),
    ...placeholders.map(
      (at, i) =>
      link(`todo ${file} ${at}`, names[i]!, () => onward(todos.rows ?? [], file, at), LINE, type.small), // prettier-ignore
    ),
  ];
};
/** Starts at the first of all the missing lines. */
function all(files: Todo[]) {
  const n = files.reduce((sum, f) => sum + f.placeholders.length, 0);
  return (
    n > 1 && (
      <View key="onward" style={{ paddingHorizontal: space.md }}>
        {act(WORDS.all(n), () => onward(files), undefined, 'onward')}
      </View>
    )
  );
}
