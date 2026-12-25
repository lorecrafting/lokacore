// An area's own page (docs/design/build-quiet.html): its rooms, people, items and quests in a sentence each, every name its way
// there; and the rules that live there, a line each, as a rule's name is a sentence itself.
import { View } from 'react-native';
import { sourceSaid } from './ability.tsx';
import { opened } from './formwrite.ts';
import { addRule, areaName, areaRules, heading, listed, type Row } from './homes.tsx';
import { known } from './known.ts';
import { oneName } from './refs.ts';
import { note } from './note.tsx';
import * as quiet from './quiet.tsx';
import { refusal, row } from './roomedit.tsx';
import { sheets } from './sheet.tsx';

const WORDS = {
  rules: 'Rules',
  every: 'It runs in every room of the area.',
  none: 'Nothing is in this area yet.',
};
/** What a sentence says of the area's things of each kind: of one, then of more. */
const KINDS = [
  ['room', 'Its room is ', 'Its rooms are '],
  ['npc', 'Its one person is ', 'Its people are '],
  ['item', 'Its item is ', 'Its items are '],
  ['quest', 'Its quest is ', 'Its quests are '],
] as const;
const SHEET: Record<string, string> = { room: 'room', npc: 'npc', item: 'item', quest: 'quest' }; // the kinds with a page of their own
/** Whether `file` is area `key`'s: in its folder, or the one file that holds it. */
const inside = (key: string, file: string) =>
  file.startsWith(`areas/${key}/`) || file === `areas/${key}.json`;

/** Area `key`'s things of `kind`. */
function of(key: string, kind: string): Row[] {
  const files = Object.entries({ ...known.story?.bundled, ...known.files });
  return files.flatMap(([ref, file]) => {
    const at = `:${kind}/`;
    if (!ref.includes(at) || !inside(key, file)) return [];
    const name = ref.slice(ref.indexOf(at) + at.length);
    // one kept in the area's one file has no page, but a room: its fields there
    const page = SHEET[kind] && (kind === 'room' || known.files[ref]);
    const id = page ? `${kind}:${name}` : `def:${file}`;
    const words = oneName(ref, known.files, known.story, known.rooms);
    return [{ key: ref, words, open: () => known.open(id) }];
  });
}
/** `rows` in a sentence, and the whole of them under it once its last word, how many more, is pressed. */
function group(id: string, said: string, rows: Row[]) {
  const all = () => (opened.has(id) ? opened.delete(id) : opened.add(id), known.redraw());
  const { pieces, go } = sourceSaid({ said, rows }, all);
  const values = pieces.map((p) => {
    if (typeof p === 'string' || !('go' in p)) return p as string;
    const run = go[p.go]!;
    return { text: p.text, key: p.go, open: false, press: run, leads: run };
  });
  return (
    <View key={id}>
      {quiet.line(id, false, undefined, quiet.sentence(values, false))}
      {opened.has(id) && listed(id, rows, rows.length)}
    </View>
  );
}
sheets.area = {
  title: areaName,
  body: (key) => {
    const groups = KINDS.flatMap(([kind, one, many]) => {
      const rows = of(key, kind);
      return rows.length ? [group(`${key} ${kind}`, rows.length > 1 ? many : one, rows)] : [];
    });
    const rules = areaRules(key);
    return [
      refusal(),
      ...groups,
      !groups.length && !rules.length && note(WORDS.none),
      rules.length > 0 && heading(WORDS.rules),
      ...listed(`${key} ${WORDS.rules}`, rules),
      <View key="add" style={row}>
        {addRule(key, { event: 'entity_entered_room', player: true }, key)}
        {note(WORDS.every)}
      </View>,
    ];
  },
};
