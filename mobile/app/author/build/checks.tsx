// The Checks sheet (docs/system/book-ui.md#author-mode): the last compile's checks, then the files
// still holding `~` placeholders (GET /todo, the panel's Still to write).
import { Pressable, Text } from 'react-native';
import { size, space, type } from '../../book/tokens.ts';
import type { Message } from '../live.ts';
import { checks, ink } from './build.ts';
import { go, type Hooks } from './field.tsx';
import { aim, aimAt, id, unaim, type At } from './formwrite.ts';
import { known } from './room.tsx';
import type { Said } from './tools.tsx';

const WORDS = {
  nothing: 'Nothing to check.',
  // placeholder: the owner writes these words
  todo: (file: string, n: number) => `${file} · ${n} unwritten`,
};
type Api = Hooks['api'];
const LINK = {
  minHeight: size.touch,
  justifyContent: 'center',
  paddingHorizontal: space.md,
} as const;

/** `close` shuts the sheet after a check's link went somewhere; `redraw` redraws the strip. */
export function checked(heard: Message & Said, api: Api, close: () => void, redraw: () => void) {
  const rows = checks(heard);
  const files = todo(heard, api, redraw);
  const said = !rows.length
    ? !files.length && (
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
              const told = (note: string) => ((refusal = { at: i, note }), redraw());
              // a refusal row: its file's sheet alone, at the field (form.tsx outlines it)
              if (c.at) (close(), aimAt(c.file!, c.at), known.open(`def:${c.file}`));
              else if (c.key ? go(c.key, told) : void api('/open', { file: c.file })) close();
              redraw();
            }}
            style={LINK}
          >
            <Text style={{ ...type.small, color: ink('action') }}>{c.label}</Text>
          </Pressable>
        ) : (
          <Text key={i} style={{ ...type.small, color: ink('fg'), padding: space.md }}>
            {c.label}
          </Text>
        ),
        refusal.at === i && (
          <Text key="refusal" style={{ ...type.label, color: ink('dim'), padding: space.md }}>
            {refusal.note}
          </Text>
        ),
      ]);
  return [said, ...files.flatMap((t) => fileRows(t, api))];
}
type Todo = { file: string; words: number; placeholders: string[] };
/** Why the last pressed check's line did not open (field.tsx `go`), shown under its row. */
let refusal = { at: -1, note: '' };
/** Drops the note: on a row press, Checks opening and each message (a compile can reorder the rows). */
export const unrefuse = () => void (refusal = { at: -1, note: '' });
/** A compile heard: no row's note stands, nor the outline of a field no row refuses (an Undo too). */
export function reheard(m: Message) {
  unrefuse();
  if (!checks(m).some((c) => c.at && id({ file: c.file } as At, c.at) === aim.key)) unaim(aim.key);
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
/** A file's link (its count of `~` lines still to write), then those lines in dim, not pressable: one touch target each. */
const fileRows = (t: Todo, api: Api) => [
  <Pressable
    key={`todo ${t.file}`}
    accessibilityRole="link"
    onPress={() => void api('/open', { file: t.file })}
    style={LINK}
  >
    <Text style={{ ...type.small, color: ink('action') }}>
      {WORDS.todo(t.file, t.placeholders.length)}
    </Text>
  </Pressable>,
  ...t.placeholders.map((at) => (
    <Text
      key={`todo ${at}`}
      style={{ ...type.small, color: ink('dim'), paddingHorizontal: space.md }}
    >
      {at}
    </Text>
  )),
];
