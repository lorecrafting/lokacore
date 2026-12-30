// size: allow 450, a paragraph's field, the walk's lines, the double-click's field and the draft a line keeps share the field's module state
// Build's in-place field (docs/system/book-ui.md#author-mode; slice 1.3 of
// docs/rnd/in-game-builder-mode-2026-11-19.md §7): in Build a tap on a description's plain words
// opens a field on that line, through the Book seam; outside Build a double-click does (page.ts). A
// link inside keeps its own press. The edit rules are prose_rules.ts's. A release never holds this
// module (author/seam.test.ts looks for its `Unwritten: ` hint).
import { type ComponentProps, type ReactNode } from 'react';
import { Text, TextInput } from 'react-native';
import { ungapped } from '../../book/Text.tsx';
import { buildType } from '../../book/tokens.ts';
import { NAMED } from '../../../packages/game-view/line_words.ts';
import type { api } from './page.ts';
import { asSaved, noFieldNote, paragraphed, saving, unwritten, PEN } from '../prose_rules.ts';
import { ink } from './build.ts';
import { BESIDE, BLANK, CAPTION, CHOICE, face, FIELD, MARKED, NOTE, WORDS, GROWS } from './fieldstyle.ts'; // prettier-ignore
import { CARET, redrawn } from './hold.ts';
import { edits, flat, keyOf, owned, keysOf, LABEL, nameKey, partOf } from './linekey.ts';
import { dropLine, keepLine, keptLine, left, leftFields } from './linedraft.ts';
import { typeAhead, typeOut } from './ahead.ts';
import { whenLeft } from './focus.ts';
import { afterPress, settled } from './press.ts';
import { lineOf, PAGE, pressed, rows, withLine } from './pagelines.tsx';
import { DOWN, SILENT } from './known.ts';
import { strip } from './source.ts';

type Props = ComponentProps<typeof Text>;
type At = { file: string; line: number; was: string; words: string; scene?: true }; // scene: a `.scene` choice line
type Field = {
  key: string;
  id?: string; // its line's: the key, and a many-line page's line
  at?: At;
  draft: string;
  note?: string;
  shown?: string; // a note-only field on words two keys draw alike: no key, so drawn under these words
  tall?: number; // the line's drawn height when the field opened
  i?: number; // the line of a many-line page it opened (pagelines.tsx)
  choices?: [string, () => void][];
  keyed?: string; // its id, once Enter or Escape leaves it
};
export type Hooks = {
  on: () => boolean;
  seen: Map<string, string>; // words -> key, as panel.tsx binds them
  said: Map<string, string>; // key -> its source words
  redraw: () => void; // the Book's
  api: typeof api; // page.ts's, handed in by panel.tsx behind its require gate
  wrote: (w: Wrote) => void; // a saved write, for the strip's Undo chip
  unsee?: () => boolean; // ends Preview as (seeas.tsx); true when it was on
  pencil?: (shown: string, key?: string) => ReactNode; // after a person's or item's name
  title?: (shown: string, thing?: string) => string | undefined; // the key of the page's own title, when it is written there; `thing`: the name's, when it is one
  reveal?: (key: string) => string | undefined; // opens what the line `key` stands shut in (here.tsx); its words, none for no such line
  icons?: (key: string, words: () => void) => ReactNode; // a choice label's icon row (talk.tsx)
  scene?: (key: string) => Promise<At | undefined>; // a `.scene` choice label's line, else none
};
/** A saved write as /undo puts it back: its journal id, and the key and old words the Book shows at once. */
export type Wrote = { id: number; key: string; words: string; file: string };
let hooks: Hooks | undefined;
let field: Field | undefined;
let busy = false; // a /line or /edit in flight
let unconfirmed = new Set<string>();
const enc = encodeURIComponent;

export const attach = (given: Hooks) => void (hooks = given);
export const book = () => hooks!; // linkword.tsx's
/** A pushed message: the keys whose written words the last compile refused. */
export const heard = (keys: string[] = []) => void (unconfirmed = new Set(keys));

function blankName(p: Props): Props {
  return { ...p, accessibilityLabel: OPEN, style: [p.style, BLANK], children: hint('name') };
}
const OPEN = 'Unwritten name, open'; // as every Book link is named: it opens the thing
/** The seam's line: Build off or no key leaves it as drawn (but for a double-clicked line's field);
 * a link keeps its own press, an unwritten one drawn blank with its caption, Build off too (F5.1). */
export function line(p: Props, own?: string): Props {
  if (own) owned.add(own);
  const h = hooks;
  if (!h) return p;
  if (!h.on()) {
    const shown = flat(p.children);
    if (p.onPress && unwritten(shown)) return blankName(p);
    if (field?.shown === shown) return { ...p, children: [p.children, under(field.note!)] };
    const key = own ?? keyOf(h, shown);
    if (!key) return p;
    // only the open field draws; every other line is just counted (page.ts's `~ here`)
    if (LABEL.test(key) && key !== field?.key) return p; // off Build a label is neither walked nor counted
    if (key !== field?.key)
      return { ...p, ...({ ref: box(key, unwritten(shown), false) } as object) };
    return editable(h, p, key, shown, unwritten(shown));
  }
  const shown = flat(p.children);
  const blank = unwritten(shown);
  const drawn = keysOf(h, shown); // a title or a name: counted (page.ts's `here`), not walked
  // `=== 1` vs `> 0` is moot for the count: a `~` line's marks name one key; several only via `said` (written words)
  const counted = drawn.length === 1 ? ({ ref: box(drawn[0], blank, true) } as object) : {};
  if (p.onPress) return blank ? { ...blankName(p), ...counted } : p;
  if (p.accessibilityRole === 'header') {
    const thing = nameKey(h, shown);
    const own = h.title?.(shown, thing);
    if (own) {
      // within the heading, still one; `static`: its pencil stands in the page's margin, not beside centred words
      const at = { style: [face(p.style), { position: 'static' as const }], children: p.children };
      return { ...p, children: <Text key="own" {...editable(h, at, own, shown, blank)} /> };
    }
    const pen = h.pencil?.(shown, thing);
    if (pen || blank)
      return { ...p, ...counted, children: [blank ? hint('name') : p.children, pen] };
  }
  const key = own ?? keyOf(h, shown);
  return key ? editable(h, p, key, shown, blank) : p;
}
/** The room line `r` as a line of the page, edited in place (here.tsx). */
export function ownLine(r: { key: string; words: string }, style: object) {
  const h = hooks;
  if (!h) return null;
  h.said.set(r.key, r.words); // edit's words
  owned.add(r.key);
  const shown = r.words.replace(NAMED, '$1'); // as the page draws it
  const own = editable(h, { style, children: shown }, r.key, shown, unwritten(r.words));
  return (
    <Text key={`room ${r.key}`} {...own}>
      {ungapped(own.children)}
    </Text>
  );
}
/** Line `p` that draws key `key` whole: its field when open, else a press that opens it. A choice's
 * label is inside its card, which plays: the label takes no press, its words icon opens the field. */
function editable(h: Hooks, p: Props, key: string, shown: string, blank: boolean): Props {
  const name = owned.has(key) ? 'line' : key.slice(key.lastIndexOf('.') + 1);
  const label = LABEL.test(key);
  const many = PAGE.test(key) && shown.includes('\n'); // each line its own press (pagelines.tsx)
  const part = partOf(h.said.get(key) ?? '', shown); // open, all the words stand in the first one's place
  if (part > 0 && field?.key === key && field.at) return { ...p, children: null };
  if (field?.key === key && field.at && !many)
    return {
      ...p,
      ...({ ref: box(key, blank, true) } as object), // still drawn (page.ts's `here`), not walked
      children: open(h, field, field.at, name, p),
      ...(label && ({ onPress: stop, onKeyDown: stop } as object)), // in a card: not the card's
    };
  const marked = unconfirmed.has(key);
  const press = () => void edit(h, key);
  const opened =
    field?.key === key && field.at && ([field.i!, open(h, field, field.at, name, p)] as const);
  const walk = (i: number) => box(`${key}\n${i}`, false, false); // each line, not the page, walked
  const lines = many && rows(shown, marked, (i) => edit(h, key, i), walk, opened || undefined);
  const own = {
    ref: box(key, blank, label || many || part > 0), // 19.4
    style: [p.style, blank && !label && BLANK, marked && MARKED],
    children: [
      !label && !many && part < 1 && pencil(),
      PAGE.test(key) && (
        <Text key="page" style={CAPTION}>{`page ${Number(PAGE.exec(key)![1]) + 1}\n`}</Text>
      ),
      // a label's rule sits under its words, not under the icon row after them
      blank ? hint(name, label) : lines || p.children,
      field?.key === key && !field.at && field.note && under(field.note),
      label && h.icons?.(key, press),
    ],
  };
  if (label || many) return { ...p, ...own };
  return { ...p, ...pressed(blank ? `Unwritten ${name}` : shown, marked, press), ...own };
}
const pencil = () => (
  <Text key="pen" aria-hidden style={BESIDE}>
    {PEN}
  </Text>
);
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
const keep = (e: { preventDefault: () => void }) => e.preventDefault();
/** An unwritten line's name in place of its `~` (ruling 9). */
const hint = (name: string, ruled = false) => (
  <Text key="blank" style={[{ ...buildType.note, color: ink('dim') }, ruled && BLANK]}>
    {name}
  </Text>
);
/** Each line's drawn box, read when its field opens: the field takes its height, so nothing below
 * moves (19.4). Not onLayout: RN-web fires it on first layout only, often before Build is on.
 * ponytail: native Text has no getBoundingClientRect, so its field keeps its own rows. */
type Box = Partial<HTMLElement>;
// by box, not key: two lines may draw one key, and one's unmount must not drop the other (loka-hcnlh.150)
export const boxes = new Map<Box, { key: string; blank: boolean; label: boolean }>(); // page.ts's too
let due = ''; // the line whose field a key shut: it takes the focus as it is drawn again
const box = (key: string, blank: boolean, label: boolean) => {
  let drawn: Box | undefined;
  return (n: Box | null) => {
    if (!n) return void boxes.delete(drawn!);
    boxes.set((drawn = n), { key, blank, label });
    if (due && key === due) ((due = ''), whenLeft(() => n as HTMLElement));
  };
};
const under = (note: string) => <Text key="note" style={CAPTION}>{`\n${note}`}</Text>;
/** Build is on: off it the lines are counted, not walked (their Text takes no focus). */
export const building = () => !!hooks?.on();
/** The lines a walk key steps through (page.ts), in page order: the unwritten ones, or every one
 * but a choice's label (its card's press is the card's). */
export const walkable = (todoOnly: boolean) =>
  [...boxes]
    .filter(([, b]) => !b.label && (!todoOnly || b.blank))
    .map(([n]) => n as HTMLElement)
    .sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1)); // 4: b follows a
/** A phone has no Enter or Esc to read about: it shows these acts in place of the caption. */
const coarse = () => globalThis.matchMedia?.('(pointer: coarse)').matches;
// a fetch that never reached the server
export const down = (): [number, string] => [0, SILENT];

/** Where the files hold `key`'s line `words`: a `.scene` choice's, else /line's answer. */
export const read = (h: Hooks, key: string, words: string): Promise<[number, any]> =>
  Promise.resolve(h.scene?.(key))
    .then((s): [number, any] | Promise<[number, any]> =>
      s ? [200, s] : h.api(`/line?key=${enc(key)}&words=${enc(words)}`),
    )
    .catch(down);
async function edit(h: Hooks, key: string, i = 0, there = () => true) {
  if (h.unsee?.()) return; // the words Preview as shows are not the key's: a tap first shows them again
  const said = field?.note;
  await settled(); // the box this press left saves first
  if (busy || (field?.note && field.note !== said)) return; // its words were refused, and it now says why
  busy = true;
  const words = h.said.get(key) ?? '';
  const its = lineOf(key, words, i) === words ? key : `${key}\n${i}`; // a page's line i: its own box (`walk`)
  const tall = [...boxes].find(([, b]) => b.key === its)?.[0].getBoundingClientRect?.().height;
  const [status, at] = await read(h, key, lineOf(key, words, i));
  busy = false;
  if (!there()) return; // cancelled, or the author gone on, while it was read
  const kept = status === 200 ? keptLine(its, at.words) : undefined;
  const f: Field = (field =
    status === 200
      ? {
          key,
          id: its,
          at: kept ? { ...at, words: kept.over } : at, // until Keep mine, still typed over those
          draft: kept?.typed ?? (unwritten(at.words) ? '' : at.words),
          tall,
          i,
        }
      : {
          key,
          draft: '',
          note:
            status === 502
              ? DOWN
              : status
                ? noFieldNote(key, typeof at === 'string' ? at : undefined)
                : at,
        });
  if (kept && kept.over !== at.words) conflict(h, f, [200, at]);
  draw(h);
}
const ids = () => left(field?.id).map((l) => l.id) + '';
let listed = ''; // the lines the strip and Checks drew last as left
const draw = (h: Hooks) => (h.redraw(), listed !== (listed = ids()) && strip.redraw()); // the strip too
/** The lines left with what was typed in them unsaved (Checks' first rows), or just discarded. */
export const unsaved = () => ((listed = ids()), left(field?.id));
export const notSaved = () => unsaved().filter((l) => !l.dropped).length + leftFields().length;
/** Drops each line's words the file already holds: saved, but a reload or a restart cut off the answer.
 * Asks for the words typed over first: another line may hold the typed ones. */
export async function settle() {
  for (const { id, over, typed, dropped } of left(field?.id)) {
    if (dropped) continue;
    const [key] = id.split('\n');
    let [status, at] = await read(hooks!, key, over);
    if (status === 404) [status, at] = await read(hooks!, key, typed);
    if (status !== 200 || at.words !== typed || field?.id === id) continue;
    keptLine(id, typed);
    strip.redraw();
  }
}
/** A double-click outside Build (page.ts) on line `i` of the Text drawing `shown`: its field. */
export function opens(shown: string, i = 0) {
  const h = hooks;
  if (!h || h.on()) return false;
  if (keysOf(h, shown).length > 1) {
    // words two keys draw alike: opening one would write the other's line, so say why none opens
    field = { key: '', shown, draft: '', note: noFieldNote(undefined) };
    draw(h);
    return true;
  }
  const key = keyOf(h, shown);
  if (key) void edit(h, key, i);
  return !!key;
}
/** Whether this page draws `key` as a field, as keyOf draws; a room line's words are read to see that they are blank, so it
 * is on the page only where its box is. */
export const onPage = (key: string) =>
  edits(key) &&
  !!hooks &&
  [...hooks.seen.values()].includes(key) &&
  (!owned.has(key) || [...boxes.values()].some((b) => b.key === key));
/** A Checks row's line (a many-line page's line `i`): its field, else (false) the source in the
 * editor, `refused` told why not. No page binds a room line: Build draws it, under its sentence. */
export function go(key: string, refused: (note: string) => void = () => {}, i = 0) {
  const h = hooks!; // install attaches it before Build can open the Checks sheet
  const shut = onPage(key) ? undefined : h.reveal?.(key);
  if (shut !== undefined) h.said.set(key, shut);
  const here = shut !== undefined || onPage(key);
  if (here) void edit(h, key, i);
  else
    void h.api('/open', { key, words: h.said.get(key) ?? '' }).then(([status]) => {
      // a 404 is stale words: the compile moved on since this page drew, so /open has no line
      if (status !== 200)
        refused(status === 404 ? STALE : `The editor could not open that line (HTTP ${status}).`);
    });
  return here;
}
const EMPTY = 'Nothing is written here now.';
export const STALE = 'Out of date: this line changed since the last compile.';
/** A pushed message's changed files: the open field's file changed, and its line with it, opens
 * the notice unasked. */
export function changed(files: { file: string }[] = []) {
  const [h, f] = [hooks, field];
  if (!h || !f?.at || f.choices || busy || !files.some((c) => c.file === f.at!.file)) return;
  void theirs(h, f).then((t) => field === f && t[1]?.was !== f.at!.was && conflict(h, f, t));
}
/** Build turned on or off: no field stays open, and the Book redraws its lines. What is typed is saved first,
 * where the press that left it is what shuts it; refused, it is kept, and Checks lists it. */
export const shut = () => hooks && (void settled(), close(hooks));
const close = (h: Hooks) => ((due = field?.keyed ?? ''), (field = undefined), draw(h));
const keyed = (f: Field) => ((f.keyed = f.id), f);
const done = (h: Hooks, f: Field) => (dropLine(f.id!), close(h)); // nothing to keep: saved, or cancelled
function say(h: Hooks, f: Field, note: string, choices?: Field['choices']) {
  Object.assign(f, { note, choices, keyed: undefined });
  h.redraw();
}
async function save(h: Hooks, f: Field): Promise<boolean | void> {
  if (busy || field !== f || f.choices) return; // a blur from pressing Keep mine saves nothing; true: it closed the field
  const at = f.at!;
  const draft = asSaved(f.key, at.file, f.draft, at.words);
  // ruling 9: an unwritten line left empty stays `~`
  const choice = unwritten(at.words) && !draft.trim() ? 'unchanged' : saving(draft, at.words);
  if (choice === 'unchanged') return (done(h, f), true);
  if (choice === 'empty')
    return say(h, f, EMPTY, [
      ['Leave it unwritten', () => ((f.draft = '~'), (f.choices = undefined), void save(h, f))],
      ['Put the words back', () => done(h, f)],
    ]);
  const page = (line: string) => withLine(f.key, h.said.get(f.key), f.i, line); // shown at once
  busy = true;
  h.redraw(); // read-only while it saves: words typed now would be lost when the save closes it
  const { file, line, was } = at;
  const shown = page(draft); // a many-line page's whole words; no key for any other
  const sent = { file, line, was, words: draft, key: f.key, ...(shown && { shown }) };
  const [status, answer] = await h
    .api(
      ...((at.scene // a `.scene` choice's words: its reword (decision 11; /set takes no label)
        ? ['/restructure', { file, was, op: { reword: { line, words: draft } }, carry: [] }]
        : ['/edit', sent]) as [string, object]),
    )
    .catch(down)
    .finally(() => (busy = false));
  if (status === 200) {
    dropLine(f.id!); // first: `wrote` draws the strip
    h.wrote({ id: answer.id, key: f.key, words: page(at.words) ?? at.words, file });
  }
  if (field !== f) return; // closed (Esc, a sheet) while it saved
  if (status === 200) return (close(h), true); // the server sends the new words at once (kernel/ts/play/told.ts)
  if (status !== 409) return failed(h, f, status, answer);
  conflict(h, f, await theirs(h, f));
}
/** A save not taken: a stopped server's can be tried again, its words kept in the field. */
const failed = (h: Hooks, f: Field, status: number, answer: unknown) =>
  status && status !== 502
    ? say(h, f, typeof answer === 'string' ? answer : `Not saved (${status}).`)
    : say(h, f, `Not saved, and kept here. ${status ? DOWN : answer}`, [
        ['Try again', () => ((f.choices = undefined), void save(h, f))],
        ['Cancel', () => done(h, f)],
      ]);
/** The field's line as the file has it now. */
const theirs = (h: Hooks, f: Field): Promise<[number, At | undefined]> =>
  f.at!.scene
    ? h.scene!(f.key).then((t) => [200, t])
    : h.api(`/line?key=${enc(f.key)}&words=${enc(f.at!.words)}`);
function conflict(h: Hooks, f: Field, [got, now]: [number, At | undefined]) {
  const words = f.at!.words;
  if (got !== 200 || !now)
    return say(h, f, 'Changed on disk since you opened it.', [
      ['Open source', () => (void h.api('/open', { key: f.key, words }), close(h))],
    ]);
  say(h, f, `Changed on disk since you opened it. ${now.words}`, [
    ['Keep mine', () => ((f.at = now), (f.choices = undefined), void save(h, f))],
    ['Take theirs', () => done(h, f)],
  ]);
}

/** The open field in the line's own Text: the source words, then its caption or notice. */
// size: allow 42, one box and all it is given
function open(h: Hooks, f: Field, at: At, name: string, p: Props) {
  const breaks = paragraphed(f.key, at.file, at.words); // Enter makes one, and leaving saves
  return [
    <TextInput
      key="field"
      id={f.id} // back.ts finds it by it
      autoFocus
      {...CARET}
      ref={redrawn()}
      multiline // the line wraps as the Book drew it
      {...(!breaks && { blurOnSubmit: true, onSubmitEditing: () => void save(h, keyed(f)) })}
      defaultValue={f.draft}
      editable={!busy}
      placeholder={`Unwritten: ${name}`}
      accessibilityLabel={name}
      onFocus={() => typeOut(f.id!)}
      onChangeText={(d) => (
        keepLine(f.id!, at.words, asSaved(f.key, at.file, d, at.words)),
        void (f.draft = d),
        f.note === EMPTY && Object.assign(f, { note: undefined, choices: undefined }) // typed on: it saves as ever
      )}
      onBlur={() => afterPress(() => save(h, f))}
      onKeyPress={(e) => {
        const k = e.nativeEvent as { key: string; shiftKey?: boolean };
        if (k.key === 'Escape') done(h, keyed(f));
        if ((k.key === 'Tab' || (k.key === 'Enter' && !breaks && unwritten(at.words))) && !k.shiftKey) void onto(h, f, e); // prettier-ignore
        if (k.key === 'Enter' && k.shiftKey && !breaks) e.preventDefault(); // one line
      }}
      style={[p.style, FIELD, breaks ? { ...GROWS, minHeight: f.tall } : { height: f.tall }]}
    />,
    (f.note || !coarse()) && (
      <Text key="note" style={f.choices ? NOTE : CAPTION}>
        {`${f.note ?? `${breaks ? 'Click away to save' : 'Enter saves'} · Esc cancels`}`}
      </Text>
    ),
    ...acts(h, f).map(([label, run]) => (
      <Text key={label} accessibilityRole="button" onPress={run} {...KEEP} style={CHOICE}>
        {label}
      </Text>
    )),
  ];
}
/** Tab from a thing's name goes on to its words under it, as in any form, once it is saved; one refused or left empty keeps the field. */
async function onto(h: Hooks, f: Field, e: { preventDefault: () => void; target: unknown }) {
  const id = boxes.get(walkable(false).find((n) => (e.target as Node).compareDocumentPosition(n) & 4)!)?.key; // prettier-ignore
  if (!/\.(title|name|short)(_\w+)?$/.test(f.key) || !id?.startsWith(f.key.replace(/\w+$/, ''))) return; // prettier-ignore
  e.preventDefault();
  const [key, i = 0] = id.split('\n'); // a page's line (`walk`)
  const at = { id, file: f.at!.file, words: lineOf(key, h.said.get(key) ?? '', +i) };
  await typeAhead(e.target as HTMLElement, at, async (there) => {
    if ((await save(h, f)) && !field && there()) await edit(h, key, +i, there);
    return field?.at && field.id;
  });
  draw(h); // lists what is kept, if it did not open
}
const KEEP = { onMouseDown: keep } as object; // keeps the focus: a blur would save before Cancel
/** The presses under the field: a notice's choices, or a phone's Save and Cancel. */
const acts = (h: Hooks, f: Field): NonNullable<Field['choices']> =>
  f.choices ??
  (coarse()
    ? [
        [WORDS.save, () => void save(h, f)],
        [WORDS.cancel, () => done(h, f)],
      ]
    : []);
