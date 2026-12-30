// A room's own page (docs/system/book-ui.md, A room's own page), for one the player is not in: what its page holds in
// Build, in the same order. And what Build knows of the world, read again after each compile.
import { Text } from 'react-native';
import type { Story as Told } from '../../../../kernel/ts/play/storylist.ts';
import { buildType, size, space } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { ink, ROW } from './build.ts';
import type { Hooks } from './field.tsx';
import type { Ghost } from '../../../../kernel/ts/play/ghosts.ts';
import { sheets } from './sheet.tsx';
import { find, known, named, type Room } from './known.ts';
import { bear } from './newborn.ts';
import { calling, unread } from './fresh.tsx';
import { refusal, wire, type Node } from './roomedit.tsx';
import { given } from './given.ts';
import { roomPage } from './roompage.tsx'; // a cycle: read at render time only

type Story = {
  hash?: string;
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
  Object.assign(known, { redraw, open, close, api });
  const n = ++asked;
  void api?.('/story').then(
    ([status, json]) => {
      if (n !== asked) return;
      known.failed = status !== 200;
      if (status === 200) {
        const told = json as Story | null;
        known.rooms = Array.isArray(told?.map) ? told.map : [];
        known.nodes = told?.graph?.nodes ?? [];
        if (known.nodes.some((n) => `${n.kind}:${n.ref.split('/').at(-1)}` === known.born)) known.born = ''; // prettier-ignore
        known.files = told?.files ?? {};
        const compiled = told?.hash !== known.story?.hash;
        known.story = (told as Told | null) ?? undefined;
        known.hidden = told?.hidden ?? [];
        known.unlinkable = told?.unlinkable ?? {};
        bear(compiled);
      }
      redraw(); // a refusal or question still shows when the map does not come (a compile error)
    },
    // the server down: the page waits for the next message
    () => n === asked && ((known.failed = true), redraw()),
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
  ...buildType.strip,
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

/** The room's own page: its words, its ways out, who and what starts there, what happens there, and at its end what may be added and the
 * rest. */
sheets.room = {
  file: (key) => find(key)?.file ?? known.made[`room:${key}`],
  title: (key) => {
    const r = find(key);
    return r ? named(r) : calling('room', key, key.replaceAll('_', ' '), known.made[`room:${key}`]);
  },
  body: (key) => {
    const r = find(key);
    if (r) return roomPage(r);
    const file = known.made[`room:${key}`]; // no /story lists it yet
    if (!file && known.born !== `room:${key}`) return null;
    const first = file && known.first(file);
    return first ? [refusal(), ...first] : unread(`room:${key}`, file);
  },
};
