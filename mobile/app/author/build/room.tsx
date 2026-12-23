// The Room sheet and the room title's pencil that opens it (design §7, slice 2.1); its edits are
// roomedit.tsx's.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { MapRoom } from '../../../../kernel/ts/play/map.ts';
import type { Story as Told } from '../../../../kernel/ts/play/storylist.ts';
import { size, space, type } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { ink, ROW } from './build.ts';
import type { Hooks } from './field.tsx';
import type { Ghost } from '../../../../kernel/ts/play/ghosts.ts';
import { ghostRows } from './seeas.tsx';
import { act, sheets } from './sheet.tsx';
import { CONTROL } from './pane.tsx';
import { note } from './note.tsx';
import { inspected } from './inspected.tsx'; // a cycle: read at render time only
import { doc, referrers } from './thing.tsx'; // a cycle: read at render time only
import { barred, exitActs } from './exits.tsx';
import { foot, grows, inRow, refusal, row, wire, type Node, type Template } from './roomedit.tsx';
import { joinTo, moveTo } from './roomfields.tsx';

// placeholders: the owner writes these words
const WORDS = {
  edit: (title: string) => `Edit ${title}`,
  exits: (n: number) => (n === 1 ? '1 exit' : `${n} exits`),
  dark: 'dark',
  variants: (n: number) => (n === 1 ? '1 variant' : `${n} variants`),
  dot: ' · ',
  fields: 'Fields',
};
type Room = MapRoom; // /story's `map` (kernel/ts/play/story.ts `rooms`)
/** The header line (§4.3 item 2; the sheet's head is inspected.tsx's, above it): `dark · N variants · N exits`, each absent part left
 * out; dark and the variants open the room's Fields, where their blocks are. */
function summary(r: Room) {
  const text = { ...inRow, color: ink('dim') }; // the row pads the edge; parts and dots dim
  const d = r.file ? doc(r.file) : undefined;
  const def = () => known.open(`def:${r.file}`);
  const n = Array.isArray(d?.variants) ? d.variants.length : 0;
  const parts = [
    d?.dark === true && act(WORDS.dark, def),
    n > 0 && act(WORDS.variants(n), def, undefined, 'variants'),
    <Text key="exits" style={text}>
      {WORDS.exits(r.exits.length)}
    </Text>,
  ].filter(Boolean);
  return (
    <View key="summary" style={row}>
      {parts.flatMap((p, i) =>
        i
          ? [
              <Text key={`dot ${i}`} style={text}>
                {WORDS.dot}
              </Text>,
              p,
            ]
          : [p],
      )}
    </View>
  );
}

/** The last /story (the notebook's Story tab reads it whole), its rooms, graph nodes (the keys a new definition must not take) and source file
 * per node ref; /templates' abstract NPCs and items; the Book's redraw, a sheet's open and the api. */
export const known = {
  rooms: [] as Room[],
  nodes: [] as Node[],
  files: {} as Record<string, string>,
  story: undefined as Told | undefined,
  said: [] as unknown[], // the last pushed compile's diagnostics, a new file's too (Build.tsx hear; the Checks tab's)
  hidden: [] as string[], // skills no add menu offers (story.ts `hidden`)
  unlinkable: {} as Record<string, string>, // dialogues no then may name, with why (story.ts `unlinkable`)
  held: [] as Template[],
  redraw: () => {},
  open: (_id: string) => {},
  here: (): string | undefined => undefined, // the Book's room key (Build.tsx sets it)
  first: (
    _file: string,
    _fields?: string[],
    _spot?: string,
    _empty?: string[],
  ): ReactNode[] | undefined => [], // a sheet's Name and Description fields (or those named), undefined while read (generic.tsx sets it)
  api: undefined as Hooks['api'] | undefined,
};
let listed: object | undefined; // the /story the templates were asked under

/** /templates' abstract NPCs and items, asked again once under each new /story; then the Book redraws. */
export function held() {
  if (listed !== known.files) {
    listed = known.files;
    void known.api?.('/templates').then(
      ([status, all]) =>
        status === 200 && Array.isArray(all) && ((known.held = all), known.redraw()),
      () => {}, // the server down: Add offers no templates until the next /story
    );
  }
  return known.held;
}
type Story = {
  map?: Room[];
  graph?: { nodes?: Node[] };
  files?: Record<string, string>;
  hidden?: string[];
  unlinkable?: Record<string, string>;
};
// The latest /story request: a slower, older answer is dropped.
let asked = 0; // mutate-skip: any start value counts the same
export const find = (key: string | undefined) => known.rooms.find((x) => x.key === key);
// An unwritten title shows the key, never `~` (ruling 9).
export const named = (r: Room) =>
  unwritten(r.title)
    ? r.key
    : known.rooms.some((o) => o.key !== r.key && o.title === r.title)
      ? `${r.title} (${r.key})` // two rooms in the same words
      : r.title;

/** Reads the map again; `redraw` once it has come. `close` shuts a sheet by id (a deleted room's),
 * `open` opens one (a new person's). */
export function story(
  api: Hooks['api'] | undefined,
  redraw: () => void,
  close: (id: string) => void,
  open = (_id: string) => {},
) {
  wire(api, () => story(api, redraw, close, open), close);
  Object.assign(known, { redraw, open, api });
  const n = ++asked;
  void api?.('/story').then(
    ([status, json]) => {
      if (n !== asked) return;
      if (status === 200) {
        const told = json as Story | null;
        known.rooms = Array.isArray(told?.map) ? told.map : [];
        known.nodes = told?.graph?.nodes ?? [];
        known.files = told?.files ?? {};
        known.story = (told as Told | null) ?? undefined;
        known.hidden = told?.hidden ?? [];
        known.unlinkable = told?.unlinkable ?? {};
      }
      redraw(); // a refusal or question still shows when the map does not come (a compile error)
    },
    () => {}, // the server down: the pencil waits for the next message
  );
}

/** The pencil after the room page's own title (`here`'s), which opens its Room sheet. */
export function pencil(shown: string, here: string | undefined, open: (id: string) => void) {
  const r = find(here);
  if (!r || (r.title !== shown && !(unwritten(r.title) && unwritten(shown)))) return undefined; // `~` is drawn tagged
  return pen(WORDS.edit(named(r)), () => open(`room:${r.key}`));
}

/** A ghost line's sheet: its person's, item's or room's, else its definition's file (none unlisted). */
export function ghostSheet(g: Ghost) {
  if (g.kind === 'npc' || g.kind === 'item') return `${g.kind}:${g.key}`;
  if (g.kind === 'variant') return `room:${g.key}`;
  return known.files[g.ref] && `def:${known.files[g.ref]}`;
}

/** A pencil labelled `label` after a page title, pressed by touch, click, Enter or Space; `glyph`
 * and `lit` (else dim) draw the conversation's icons the same way (talk.tsx). `expanded`: one within a
 * sentence, that opens in place (here.tsx). */
export function pen(label: string, press: () => void, glyph = '✎', lit = true, expanded?: boolean) {
  return (
    <Text
      key={label}
      testID={expanded === undefined ? undefined : 'loka-pen'}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={(e) => (e.stopPropagation(), press())} // not the title's own look
      {...({
        onKeyDown: (e: KeyboardEvent) =>
          (e.key === 'Enter' || e.key === ' ') &&
          (e.preventDefault(), e.stopPropagation(), press()),
      } as object)}
      style={{ ...(expanded === undefined ? PENCIL : INLINE), color: ink(lit ? 'action' : 'dim') }}
    >
      {glyph}
    </Text>
  );
}
const PENCIL = {
  ...type.control,
  display: 'inline-flex' as 'flex', // web: an inline box can take the touch size
  minWidth: size.touch,
  minHeight: ROW,
  alignItems: 'center',
  justifyContent: 'center',
  verticalAlign: 'middle',
} as const;

// an inline box's padding takes a press and leaves the sentence's lines where they were
// (what follows, a comma, stands where it would without it)
const INLINE = {
  ...type.control,
  paddingHorizontal: space.sm,
  marginRight: -space.sm,
  paddingVertical: space.xs,
} as const; // mutate-skip: layout

let last: { ref: string; first?: ReactNode[] | null } | undefined; // the fields last drawn, and whose
/** The Room sheet: a refusal, its summary, its exits with their actions, `＋`, Move and Delete. */
// Every exit's acts stand under the last's: its name has a column, and on a phone gives way (to two lines) before they do.
const WAY = { ...CONTROL, flexBasis: '45%', flexShrink: 1 } as const; // mutate-skip: layout
const ACTS = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  maxWidth: '70%', // mutate-skip: layout; the four fit a phone's, and why one is greyed, which is long, wraps in it
  columnGap: space.sm,
} as const;
sheets.room = {
  file: (key) => find(key)?.file,
  title: (key) => {
    const r = find(key);
    return r ? named(r) : key;
  },
  body: (key) => {
    const r = find(key);
    if (!r) return null;
    const text = { ...type.small, color: ink('fg'), paddingHorizontal: space.md };
    // moved to another area its file has a new path: its last fields stand while that one is read
    let first = r.file ? known.first(r.file) : null;
    if (first === undefined && last && last.ref === r.ref) first = last.first;
    last = { ref: r.ref, first };
    if (first === undefined) return [inspected(r.file, r.ref), refusal()];
    return [
      inspected(r.file, r.ref),
      refusal(),
      first,
      summary(r),
      ...r.exits.map((e) => {
        const to = find(e.to);
        return (
          <View key={e.dir} style={{ ...row, flexWrap: 'nowrap' }}>
            <View style={WAY}>
              <Text style={inRow}>{`${e.dir} → ${to ? named(to) : e.to}`}</Text>
              {note(barred(r, e.dir, known.rooms))}
            </View>
            <View style={ACTS}>{exitActs(r, e.dir, known.rooms, known.nodes)}</View>
          </View>
        );
      }),
      ...ghostRows(r.key, known.open, ghostSheet),
      grows(r, known.nodes, known.rooms, known.open),
      joinTo(r, known.rooms),
      moveTo(r),
      r.file ? (
        <View key="fields" style={row}>
          {act(WORDS.fields, () => known.open(`def:${r.file}`))}
        </View>
      ) : null,
      foot(r.key, r.file, `room:${r.key}`, r.file ? referrers(r.file) : undefined),
    ];
  },
};
