// An area's own page (docs/design/build-open-page.md, The editors; slice 7): its rooms, the rules that live there, and its
// people and quests, each a line to where it is written.
import { View } from 'react-native';
import { addRule, areaName, areaRules, heading, beside, listed, type Row } from './homes.tsx';
import { known } from './known.ts';
import { oneName } from './refs.ts';
import { note } from './note.tsx';
import { refusal, row } from './roomedit.tsx';
import { sheets } from './sheet.tsx';

const WORDS = {
  rooms: 'Rooms',
  rules: 'Rules',
  every: 'It runs in every room of the area.',
  people: 'People',
  items: 'Items',
  quests: 'Quests',
};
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
sheets.area = {
  title: areaName,
  body: (key) => {
    const group = (head: string, rows: Row[]) =>
      rows.length ? [heading(head), beside(`${key} ${head}`, rows)] : [];
    return [
      refusal(),
      ...group(WORDS.rooms, of(key, 'room')),
      heading(WORDS.rules),
      ...listed(`${key} ${WORDS.rules}`, areaRules(key)),
      <View key="add" style={row}>
        {addRule(key, { event: 'entity_entered_room', player: true }, key)}
        {note(WORDS.every)}
      </View>,
      ...group(WORDS.people, of(key, 'npc')),
      ...group(WORDS.items, of(key, 'item')),
      ...group(WORDS.quests, of(key, 'quest')),
    ];
  },
};
