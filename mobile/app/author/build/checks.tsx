// The Checks sheet (docs/system/book-ui.md#author-mode): the Book lines not saved, the last compile's checks, then the files
// still holding `~` placeholders (GET /todo).
import { Pressable, Text, View } from 'react-native';
import { size, space, type } from '../../book/tokens.ts';
import type { Message } from '../live.ts';
import { checks, ink } from './build.ts';
import { go, onPage, unsaved, type Hooks } from './field.tsx';
import { aim, aimAt, id, unaim, type At } from './formwrite.ts';
import { discard, putBack } from './linedraft.ts';
import { fileName, lineName } from './refs.ts';
import { known } from './room.tsx';
import { unwritten } from '../prose_rules.ts';
import { act, rare } from './sheet.tsx';
import type { Said } from './tools.tsx';

const WORDS = {
  nothing: 'Nothing to check.',
  unsaved: (line: string) => `${line}: not saved`,
  dropped: (line: string) => `${line}: discarded`,
  discard: 'Discard',
  putBack: 'Put back',
  // placeholder: the owner writes these words
  todo: (name: string, n: number) => `${name} · ${n} unwritten`,
};
type Api = Hooks['api'];
const thing = (file: string) => fileName(file, known.files, known.story, known.rooms);
const lineOf = (key: string) => lineName(key, known.files, known.story, known.rooms);
const LINK = {
  minHeight: size.touch,
  justifyContent: 'center',
  paddingHorizontal: space.md,
} as const;

// a thing heads its missing lines, which stand in under it
const THING = { ...LINK, borderTopWidth: size.rule, borderColor: ink('line') };
const LINE = { ...LINK, paddingLeft: space.md + space.page };
/** `close` shuts the sheet after a check's link went somewhere; `redraw` redraws the strip. */
export function checked(heard: Message & Said, api: Api, close: () => void, redraw: () => void) {
  const files = todo(heard, api, redraw);
  // an unwritten line this page does not draw is its file's row below, once /todo lists it: not a second one here
  const rows = checks(heard, thing, lineOf).filter(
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
  return [...typed, said, ...files.flatMap(fileRows)];
}
/** A Book line left with what was typed in it unsaved, those words with it (no page may draw the line now),
 * and Discard; once discarded, Put back in the same place, so a second quick tap harms nothing. */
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
type Todo = { file: string; words: number; placeholders: string[] };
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
let todos: { of: unknown; rows: Todo[] } = { of: undefined, rows: [] };
/** GET /todo's files, asked again after each message (the last rows stay until it answers); a failed ask lists none. */
function todo(heard: Message, api: Api, redraw: () => void) {
  if (todos.of !== heard) {
    const mine = (todos = { of: heard, rows: todos.rows });
    const answer = (rows: Todo[]) => todos === mine && ((mine.rows = rows), redraw());
    api('/todo')
      .then(([status, rows]) => answer(status === 200 ? (rows as Todo[]) : []))
      .catch(() => answer([]));
  }
  return todos.rows;
}
/** A file's thing with its count of lines still to write, then those lines, each opening its field in
 * the thing's sheet (a `.scene`'s or `.cut`'s, by line number: the sheet alone). */
const fileRows = ({ file, placeholders }: Todo) => {
  const own = file.replace(/\.cut$/, '.json'); // a cutscene's pages are on its scene's sheet
  const sheet = `def:${own}`;
  const name = thing(own);
  const link = (key: string, label: string, run: () => void, look: object, face: object) => (
    <Pressable key={key} accessibilityRole="link" onPress={run} style={look}>
      <Text style={{ ...face, color: ink('fg') }}>{label}</Text>
    </Pressable>
  );
  return [
    link(
      `todo ${file}`,
      WORDS.todo(name, placeholders.length),
      () => known.open(sheet),
      THING,
      type.control,
    ),
    ...placeholders.map((at) => {
      const path =
        file === 'text.json' ? [at] : at.split('.').map((s) => (/^\d+$/.test(s) ? +s : s));
      const words =
        file === 'text.json'
          ? lineOf(at)
          : path.map((s) => (typeof s === 'number' ? s + 1 : s)).join(' › ');
      return link(
        `todo ${file} ${at}`,
        words,
        () => {
          if (file.endsWith('.json')) aimAt(file, path);
          known.open(sheet);
        },
        LINE,
        type.small,
      );
    }),
  ];
};
