// The Day forecast line (author/build/day.tsx; slice 16): how the page says a day and where a line leads. What the day
// brings is kernel/ts/play/day.ts's to say (kernel/ts/test/day.test.ts); here a real one, in the showcase.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fresh, ref } from '../../authority/local-story/__tests__/compiled.ts';
import { nodes, words } from '../book/__tests__/combat-book.test.ts';

Object.assign(globalThis, {
  addEventListener() {},
  localStorage: { getItem: () => null, setItem() {} },
  sessionStorage: { getItem: () => null, setItem() {} },
});
const { known } = await import('./build/known.ts');
const { give } = await import('./build/given.ts');
const { opened } = await import('./build/formwrite.ts');
await import('./build/generic.tsx'); // the import cycle's root
const { day } = await import('./build/day.tsx');

const at = (key: string, more: object = {}) => {
  const w = fresh('0d4e8a5c-3f1b-4c2a-9e7d-6b5a4c3d2e1f');
  const containers = { ...w.state.containers, [w.body]: w.roomIds[ref('room', key)]! };
  return { ...w, ...more, state: { ...w.state, containers } };
};
const room = (key: string) =>
  ({ ref: ref('room', key), key, title: key, area: null, exits: [] }) as never;
let [opens, advanced, reads]: [string[], number[], number] = [[], [], 0];
const show = (key: string, world: object | undefined = at(key), more: object = {}) => {
  const text: Record<string, string> = {
    'npc.tam.short': 'Tam',
    'npc.hen.short': 'a hen',
    ...more,
  };
  give({
    canon: () => ({}),
    here: () => key,
    advance: (n: number) => {
      advanced.push(n);
      const w = world as { state: { clock: number } };
      world = { ...w, state: { ...w.state, clock: w.state.clock + n * 60 } };
      return '';
    },
    game: {
      text: (k: string) => text[k],
      view: () => ({ view: {} }),
      world: () => (reads++, world),
    },
  } as never);
  Object.assign(known, {
    redraw() {},
    here: () => key,
    open: (id: string) => opens.push(id),
    rooms: [room('mill')],
    nodes: [{ kind: 'room', ref: ref('room', 'mill') }],
    files: {},
    story: { names: { [ref('room', 'mill')]: 'The Mill' } },
  });
  return () => day(room(key));
};
const press = (el: unknown, label: string) => {
  const b = nodes(el).find((n) => n.props?.onPress && words(n) === label);
  assert.ok(b, `${label} in ${words(el)}`);
  b.props.onPress();
};

// Breaks: the day played while its line is shut, or again at each redraw; a name with no way to its page; an hour with no
// way there, one passed in a single leap (rules on the hour would run once), or one to press where the world has no clock; a room the player is not in given one.
test('the line opens to the hours when something changes', () => {
  const draw = show('warden_gate');
  assert.equal(words(draw()), 'Day forecast');
  press(draw(), 'Day forecast');
  const said = words(draw());
  assert.match(
    said,
    /If nothing is changed.*10:00.*Tam: leaves for The Mill.*15:00.*Tam: comes in/,
  );
  assert.match(said, /Sky: night/);
  assert.doesNotMatch(said, /9:00|npc\.|@/);
  const t = performance.now();
  for (let i = 0; i < 200; i++) draw();
  assert.ok(performance.now() - t < 2000, 'played again at each redraw');
  press(draw(), 'Tam: comes in');
  press(draw(), '10:00');
  assert.deepEqual([opens, advanced], [['npc:tam'], [60, 60, 60]]);
  const croft = at('holding_croft');
  const { cartridge: c } = croft;
  const hums = { ...c, text: { ...c.text, 'npc.hen.short': '~' } };
  const unnamed = show('holding_croft', { ...croft, cartridge: hums }, { 'npc.hen.short': '~' });
  assert.match(words(unnamed()), /hen \(2\): comes in/);
  assert.doesNotMatch(words(unnamed()), /~/);
  const top = at('fell_top');
  const sun = Object.entries(top.cartridge.text).find(([, t]) => /^The sun beats/.test(t))![0];
  const burns = { ...top.cartridge, text: { ...top.cartridge.text, [sun]: '~ burns.' } };
  assert.match(words(show('fell_top', { ...top, cartridge: burns })()), /Told: unwritten burns/);
  assert.match(words(show('holding_croft')()), /a hen \(2\): comes in/);
  const { cartridge } = at('mill');
  const manifest = { ...cartridge.manifest, time_policy: undefined };
  const clockless = show('mill', at('mill', { cartridge: { ...cartridge, manifest } }))();
  assert.doesNotMatch(words(clockless), /Press an hour/);
  assert.ok(!nodes(clockless).some((n) => n.props?.onPress && /:00$/.test(words(n))));
  known.here = () => 'mill';
  assert.equal(day(room('holding_croft')), null);
  opened.clear();
});
