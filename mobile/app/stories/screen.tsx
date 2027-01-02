// Page stories: a generated view (stories/views, scenarios.ts) drawn
// by the real BookView, its buttons from the real buttonsOf and its words from the showcase's text table.
import type { StoryObj } from '@storybook/react-native-web-vite';
import { View } from 'react-native';
import { expect, fn, waitFor } from 'storybook/test';
import wasm from 'canvaskit-wasm/bin/full/canvaskit.wasm?url';
import showcase from '../../../protocol/fixtures/toolbox_showcase_hash.json';
import type { Game, GameView } from '../../packages/game-view/session.ts';
import type { BookView as View_ } from '../book/Book.tsx';
import { buttonsOf, type Page } from '../book/model.ts';
import type { ChronicleDay } from '../book/chronicle.ts';
import type { DetailLine, presenter } from '../book/presenter.ts';
import { readingType } from '../book/reading.ts';
import { color, reading } from '../book/tokens.ts';
import { sayers } from '../book/words.ts';

type Screen = ReturnType<ReturnType<typeof presenter>['screen']>;
export type Saved = {
  view: GameView;
  stack: Page[];
  log: DetailLine[];
  combatLog: DetailLine[];
  details: Record<string, DetailLine[]>;
  chronicle?: ChronicleDay[];
};
const table: Record<string, string> = JSON.parse(showcase.canonical).text;
type Words = Record<string, string>;

/** The presenter's screen for a saved view; `shell` sets a shell state (pending, a fault), `words`
 * overrides the text table's words by key (the story's Controls). */
export const screenFrom = (
  saved: Saved,
  shell: Partial<Screen> = {},
  words: Words = {},
): Screen => {
  const { text, label } = sayers({ text: (key: string) => words[key] ?? table[key] } as Game);
  return {
    view: saved.view,
    died: undefined,
    deed: undefined,
    text,
    label,
    buttons: buttonsOf(saved.view, label, text),
    log: saved.log,
    combatLog: saved.combatLog,
    said: { log: 0, place: saved.view.place.id, key: 0, text: '' },
    detail: (id: string) => saved.details[id] ?? [],
    leave: (id: string) => void saved.details[id]?.splice(0),
    chronicle: () => saved.chronicle ?? [],
    title: undefined, // a static page has no opening receipt: no title (combat-title.ts)
    pending: false,
    unsaved: undefined,
    catchingUp: false,
    fault: undefined,
    stopped: undefined,
    noSettings: false,
    returnWorld: undefined,
    returnDetail: undefined,
    confirmedRead: undefined,
    ended: undefined,
    fell: false,
    dead: undefined,
    spirit: undefined,
    treatment: saved.view.scene?.treatment,
    ...shell,
  };
};

const missing = (key: string): never => {
  throw new Error(`No text for ${key}`);
};

// PageTurn (inside BookView) builds its shader at import, so the Book loads after CanvasKit.
export const loadBook = async () => {
  const { LoadSkiaWeb } = await import('@shopify/react-native-skia/lib/module/web/LoadSkiaWeb');
  await LoadSkiaWeb({ locateFile: () => wasm });
  return { BookView: (await import('../book/Book.tsx')).BookView };
};

/** A whole-page story: the saved view in a phone-high frame, every press a spy. The status clock
 * (e.g. "18:00 · dusk") is the saved view's; the toolbar palette repaints the page, not the hour.
 * The `words` Control rewords any text key; `keys` pre-fill it with the table's words. Limit:
 * already-narrated lines (log, details, combat log) are strings, not keys, so it cannot reword them. */
// The toolbar's Reading global as the Settings row shows it; Max is Larger at the cap a large system scale reaches.
const readingOf = (g: unknown) => {
  const step = g === 'Standard' ? 'standard' : g === 'Large' ? 'large' : 'larger';
  return {
    step,
    choose: fn(),
    type: readingType(g === 'Max' ? reading.cap : reading[step]),
  } as const;
};

// A drawn card has a rule round it; a Control has none (loka-hvfj).
type Find = { findByRole: (role: 'button', o: { name: string }) => Promise<HTMLElement> };
export const isCard = async (canvas: Find, name: string) =>
  getComputedStyle(await canvas.findByRole('button', { name })).borderTopWidth !== '0px';
const inkOf = (el: Element) => {
  let ink = 1;
  for (let e: Element | null = el; e; e = e.parentElement) ink *= +getComputedStyle(e).opacity;
  return ink;
};
// What keeps its height (Dock's Place, the status line's) has measured it: a frame or two after it is drawn.
export const measured = async () => {
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
};
// Axe reads the settled page: an answer mid-lift measures a contrast no one reads.
export const settled = async (
  canvas: {
    findByText: (text: RegExp) => Promise<HTMLElement>;
    getAllByRole: (role: 'button') => HTMLElement[];
  },
  text: RegExp,
) => {
  await canvas.findByText(text);
  for (const b of canvas.getAllByRole('button')) {
    await waitFor(() => expect(inkOf(b)).toBe(1), { timeout: 3000 });
  }
};
type Context = { loaded: unknown; globals: Record<string, unknown> };
/** The saved view's whole page, for a story that loads `loadBook`. */
export const drawn = (
  saved: Saved,
  shell: Partial<Screen> | undefined,
  { loaded, globals }: Context,
  words?: Words,
  turn = 0, // pages turned so far
) => {
  const { BookView } = loaded as { BookView: typeof View_ };
  return (
    <View style={{ height: '100vh' as never }}>
      <BookView
        palette={color[globals.palette as keyof typeof color] ?? color.light}
        screen={screenFrom(saved, shell, words)}
        stack={saved.stack}
        flip={{ turn, dir: 1 }}
        go={fn()}
        press={fn()}
        refused={fn()}
        startOver={fn()}
        rise={fn()}
        reading={readingOf(globals.reading)}
        light={{ held: 'sky', choose: fn() }}
        shell={{ confirm: (go) => go(), learned: { seen: () => true, see: () => {} } }}
      />
    </View>
  );
};
// Page stories carry `tags: ['!autodocs']` inline (the CSF indexer reads only a literal array): a Docs
// page would mount every page's BookView at once.
export const pageStory = (
  saved: unknown,
  shell?: Partial<Screen>,
  keys: string[] = [],
): StoryObj => ({
  args: { words: Object.fromEntries(keys.map((k) => [k, table[k] ?? missing(k)])) },
  argTypes: { words: { control: 'object' } },
  loaders: [loadBook],
  render: (args, context) =>
    drawn(saved as Saved, shell, context, (args as { words?: Words | null }).words ?? {}),
});
