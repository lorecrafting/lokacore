// The World tab's Worlds (slice 6.3b): GET /world's list, a press
// switches to that world, or a new one, blank or a copy of a listed one (POST /world, worlds.ts).
// The watcher restarts on it, so the Book waits for /world to name it, then reloads holding nothing
// of the world left: no place, pinned start, open sheet or Undo chip (journal ids restart). Typed words
// stay with their world, shown again when it is opened again (formwrite.ts).
import { Text, TextInput, View } from 'react-native';
import { keyOf, untaken } from '../../../../kernel/ts/play/keys.ts';
import { size, space } from '../../book/tokens.ts';
import { ink, keep } from './build.ts';
import { RULED } from './fieldstyle.ts';
import { drafts } from './formwrite.ts';
import { known } from './known.ts';
import { asksFirst } from './linedraft.ts';
import { inRow, refusal, row, run, tell } from './roomedit.tsx';
import type { Value } from './quiet.tsx';
import { card, rowOf } from './settingsrows.tsx';
import { joined } from './worldtab.tsx';
import { act } from './sheet.tsx';

// placeholder: the owner writes these words
export const WORDS = {
  tab: 'Worlds',
  name: 'the new world’s name',
  blank: 'New world',
  first: 'Type the new world’s name first.',
  blankOne: 'a blank world',
  copyThis: 'a copy of this one',
  copyOther: 'a copy of another',
  stuck: (name: string) => `${name} did not open: see the watcher's terminal`,
  updating: (name: string) => `Opening ${name}…`,
  wait: 'One world at a time: wait for this one to open',
  sample: 'a sample',
};
type Worlds = { current: string; worlds: { name: string; title: string }[] };
// the world left's keys (panel.tsx PLACE, play.tsx START, Build.tsx KEPT, map.tsx PICKED, scene.tsx ROW)
const LEFT = [
  'loka-place',
  'loka.editor.start',
  'loka-build-undo',
  'loka-build-map',
  'loka-build-row',
];
let all: Worlds | undefined;
let asked = false;
const naming = (on: string) => `new world ${on}`; // the draft of the new world's name, by the page it is typed on
let opening = ''; // the world a switch waits on
// a sampler is a mechanic's demonstration, not a world to author (lantern_proof: worlds.ts FROZEN)
const sample = (name: string) => name.endsWith('_sampler');

/** Switches to `sent.name` (made first when `new`); true once /world names it, false after a minute. */
async function go(sent: { name: string; new?: true; from?: string; title?: string }) {
  const [status, told] = await known.api!('/world', sent);
  if (status !== 200) return String(told ?? status);
  opening = sent.name;
  known.redraw();
  for (let i = 0; i < 200; i++) {
    await new Promise((r) => setTimeout(r, 300));
    const [, now] = await known.api!('/world').catch(() => []);
    if (now?.current !== sent.name) continue;
    // cleared last: a step or a draw while the watcher restarts writes them again
    LEFT.forEach((k) => localStorage.removeItem(k));
    keep(localStorage, { on: true });
    opening = '';
    if (sent.new) ['project', 'worlds'].forEach((on) => drafts.delete(naming(on)));
    globalThis.removeEventListener?.('beforeunload', asksFirst); // what is typed is kept for this world (formwrite.ts)
    return void location.reload();
  }
  opening = '';
  return WORDS.stuck(sent.name);
}

/** GET /world, once; the server down or refusing, asked again on the next draw. */
function ask() {
  asked = true;
  void known.api?.('/world').then(
    ([status, w]) => (status === 200 ? ((all = w), known.redraw()) : (asked = false)),
    () => (asked = false),
  );
}

/** The line a switch shows while it waits on the watcher. */
const opened = () =>
  opening ? (
    <Text key="opening" style={{ ...inRow, paddingHorizontal: space.md }}>
      {WORDS.updating(opening)}
    </Text>
  ) : null;

// the sent body read at the press: the name field does not redraw as it is typed
const pick = (sent: () => Parameters<typeof go>[0]) => () =>
  opening ? tell(WORDS.wait) : void run(() => go(sent()));

let wanted = ''; // where the cursor goes to the new world's name when it is next drawn
/** Asks for the new world's name (New world found by its words, or pressed with none). */
export const askWorld = (on = 'project') => (
  (wanted = on),
  drafts.has(naming(on)) || drafts.set(naming(on), ''),
  known.redraw()
);
/** A new world called as typed, in a folder of a like name: blank, or a copy of world `from`. */
const make = (on: string, from?: string) => () => {
  const title = drafts.get(naming(on))?.trim();
  if (!title) return (askWorld(on), tell(WORDS.first));
  const folders = all?.worlds.map((w) => w.name) ?? [];
  const folder = untaken(keyOf(title, 'world'), folders);
  pick(() => ({ name: folder, new: true, title, ...(from && { from }) }))();
};
/** The new world's name, and its New: here, and at the end of Project's `＋ Add something`, where the name is asked once New is pressed. */
export const newWorld = (on = 'project') => {
  if (!asked) ask(); // the folders taken
  return [
    (on !== 'project' || drafts.has(naming(on))) && (
      <TextInput
        key="world name"
        ref={(e) => void (e && wanted === on && ((wanted = ''), e.focus()))}
        accessibilityLabel={WORDS.name}
        placeholder={WORDS.name}
        placeholderTextColor={ink('dim')}
        defaultValue={drafts.get(naming(on))}
        onChangeText={(v) => void drafts.set(naming(on), v)}
        onSubmitEditing={make(on)}
        style={{ ...inRow, flex: 1, minWidth: 4 * size.touch, ...RULED }} // mutate-skip: layout; ruled as about.tsx's Move field
      />
    ),
    act(WORDS.blank, make(on), undefined, 'new world'),
  ];
};

/** A world's title, with its folder when another's is the same. */
const called = (w: Worlds['worlds'][number]) =>
  all!.worlds.some((o) => o !== w && o.title === w.title) ? `${w.title} (${w.name})` : w.title;
const pressed = (text: string, key: string, press: () => void): Value => ({
  ...{ text, key, open: false, press },
});
const theirs = (list: Worlds['worlds']) =>
  list.map((w) =>
    pressed(
      called(w),
      `world ${w.name}`,
      pick(() => ({ name: w.name })),
    ),
  );
const each = (list: Value[]) => (
  <View style={row}>{list.map((v) => act(v.text, v.press, undefined, v.key))}</View>
);
/** The world this is, the others to open, the samplers in a card of their own, and a new one: blank, or a copy of any. */
export function worldRows() {
  if (!asked) ask();
  const here = all?.worlds.find((w) => w.name === all!.current);
  const others = all?.worlds.filter((w) => w !== here) ?? [];
  const [real, samples] = [others.filter((w) => !sample(w.name)), others.filter((w) => sample(w.name))]; // prettier-ignore
  const copy = (w: Worlds['worlds'][number], text = called(w)) =>
    pressed(text, `copy ${w.name}`, make('worlds', w.name));
  const open = [...theirs(real), ...(samples.length ? [card(WORDS.sample)] : [])];
  const start = [
    pressed(WORDS.blankOne, 'blank world', make('worlds')),
    ...(here ? [copy(here, WORDS.copyThis)] : []),
    ...(others.length ? [card(WORDS.copyOther)] : []),
  ];
  return [
    refusal(),
    opened(),
    all &&
      rowOf(
        WORDS.tab,
        [
          ...(here ? [`This is ${called(here)}. `] : []),
          ...(open.length ? ['Open ', ...joined(open, ' or '), ', or start '] : ['Start ']),
          ...joined(start, ' or '),
          '.',
        ],
        {
          [WORDS.sample]: () => each(theirs(samples)),
          [WORDS.copyOther]: () => each([...real, ...samples].map((w) => copy(w))),
        },
      ),
    <View key="new world" style={row}>
      {newWorld('worlds')}
    </View>,
  ];
}
