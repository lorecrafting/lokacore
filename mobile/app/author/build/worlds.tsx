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
import { known } from './known.ts';
import { inRow, refusal, row, run, tell } from './roomedit.tsx';
import { opened as open, toggle } from './formwrite.ts';
import { act } from './sheet.tsx';

// placeholder: the owner writes these words
export const WORDS = {
  tab: 'Worlds',
  name: 'the new world’s name',
  blank: 'New world',
  first: 'Type the new world’s name first.',
  copy: (title: string) => `New copy of ${title}`,
  stuck: (name: string) => `${name} did not open: see the watcher's terminal`,
  updating: (name: string) => `Opening ${name}…`,
  wait: 'One world at a time: wait for this one to open',
  samples: 'Samples',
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
const names: Record<string, string> = {}; // the new world's name as typed, by the page it is typed on
let opening = ''; // the world a switch waits on
const SAMPLES = 'worlds samples'; // the fold's key in the sheet's open set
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
    return void location.reload();
  }
  opening = '';
  return WORDS.stuck(sent.name);
}

/** GET /world, once; the server down or refusing, asked again on the next draw. */
function ask() {
  asked = true;
  void known.api?.('/world').then(
    ([status, w]) =>
      status === 200
        ? ((all = w), sample(w.current) && open.add(SAMPLES), known.redraw()) // the current one shown
        : (asked = false),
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
export const askWorld = (on = 'project') => ((wanted = on), known.redraw());
/** A new world called as typed, in a folder of a like name: blank, or a copy of world `from`. */
const make = (on: string, from?: string) => () => {
  const title = names[on]?.trim();
  if (!title) return (askWorld(on), tell(WORDS.first));
  const folders = all?.worlds.map((w) => w.name) ?? [];
  const folder = untaken(keyOf(title, 'world'), folders);
  pick(() => ({ name: folder, new: true, title, ...(from && { from }) }))();
};
/** The new world's name, and its New: here, and at the end of Project's `＋ Add something`. */
export const newWorld = (on = 'project') => {
  if (!asked) ask(); // the folders taken
  return [
    <TextInput
      key="world name"
      ref={(e) => void (e && wanted === on && ((wanted = ''), e.focus()))}
      accessibilityLabel={WORDS.name}
      placeholder={WORDS.name}
      placeholderTextColor={ink('dim')}
      defaultValue={names[on]}
      onChangeText={(v) => void (names[on] = v)}
      onSubmitEditing={make(on)}
      style={{ ...inRow, flex: 1, minWidth: 4 * size.touch, ...RULED }} // mutate-skip: layout; ruled as about.tsx's Move field
    />,
    act(WORDS.blank, make(on), undefined, 'new world'),
  ];
};

/** Each listed world's switch, then its copy row's buttons (the copies follow the same split). */
const picks = (list: Worlds['worlds']) =>
  list.map((w) =>
    act(
      w.title,
      w.name === all!.current ? () => {} : pick(() => ({ name: w.name })),
      undefined,
      `world ${w.name}`,
      w.name === all!.current,
    ),
  );
const copies = (list: Worlds['worlds']) =>
  list.map((w) => act(WORDS.copy(w.title), make('worlds', w.name), undefined, `copy ${w.name}`));

/** Real worlds first, then a Samples fold (closed unless the current world is a sampler) above the
 * name row, whose copies take the samplers' while it is open. */
export function worldRows() {
  if (!asked) ask();
  const real = all?.worlds.filter((w) => !sample(w.name)) ?? [];
  const samples = all?.worlds.filter((w) => sample(w.name)) ?? [];
  const shown = open.has(SAMPLES);
  return [
    refusal(),
    opened(),
    <View key="worlds" style={row}>
      {picks(real)}
    </View>,
    samples.length ? (
      <View key="samples fold" style={row}>
        {act(WORDS.samples, () => toggle(SAMPLES), shown, `fold ${SAMPLES}`)}
      </View>
    ) : null,
    shown ? (
      <View key="samples" style={row}>
        {picks(samples)}
      </View>
    ) : null,
    <View key="new world" style={row}>
      {newWorld('worlds')}
      {copies(real)}
      {shown ? copies(samples) : null}
    </View>,
  ];
}
