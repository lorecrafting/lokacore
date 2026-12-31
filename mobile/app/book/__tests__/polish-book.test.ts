// The polish tests' Book over a real session: real book components; native hosts are leaves, so
// this is no device/layout proof.
import { reactShim } from './react-shim.ts';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { openGame } from '../../../authority/local-story/session.ts';
import { elapsedHost } from '../../../authority/local-story/__tests__/elapsed-host.test.ts';
import { control, pressable } from './control.test.ts';
import { fadeStub } from './fade-stub.ts';
import type { Button } from '../presenter.ts';
import type { GameView } from '../../../packages/game-view/session.ts';

const require = createRequire(import.meta.url);
const ts = require('typescript');
registerHooks({
  resolve(specifier, context, next) {
    // The page curl needs Skia and Reanimated; a page_turn.e2e.ts concern, not these tests'.
    if (specifier === './fade.ts') return fadeStub;
    // Metro picks the platform file; here each device module records what the Book tells it.
    if (specifier === './sound')
      return {
        url: "data:text/javascript,export const setMuted=(g,m)=>globalThis.bookDevice?.push([g,m]);export const play=(n,tier)=>globalThis.bookDevice?.push(tier?['play',n,tier]:['play',n]);export const fight=(e)=>globalThis.bookDevice?.push(['fight',e]);export const ambience=()=>{};export const thunder=()=>{};export const sources=(s,r)=>{globalThis.bookSamples=s;globalThis.bookRooms=r}",
        shortCircuit: true,
      };
    // Metro and Vite give an audio file's URL; here its name.
    if (specifier.endsWith('.m4a'))
      return {
        url: `data:text/javascript,export default ${JSON.stringify(specifier.split('/').at(-1))}`,
        shortCircuit: true,
      };
    if (specifier === './haptic' || specifier === './book/haptic')
      return {
        url: "data:text/javascript,export const hapticsOn=(o)=>globalThis.bookDevice?.push(['haptics',o]);export const onPulse=()=>()=>{};export const haptic=(k)=>globalThis.bookDevice?.push(['haptic',k])",
        shortCircuit: true,
      };
    if (specifier === './PageTurn.tsx')
      return {
        url: 'data:text/javascript,export function PageTurn(p){return p.children}',
        shortCircuit: true,
      };
    if (specifier === 'react') return { url: 'test:book-state', shortCircuit: true };
    return specifier === 'react-native'
      ? { url: 'test:native-hosts', shortCircuit: true }
      : next(specifier, context);
  },
  load(url, context, next) {
    if (url === 'test:book-state')
      return reactShim(
        `({ state: globalThis[Symbol.for('loka-book-test-state')], effect: globalThis[Symbol.for('loka-book-test-effect')] })`,
      );
    if (url === 'test:native-hosts')
      return {
        format: 'module',
        shortCircuit: true,
        source:
          "export const Pressable='Pressable',Text='Text',TextInput='TextInput',View='View',ScrollView='ScrollView',SafeAreaView='SafeAreaView',AccessibilityInfo={announceForAccessibility(){}},Easing={},Animated={View:'View',Value:class{interpolate(){return 1}},timing:()=>({start:f=>globalThis[Symbol.for('loka-animation-end')]=f})},PanResponder={};",
      };
    if (!url.endsWith('.tsx')) return next(url, context);
    return {
      format: 'module',
      shortCircuit: true,
      source: ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
        },
      }).outputText,
    };
  },
});
const { default: Book } = await import('../Book.tsx');
const { doorPick, pressDoor } = await import('../Footer.tsx');
const { commandOf } = await import('../buttons.ts');

// Every World-level action has a control: a door verb is drawn (a pressable reading its label) or is
// a shut door's release pick, a targetless action is a notice's; the rest are undrawn on purpose
// (book-ui.md, Verbs the Book does not draw, and Room page anatomy). Runs on every draw.
const UNDRAWN_VERBS = ['close', 'lock'];
let room: { g: { place: Button[] }; view: GameView } | undefined; // RoomPage's props: World shows
function stranded(rendered: any[]) {
  const f = rendered.find((n) => n.type?.name === 'Footer')?.props;
  const drawn = rendered.filter(pressable).map((n) => n.props.accessibilityLabel);
  const has = (b: Button) => UNDRAWN_VERBS.includes(commandOf(b)) || drawn.includes(b.label);
  for (const e of f?.exits ?? [])
    for (const b of f.door(e.direction))
      assert.ok(
        has(b) || (!e.available && b === doorPick(f.door(e.direction))),
        `door verb ${b.label} has no control`,
      );
  const v = room?.view;
  const notice = [...(v?.notices ?? []), ...(v?.notice_boards ?? []).flatMap((n) => n.notices)];
  for (const b of room?.g.place.filter((b) => !b.target_ids.length) ?? [])
    assert.ok(
      has(b) || notice.some((n) => n.actions?.some((a) => a.action_key === b.action_key)),
      `targetless action ${b.label} has no control`,
    );
}
type Shell = Parameters<typeof Book>[0]['shell'];
export const bundle = (name = 'containers_cartridge_sampler_hash') =>
  JSON.parse(
    readFileSync(new URL(`../../../../protocol/fixtures/${name}.json`, import.meta.url), 'utf8'),
  );
export const fixture = bundle();

// A component drawn outside book() (nodes() alone) gets stateless hooks; book()'s draw sets its own.
(globalThis as any)[Symbol.for('loka-book-test-state')] = (v: any) => [
  typeof v === 'function' ? v() : v,
  () => {},
];
(globalThis as any)[Symbol.for('loka-book-test-effect')] = () => {};

// Expand pure components only. Native animation and map gestures are exercised in Simulator review.
// The component whose hooks run now, by its place in the tree as React keys it: a place another
// component held starts fresh, and a list growing above a component leaves its hooks alone.
let here = '';
let hook = 0;
export function nodes(element: any, at = ''): any[] {
  if (Array.isArray(element)) return element.flatMap((e, i) => nodes(e, `${at}.${e?.key ?? i}`));
  if (!element || typeof element !== 'object') return [];
  if (typeof element.type === 'function') {
    if (element.type.name === 'Footer') return [element];
    // The live region repeats page lines for a screen reader: page text leaves it out (live_region.test.ts reads it).
    if (element.type.name === 'Heard') return [element];
    // The dev pulse draws nothing until fired, and its hooks would take a slot the page's state holds.
    if (element.type.name === 'HapticPulse') return [];
    const place = `${at}/${element.type.name}`;
    if (element.type.name === 'PageTurn') return [element, ...nodes(element.props.children, place)];
    here = place;
    hook = 0;
    if (element.type.name === 'RoomPage') room = element.props;
    return nodes(element.type(element.props), place);
  }
  // A context element (the Book's palette) provides its value to the components below it.
  if (element.type?.$$typeof === Symbol.for('react.context')) {
    const outer = element.type._currentValue;
    element.type._currentValue = element.props.value;
    try {
      return [element, ...nodes(element.props.children, at)];
    } finally {
      element.type._currentValue = outer;
    }
  }
  return [element, ...nodes(element.props?.children, `${at}/${String(element.type)}`)];
}
export const words = (element: any): string =>
  Array.isArray(element)
    ? element.map(words).join('')
    : typeof element === 'string' || typeof element === 'number'
      ? String(element)
      : words(element?.props?.children ?? []);

// `newId`: stories/scenarios.ts seeds it so a replayed route writes the same rows.
export function book(
  cartridge = fixture,
  existing?: ReturnType<typeof elapsedHost>,
  newId: () => string = randomUUID,
  subscribed?: (on: boolean) => void,
  reading?: Shell['reading'],
  chips?: Shell['effects'],
  openLink?: Shell['openLink'],
  light?: Shell['light'],
) {
  const sql = existing?.sql ?? new DatabaseSync(':memory:');
  const clock = existing?.clock ?? { wall: 10000, mono: 0 };
  let failedNarrationAfter: number | undefined;
  const game =
    existing?.game ??
    openGame(
      {
        execSync: (s: string) => sql.exec(s),
        isInTransactionSync: () => sql.isTransaction,
        runSync: (s: string, ...p: never[]) => sql.prepare(s).run(...p),
        getFirstSync: (s: string, ...p: never[]) => sql.prepare(s).get(...p) ?? null,
        getAllSync: (s: string, ...p: never[]) => sql.prepare(s).all(...p),
      } as never,
      cartridge,
      {
        newId,
        kernel_version: `loka-kernel@${'0'.repeat(40)}`,
        time: { wall: () => clock.wall, monotonic: () => clock.mono },
      },
    );
  const narration = game.lastNarration;
  game.lastNarration = (command_id?: string) => {
    const revision = sql.prepare('SELECT revision FROM head').get()!.revision as number;
    if (failedNarrationAfter !== undefined && revision > failedNarrationAfter) {
      failedNarrationAfter = undefined;
      sql.exec('SELECT * FROM missing_narration');
    }
    return narration(command_id);
  };
  const state = new Map<string, any>();
  const effects = new Map<string, { deps: unknown[]; cleanup?: () => void }>();
  const queued: (() => void)[] = [];
  const seen = new Set<string>(); // the places this draw reached; the rest have unmounted
  const useEffect = (f: () => (() => void) | undefined, deps: unknown[]) => {
    const i = `${here}:${hook++}`,
      old = effects.get(i);
    seen.add(i);
    if (old && old.deps.length === deps.length && deps.every((d, j) => Object.is(d, old.deps[j])))
      return;
    queued.push(() => {
      old?.cleanup?.();
      effects.set(i, { deps, cleanup: f() });
    });
  };
  const useState = (initial: any) => {
    const i = `${here}:${hook++}`;
    seen.add(i);
    if (!state.has(i)) state.set(i, typeof initial === 'function' ? initial() : initial);
    return [
      state.get(i),
      (v: any) => {
        state.set(i, typeof v === 'function' ? v(state.get(i)) : v);
      },
    ];
  };
  const draw = () => {
    here = 'Book';
    hook = 0;
    (globalThis as any)[Symbol.for('loka-book-test-state')] = useState;
    (globalThis as any)[Symbol.for('loka-book-test-effect')] = useEffect;
    room = undefined;
    seen.clear();
    const rendered = nodes(
      Book({
        game,
        startOver: () => undefined,
        shell: {
          confirm: (f) => f(),
          learned: { seen: () => true, see: () => {} },
          subscribed,
          reading,
          light,
          effects: chips,
          openLink,
        },
      }),
    );
    for (const effect of queued.splice(0)) effect();
    for (const i of state.keys()) if (!seen.has(i)) state.delete(i);
    for (const [i, e] of effects)
      if (!seen.has(i)) {
        e.cleanup?.();
        effects.delete(i);
      }
    stranded(rendered);
    return rendered;
  };
  const buttons = () => draw().filter(pressable);
  const labels = () => buttons().map((n) => n.props.accessibilityLabel);
  const tap = (shown: string | RegExp) => control(draw(), shown).props.onPress();
  // Press an unavailable Action card (book-ui.md, Unavailable actions): it reads its plain label.
  const refuse = (shown: string) => {
    const card = draw().find(
      (n) => n.props?.accessibilityState?.disabled && n.props.accessibilityLabel === shown,
    );
    assert.ok(card, `no unavailable ${shown}`);
    card.props.onPress();
  };
  const footer = () => {
    const f = draw().find((n) => n.type.name === 'Footer');
    assert.ok(f);
    return f.props;
  };
  const map = () => footer().openMap();
  // One step as the minimap's arrow key takes it (Footer's walker): an open exit walks, a shut door
  // presses its offered Unlock, else Open.
  const go = (direction: string) => {
    const f = footer();
    const e = f.exits.find((x: { direction: string }) => x.direction === direction);
    assert.ok(e, `no exit ${direction}`);
    if (e.available) f.go(direction);
    else assert.ok(pressDoor(f.door(direction), f.press), `the way ${direction} is shut`);
  };
  const text = () =>
    draw()
      .filter((n) => n.type === 'Text')
      .map(words);
  draw();
  // actual chapter route callback; the ancestry picker shows first when the run has none yet
  if (game.view().view.chapter && !game.view().view.ancestry_choices)
    draw()
      .find((n) => n.props?.accessible === false && n.props.onPress)
      .props.onPress();
  return {
    get p() {
      return state.get('Book:0');
    },
    get stack() {
      return state.get('Book:1');
    },
    game,
    sql,
    clock,
    unmount: () => {
      for (const e of effects.values()) e.cleanup?.();
    },
    failNarration: () =>
      (failedNarrationAfter = sql.prepare('SELECT revision FROM head').get()!.revision as number),
    draw,
    labels,
    tap,
    refuse,
    map,
    go,
    text,
  };
}
