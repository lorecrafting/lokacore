// The notebook's Recent tab (slice 6.3b, the panel's change feed and undo): the editor's journal
// (GET /journal, write.ts), newest first, each change `HH:MM · <name>: <what>` (loka-hcnlh.131), an
// outside one in warning ink, each one undone by its own id (POST /undo); a file changed since is
// refused and named (in-game-builder-mode §5).
import { Text, View } from 'react-native';
import { ink } from './build.ts';
import { fileName } from './refs.ts';
import { known } from './room.tsx';
import { inRow, io, refusal, row, run } from './roomedit.tsx';
import { act } from './sheet.tsx';

// placeholder: the owner writes these words
export const WORDS = {
  tab: 'Recent',
  back: 'Undo',
  nothing: 'No change yet.',
  // what each change did, by the journal entry's first word (write.ts `what`); any other changed
  did: {
    new: 'new',
    delete: 'deleted',
    move: 'moved',
    rename: 'renamed',
    undo: 'undone',
    outside: 'changed outside',
  } as Record<string, string>,
  changed: (fields: string[]) => [fields.join(', '), 'changed'].filter(Boolean).join(' '),
  edit: 'edit', // a Book line's Undo (Build.tsx)
  notUndone: (file: string) => `${named(file)} changed since; not undone.`,
};
type Entry = { id: number; at: number; what: string; by: 'editor' | 'outside'; files: string[] };
let journal: { of: unknown; rows: Entry[] } = { of: undefined, rows: [] };

/** GET /journal, asked again under each new /story (the last rows stay until it answers); a failed ask lists none. */
function entries() {
  if (journal.of !== known.files) {
    const mine = (journal = { of: known.files, rows: journal.rows });
    const answer = (rows: Entry[]) => journal === mine && ((mine.rows = rows), known.redraw());
    void known.api?.('/journal').then(
      ([status, rows]) => answer(status === 200 ? (rows as Entry[]) : []),
      () => answer([]),
    );
  }
  return journal.rows;
}
/** Puts entry `id` back; a refusal names the file changed since (the 409's own), or says the server's why. */
const putBack = (id: number) =>
  run(async () => {
    const { ok, told } = await io.post('undo', { id }); // io: it dims under Building… too
    journal.of = undefined; // asked again either way
    if (ok) return;
    const body = told as { file?: string } | null;
    return body?.file ? WORDS.notUndone(body.file) : String(body);
  });

const named = (file: string) => fileName(file, known.files, known.story, known.rooms);
/** An entry's row words after its time: whose, then what (a /change names its fields, write.ts). */
const said = ({ what, files }: Entry) => {
  const [verb, , ...rest] = what.split(' ');
  const row = verb === 'delete' && rest.length; // `delete <section> <key>`: the row's key names it
  const names = row ? rest[0] : files.map(named).join(', ');
  return `${names}: ${WORDS.did[verb] ?? WORDS.changed(verb === 'change' ? rest : [])}`;
};
const clock = (at: number) => new Date(at).toTimeString().slice(0, 5); // mutate-skip: a local HH:MM

export function recentRows() {
  const rows = entries();
  return [
    refusal(),
    rows.length ? null : (
      <Text key="nothing" style={{ ...inRow, color: ink('dim') }}>
        {WORDS.nothing}
      </Text>
    ),
    ...rows.map((e) => (
      <View key={e.id} style={row}>
        <Text style={{ ...inRow, color: ink(e.by === 'outside' ? 'warning' : 'dim') }}>
          {`${clock(e.at)} · ${said(e)}`}
        </Text>
        {act(WORDS.back, () => void putBack(e.id), undefined, `back ${e.id}`)}
      </View>
    )),
  ];
}
