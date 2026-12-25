// A room's own page (docs/design/build-open-page.md; slice 7), for one the player is not in: what its page holds in
// Build, in the same order. And what Build knows of the world, read again after each compile.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { Story as Told } from '../../../../kernel/ts/play/storylist.ts';
import { size, space, type } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { ink, ROW } from './build.ts';
import type { Hooks } from './field.tsx';
import type { Ghost } from '../../../../kernel/ts/play/ghosts.ts';
import { act, sheets } from './sheet.tsx';
import { inspected } from './inspected.tsx'; // a cycle: read at render time only
import { find, known, named, type Room } from './known.ts';
import { refusal, wire, type Node } from './roomedit.tsx';
import { about } from './about.tsx';
import { given } from './given.ts';
import { happens } from './homes.tsx';
import { openIn } from './one.ts';
import { ways } from './ways.tsx';

type Story = {
  map?: Room[];
  graph?: { nodes?: Node[] };
  files?: Record<string, string>;
  hidden?: string[];
  unlinkable?: Record<string, string>;
};
// The latest /story request: a slower, older answer is dropped.
let asked = 0; // mutate-skip: any start value counts the same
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
        if (known.nodes.some((n) => `${n.kind}:${n.ref.split('/').at(-1)}` === known.born)) known.born = ''; // prettier-ignore
        known.files = told?.files ?? {};
        known.story = (told as Told | null) ?? undefined;
        known.hidden = told?.hidden ?? [];
        known.unlinkable = told?.unlinkable ?? {};
      }
      redraw(); // a refusal or question still shows when the map does not come (a compile error)
    },
    () => {}, // the server down: the page waits for the next message
  );
}

/** The text key of the page's own title, when `shown` is it; a `~` one is drawn tagged. */
export function titleOf(shown: string) {
  const r = find(known.here());
  if (!r || (r.title !== shown && !(unwritten(r.title) && unwritten(shown)))) return undefined;
  return (given?.canon() as { rooms?: Record<string, { name: string }> } | undefined)?.rooms?.[
    r.ref
  ]?.name;
}

/** A ghost line's sheet: its person's, item's or room's, else its definition's file (none unlisted). */
export function ghostSheet(g: Ghost) {
  if (g.kind === 'npc' || g.kind === 'item') return `${g.kind}:${g.key}`;
  if (g.kind === 'variant') return `room:${g.key}`;
  return known.files[g.ref] && `def:${known.files[g.ref]}`;
}

/** A pencil labelled `label` after a page title, pressed by touch, click, Enter or Space; `glyph`
 * and `lit` (else dim) draw the conversation's icons the same way (talk.tsx). `expanded`: one in the
 * margin, that opens in place (quiet.tsx, here.tsx). */
export function pen(label: string, press: () => void, glyph = '✎', lit = true, expanded?: boolean) {
  return (
    <Text
      key={label}
      testID={expanded === undefined ? undefined : 'loka-pen'}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-expanded={expanded} // the web draws no accessibilityState (act.tsx)
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={(e) => (e.stopPropagation(), press())} // not the title's own look
      {...({
        onKeyDown: (e: KeyboardEvent) =>
          (e.key === 'Enter' || e.key === ' ') &&
          (e.preventDefault(), e.stopPropagation(), press()),
      } as object)}
      style={{ ...(expanded === undefined ? PENCIL : MARGIN), color: ink(lit ? 'action' : 'dim') }}
    >
      <Text aria-hidden>{glyph}</Text>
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

// one in the page's margin: a touch box, its drawing at the box's left, in line with every other pencil (fieldstyle.ts BESIDE)
const MARGIN = {
  ...PENCIL,
  minHeight: size.touch,
  justifyContent: 'flex-start',
  paddingLeft: space.xs,
} as const; // mutate-skip: layout

let last: { ref: string; first?: ReactNode[] | null } | undefined; // the fields last drawn, and whose
/** The room's own page: its words, then what stands under them. */
sheets.room = {
  file: (key) => find(key)?.file,
  title: (key) => {
    const r = find(key);
    return r ? named(r) : key;
  },
  body: (key) => {
    const r = find(key);
    if (!r) return null;
    // moved to another area its file has a new path: its last fields stand while that one is read
    let first = r.file ? known.first(r.file) : null;
    if (first === undefined && last && last.ref === r.ref) first = last.first;
    last = { ref: r.ref, first };
    // a side open says its own refusal (ways.tsx)
    const head = [inspected(r.file, r.ref), openIn(key) ? null : refusal()];
    return first === undefined
      ? [...head, undefined]
      : [...head, first, ways(undefined, key), happens(r), about(r)];
  },
};
