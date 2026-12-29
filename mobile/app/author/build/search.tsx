// The Project panel's search (docs/system/book-ui.md, Project, Search): one field over every thing by its name
// or key, the story's beats, the words the player reads (GET /find) and Build's commands; kernel palette.ts ranks them.
import type { ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import { COMMANDS, lines, rank, type Item, type Line } from '../../../../kernel/ts/play/palette.ts';
import { outlineOf } from '../../../../kernel/ts/play/storylist.ts';
import { space } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { ink } from './build.ts';
import { RULED } from './fieldstyle.ts';
import { hiding } from './formwrite.ts';
import { load } from './generic.tsx';
import { CARET, FINDS } from './hold.ts';
import { kindList } from './kindlist.ts';
import { known } from './known.ts';
import { HAS } from './mechanic.tsx';
import { note } from './note.tsx';
import { sheetFor } from './refs.ts';
import { unsaid } from './refused.tsx';
import { inRow, row } from './roomedit.tsx';
import { FILE, seekable } from './settings.tsx';
import { act } from './sheet.tsx';
import { fileSaid, kindOf, thingIn, things, whose } from './things.ts';
import { lacking, WORDS as TURN } from './worldtab.tsx';

const WORDS = {
  find: 'Search names, words and commands',
  clear: 'Clear',
  none: (q: string) => `Nothing is called “${q}”.`,
  pages: { story: 'Story', facts: 'Facts', 'def:cartridge.json': 'World settings', map: 'Map', checks: 'Checks' }, // prettier-ignore
  page: 'Page',
  every: 'Project', // where a kind's row is
  more: (n: number, total: number) => `Only the first ${n} of ${total} lines were looked at.`,
  failed: (why: string | number) => `The words could not be searched: ${why}`,
  beat: (n: number, title = '') => [`Beat ${n}`, title].filter(Boolean).join(': '),
  detail: 'Beat',
  off: 'Not turned on · World settings',
};
/** Before the part of World settings a found row opens (palette.tsx). */
export const PART = 'set:';
/** What was searched for as a compile's reload took the page: the search goes on after it, and after a second one that comes
 * before the field is drawn. */
const SOUGHT = 'loka-build-sought';
let q = globalThis.sessionStorage?.getItem(SOUGHT) ?? '';
hiding.add(() =>
  globalThis.sessionStorage?.setItem(
    SOUGHT,
    due || inSearch(globalThis.document?.activeElement) ? q : '',
  ),
);
let at = 0; // the row Enter opens
type Said = { of: string; lines: Line[]; read: number; total: number; failed?: string };
let said: Said = { of: '', lines: [], read: 0, total: 0 }; // /find's last answer
let under: unknown; // the /story it was asked under
let typing: ReturnType<typeof setTimeout> | undefined;
/** What is searched for, '' when nothing is. */
export const sought = () => q.trim();

/** The field: Cmd-K puts the cursor in it (palette.tsx), as soon as it is drawn. */
let box: TextInput | null = null;
let due = !!q;
const take = (el: TextInput | null) => {
  box = el;
  if (el && due) (focusSearch(), askSoon());
};
/** Whether `el` is the field. */
export const inSearch = (el: unknown) => !!el && el === box;
export function focusSearch() {
  due = !box;
  (box as unknown as HTMLElement | null)?.focus({ preventScroll: true }); // as a panel's title (sheet.tsx)
}

/** Searches for `text`: names at once, words after a pause in the typing. */
export function seek(text: string) {
  [q, at] = [text, 0];
  unsaid();
  askSoon();
  known.redraw();
}
function askSoon() {
  clearTimeout(typing);
  if (sought()) typing = setTimeout(() => void ask(sought()), 150); // mutate-skip: a pause, no boundary to test
}
async function ask(of: string) {
  under = known.story;
  const [status, body] = await known.api!(`/find?q=${encodeURIComponent(of)}`).catch(
    (e: Error) => [e.message, null] as const,
  );
  if (of !== sought()) return; // a late answer to an older search
  const again = said.of === of; // the world changed under it: the choice stays
  said =
    status === 200
      ? { of, lines: lines(body.hits, of), read: body.hits.length, total: body.total }
      : { of, lines: [], read: 0, total: 0, failed: `${status}` };
  if (said.lines.length && !again) at = 0; // the rows moved: never open one the author did not choose
  known.redraw();
}

const CUT = 80; // mutate-skip: uncalibrated design value
/** `words` from a little before what is searched for. */
function around(source: string) {
  const words = source.replace(/\[([^\]]*)\](\([^)]*\))?/g, '$1'); // a link as the player reads it
  const i = Math.max(0, words.toLowerCase().indexOf(sought().toLowerCase()) - CUT / 4);
  const from = i && words.indexOf(' ', i) + 1; // a whole word
  const cut = words.slice(from, from + CUT);
  return `“${from ? '…' : ''}${cut}${from + CUT < words.length ? '…' : ''}”`;
}
/** A line's row: its words, whose they are, and the page they are on: the thing's, else the file of every text. */
function spoken({ words, key = '', file = 'text.json' }: Line): Item {
  file = file.replace(/\.cut$/, '.json'); // a cutscene's lines stand beside the file that names it
  const facts = (file === 'facts.json' && known.story?.facts) || [];
  const [fact, twin] = facts.filter((f) => f.meaning === words);
  if (fact && !twin)
    // two that mean the same: the page of all facts, never the wrong one
    return {
      ...{ kind: 'words', label: around(words), detail: cap(kindOf(fact.ref)) },
      ...{ id: `facts:${fact.ref}`, ref: fact.ref },
    };
  const { thing, words: own } = key ? whose(key) : { thing: thingIn(file), words: fileSaid(file) };
  const named = thing?.name ?? own.split(' › ')[0]!; // not which of its words these are: that is the author's key
  const id = thing?.page ?? sheetFor(file, known.files);
  return {
    ...{ kind: 'words', label: around(words), detail: named, id, ref: thing?.ref },
    ...(!thing && key && { key }),
  };
}
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
/** The lines found, one whose words begin with what is sought first; not a name's own words again. */
function told(names: Set<string>): Item[] {
  const of = sought().toLowerCase();
  const begins = (w: string) =>
    ` ${w.toLowerCase()}`.split(/[^\p{L}\p{N}']+/u).some((x) => x.startsWith(of.split(' ')[0]!));
  return said.lines
    .filter((l) => !unwritten(l.words) && !names.has(l.words.toLowerCase()))
    .sort((a, b) => Number(begins(b.words)) - Number(begins(a.words)))
    .slice(0, 20) // mutate-skip: a list length
    .map(spoken);
}
/** Each kind the world has: its row on Project. */
function kinds() {
  const { first, rest } = kindList();
  return [...first, ...rest].map(({ id, name, also }): Item => ({
    ...{ kind: 'thing', label: name, key: also, detail: WORDS.every, id },
  }));
}
/** The rows found, best first; `listed` leaves out a command with nothing to act on. */
export function found(listed: (i: Item) => boolean): Item[] {
  const all = things();
  const names = all.map(({ name, key, kind, where, page, ref }): Item => ({
    ...{ kind: 'thing', label: name, key, id: page, ref },
    detail: [cap(kind.one), where].filter(Boolean).join(' · '),
  }));
  const beats = ((known.story && outlineOf(known.story)?.beats) ?? []).map(
    ({ n, title }): Item => ({
      ...{ kind: 'beat', label: WORDS.beat(n, title), detail: WORDS.detail, id: `beat:${n}` },
    }),
  );
  const pages = Object.entries(WORDS.pages).map(([id, label]): Item => ({
    kind: 'thing',
    label,
    detail: WORDS.page,
    id,
  }));
  const cart = load(FILE);
  const off = (cart ? lacking(cart.doc) : []).map(({ key }): Item => ({
    ...{ kind: 'thing', label: cap(HAS[key]!), key, detail: WORDS.off, id: PART + TURN.on },
  }));
  const set = seekable().map(({ label, key }): Item => ({
    ...{ kind: 'thing', label, key, detail: WORDS.pages[`def:${FILE}`], id: PART + label },
  }));
  const ranked = rank(sought(), [
    ...pages,
    ...kinds(),
    ...names,
    ...beats,
    ...off,
    ...set,
    ...COMMANDS.filter(listed),
  ]);
  const words = said.of === sought() ? told(new Set(all.map((t) => t.name.toLowerCase()))) : [];
  const command = (i: Item) => i.kind === 'command';
  // a fact is called by what it means: found by its name, its words are that name again
  const again = (i: Item) => i.id.startsWith('facts:') && ranked.some((r) => r.ref === i.ref);
  return [...ranked.filter((i) => !command(i)), ...words.filter((i) => !again(i)), ...ranked.filter(command)]; // prettier-ignore
}
const line = (key: string, words: string) => (
  <View key={key} style={row}>
    {note(words)}
  </View>
);
/** Up and Down choose among `n` rows. */
const step = (n: number) => (e: { nativeEvent: { key: string }; preventDefault?: () => void }) => {
  const by = { ArrowDown: 1, ArrowUp: -1 }[e.nativeEvent.key];
  if (!by) return;
  e.preventDefault?.();
  at = Math.max(0, Math.min(n - 1, at + by));
  known.redraw();
};
/** The field, then, while something is searched for, what is found: Up and Down choose a row, Enter opens it. */
export function searchRows(
  listed: (i: Item) => boolean,
  pick: (i: Item) => unknown,
  make: () => ReactNode,
) {
  // the world changed since: the words found may have too
  if (sought() && said.of === sought() && under !== known.story) void ask(sought());
  const rows = sought() ? found(listed) : [];
  const none = sought() && !rows.length && said.of === sought() && !said.failed; // the words searched too
  return [
    <View key="search" style={{ ...row, paddingVertical: space.sm }} /* room for the focus ring */>
      <TextInput
        ref={take}
        accessibilityLabel={WORDS.find}
        {...{ ...FINDS, ...CARET }}
        placeholder={WORDS.find}
        placeholderTextColor={ink('dim')}
        value={q}
        onChangeText={seek}
        onKeyPress={step(rows.length) as never}
        onSubmitEditing={() => rows[at] && void pick(rows[at])}
        style={{ ...inRow, flex: 1, ...RULED }} // mutate-skip: layout; ruled as about.tsx's Move field
      />
      {sought() ? act(WORDS.clear, () => (seek(''), focusSearch())) : null}
    </View>,
    ...rows.map((i, n) => (
      <View key={`found ${n}`} testID="loka-found" style={FOUND}>
        {act(i.label, () => void pick(i), undefined, i.id, n === at ? true : undefined, i.detail)}
      </View>
    )),
    sought() && said.of === sought() && said.total > said.read
      ? line('more', WORDS.more(said.read, said.total))
      : null,
    none ? line('none', WORDS.none(sought())) : null,
    none ? make() : null,
    sought() && said.of === sought() && said.failed
      ? line('failed', WORDS.failed(said.failed))
      : null,
  ];
}
const FOUND = { ...row, paddingBottom: space.sm }; // mutate-skip: layout
export { WORDS as SEARCH };
