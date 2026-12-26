// The notebook's Recent tab (slice 6.3b): the editor's journal
// (GET /journal, write.ts), newest first, each change `HH:MM · <name>: <what>` (loka-hcnlh.131), an
// outside one in warning ink, each one undone by its own id (POST /undo); a file changed since is
// refused and named (in-game-builder-mode §5).
import { Text, View } from 'react-native';
import { ink } from './build.ts';
import { low } from './checksaid.ts';
import { fieldName } from './formwrite.ts';
import { stem } from './refs.ts';
import { known } from './known.ts';
import { inRow, io, refusal, refused, row, run } from './roomedit.tsx';
import { act } from './sheet.tsx';
import { fileSaid } from './things.ts';

// placeholder: the owner writes these words
export const WORDS = {
  back: 'Undo',
  nothing: 'No change yet.',
  // what each change did, by the journal entry's first word (write.ts `what`); any other changed
  did: {
    new: 'new',
    delete: 'deleted',
    move: 'moved',
    undo: 'undone',
    outside: 'changed outside',
  } as Record<string, string>,
  changed: (fields: string[]) => [fields.join(', '), 'changed'].filter(Boolean).join(' '),
  edit: 'edit', // a Book line's Undo (Build.tsx)
  notUndone: (file: string) => `${fileSaid(file)} changed since; not undone.`,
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
let failed: { id: number; why: string } | undefined; // the row whose Undo was refused last, and what was said
const failedAt = (id: number) => failed?.id === id && failed.why === refused();
/** Whether the refusal that stands is said under a row here, so not at the panel's top too. */
export const saidInRow = () => entries().some((e) => failedAt(e.id));
/** Puts entry `id` back; a refusal names the file changed since (the 409's own), or says the server's why. */
const putBack = async (id: number) => {
  const ok = await run(async () => {
    const { ok, told } = await io.post('undo', { id }); // io: it dims under Building… too
    journal.of = undefined; // asked again either way
    if (ok) return;
    const body = told as { file?: string } | null;
    return body?.file ? WORDS.notUndone(body.file) : String(body);
  });
  failed = ok ? undefined : { id, why: refused() };
  known.redraw();
};

/** A changed field of `file` in the words its page uses. */
const field = (file = '', name: string) =>
  low(fieldName({ kind: file.split('/').at(-2) ?? stem(file) }, [name]) ?? name);
/** An entry's row words after its time: whose, then what (a /change names its fields, write.ts). */
const said = ({ what, files }: Entry) => {
  const [verb, , ...rest] = what.split(' ');
  const row = verb === 'delete' && rest.length; // `delete <section> <key>`: the row's key names it
  const names = row ? rest[0]!.replaceAll('_', ' ') : files.map(fileSaid).join(', ');
  return `${names}: ${WORDS.did[verb] ?? WORDS.changed(verb === 'change' ? rest.map((f) => field(files[0], f)) : [])}`;
};
const clock = (at: number) => new Date(at).toTimeString().slice(0, 5); // mutate-skip: a local HH:MM

export function recentRows() {
  const rows = entries();
  return [
    rows.length ? null : (
      <View key="nothing" style={row}>
        <Text style={{ ...inRow, color: ink('dim') }}>{WORDS.nothing}</Text>
      </View>
    ),
    ...rows.map((e) => (
      <View key={e.id} style={row}>
        <Text style={{ ...inRow, color: ink(e.by === 'outside' ? 'warning' : 'dim') }}>
          {`${clock(e.at)} · ${said(e)}`}
        </Text>
        {act(WORDS.back, () => void putBack(e.id), undefined, `back ${e.id}`)}
        {failedAt(e.id) && refusal()}
      </View>
    )),
  ];
}
