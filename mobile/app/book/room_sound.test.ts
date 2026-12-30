// A view's room tag and exposed flag, down to the bed heard and the sky drawn (book-ui.md, Beds; Storm).
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type { GameView } from '../../packages/game-view/session.ts';
import { validate } from '../../authority/local-story/__tests__/validate.ts';

const stub = (source: string) => ({
  url: `data:text/javascript,${encodeURIComponent(source)}`,
  shortCircuit: true,
});
const g = globalThis as any;
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === './Storm.tsx')
      return stub('export const Storm=(p)=>{globalThis.sky=p;return null}');
    if (specifier === './sound.ts')
      return stub(`const quiet=()=>{};export const ambience=(...a)=>{globalThis.bed=a},
        thunder=quiet,play=quiet,fight=(e)=>globalThis.fought?.push(e),setMuted=quiet,sources=quiet,explore=quiet,
        chapterDuck=quiet,playTurn=quiet,duck=quiet`);
    return next(specifier, context);
  },
});
// Effects run only inside useCueSounds below; the rig reads this at load, so it comes first.
let effects = false;
g[Symbol.for('combat-effect')] = (run: () => void) => void (effects && run());
// useCueSounds's hooks keep their slots between its calls below; other renders hold no state.
const kept: unknown[] = [];
let slot = 0;
g[Symbol.for('combat-state')] = (v: unknown) => {
  const made = typeof v === 'function' ? v() : v;
  if (!effects) return [made, () => {}];
  const i = slot++;
  if (!(i in kept)) kept[i] = made;
  return [kept[i], () => {}];
};
const { BookView, color, game, nodes, view } = await import('./__tests__/combat-book.test.ts');
const { presenter } = await import('./presenter.ts');
const { useCueSounds } = await import('./useCueSounds.ts');

// Breaks: Book reads another field for the bed or the sky, or drops one on the way down.
test('place.sound and place.exposed reach the bed and the sky', () => {
  const { combat: _, ...peace } = view();
  const current = {
    ...peace,
    actor_id: 'a7b8c9d0-e1f2-4a3b-9c4d-6e7f8a9b0c1d',
    entities: [{ ...peace.entities[0], id: 'd4e5f6a7-b8c9-4d0e-9f1a-3b4c5d6e7f8a' }],
    calendar_status: { day: 1, hour: 8, subdivision: 0, weather: 'storm' },
    place: {
      id: 'b4e5f6a7-b8c9-4d0e-9f1a-3b4c5d6e7f8a',
      title: { key: 'room.title' },
      description: { key: 'room.description' },
      sound: 'shore',
      exposed: true,
    },
  } as GameView;
  assert.deepEqual(validate('GameView', current), []);
  const screen = presenter(game(current)).screen();
  effects = true;
  useCueSounds(screen, 0);
  effects = false;
  assert.deepEqual(g.bed, ['shore', 'storm', true, false, false]);
  // Breaks: the spirit state's bed is clear, or thunder sounds its open air (book-ui.md, Spirit state).
  effects = true;
  useCueSounds({ ...screen, spirit: {} } as never, 0);
  effects = false;
  assert.deepEqual(g.bed, ['shore', 'storm', false, false, true]);
  // Breaks: a fight's or a new chapter's view starts a piece the music steals at once.
  const quiet = (next: Partial<GameView>) => {
    effects = true;
    slot = 0;
    useCueSounds({ ...screen, view: { ...current, ...next } }, 0);
    effects = false;
    return g.bed[3];
  };
  assert.equal(quiet({ combat: view().combat }), true);
  assert.equal(quiet({ chapter: { index: 2 } as never }), true);
  assert.equal(quiet({ chapter: { index: 2 } as never }), false, 'a later view of that chapter');
  // Breaks: a treated scene keeps the bed, weather and music (book-ui.md, Book treatments: sound).
  effects = true;
  useCueSounds({ ...screen, treatment: 'reverie' }, 0);
  effects = false;
  assert.equal(g.bed[3], 'silent');
  // Breaks: after a fatal blow the bed returns over the Combat card, not on waking (nor the room's
  // before it, loka-dbtxr); or a later won fight's page, or a first view after a past death, holds it.
  const heard = (next: object) => {
    g.bed = undefined;
    effects = true;
    slot = 0;
    useCueSounds({ ...screen, view: current, ...next } as never, 0);
    effects = false;
    return !!g.bed;
  };
  const fight = view().combat;
  g.fought = [];
  assert.equal(heard({ died: 'fatal', ended: fight }), false, 'the fatal card');
  assert.ok(g.fought.includes('cut'), 'the room before the death is cut');
  assert.equal(heard({ died: 'fatal', ended: fight }), false, 'a next view on the card');
  assert.equal(heard({ died: 'fatal' }), true, 'Back to World');
  // Breaks: waking is not told apart, so the wake room's piece plays (plan 14).
  assert.equal(g.bed[3], 'woke', 'waking spends the piece');
  assert.equal(heard({ died: 'fatal', ended: fight }), true, 'a later fight won');
  // Breaks: the recovery room's bed plays under the dead page (book-ui.md, Dead page).
  assert.equal(heard({ died: 'bled', dead: {} }), false, 'the dead page');
  assert.equal(heard({ died: 'bled' }), true, 'Let go');
  const shown = nodes(
    BookView({
      palette: color.light,
      screen,
      stack: [],
      flip: { turn: 0, dir: 1 },
      go: () => {},
      press: () => {},
      refused: () => {},
      startOver: () => {},
      shell: { confirm: (f: () => void) => f(), learned: { get: () => true } },
    } as never),
  );
  // Breaks: the map is told no room, so every way of a new room dries in on arrival.
  assert.equal(shown.find((n: any) => n.type?.name === 'Footer')?.props.room, current.place.id);
  assert.equal(g.sky?.weather, 'storm');
  assert.equal(g.sky?.exposed, true);
  assert.equal(g.sky?.room, 'b4e5f6a7-b8c9-4d0e-9f1a-3b4c5d6e7f8a');
});

// Breaks: over a closed book the room's bed, music, sky, quest line or footer goes on, the footer
// as a fault is told.
test('a closed book has no sound, sky, quest line or footer of the world', () => {
  const { combat: _, ...peace } = view();
  const q = { quest: { key: 'q', args: {} }, state: 'active', journal: 'seek it' };
  const open = { ...peace, journal: [q] } as unknown as GameView;
  const drawn = (current: GameView) => {
    const screen = { ...presenter(game(current)).screen(), fault: 'a fault', chronicle: () => [] };
    effects = true;
    slot = kept.length = 0;
    useCueSounds(screen as never, 0);
    effects = false;
    const shown = nodes(
      BookView({
        palette: color.light,
        screen,
        stack: [],
        flip: { turn: 0, dir: 1 },
        go: () => {},
        press: () => {},
        refused: () => {},
        startOver: () => {},
        shell: { confirm: (f: () => void) => f(), learned: { get: () => true } },
      } as never),
    );
    const has = (name: string) => shown.some((n: any) => n.type?.name === name);
    const head = shown.some((n: any) => n.props?.children === 'seek it');
    return [g.bed[3], g.sky.world, has('Footer'), head];
  };
  assert.deepEqual(drawn(open), [false, true, true, true]);
  assert.deepEqual(drawn({ ...open, closed: { afterword: [] } }), ['silent', false, false, false]);
});
