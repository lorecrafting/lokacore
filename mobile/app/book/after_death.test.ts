// What the Book tells of a real death and of the return from it, and where (book-ui.md, Line placement,
// Dead page, Spirit state; loka-ui449): the sampler cartridges through the real host, the two rows a
// case differs in edited into the compiled cartridge.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bundled } from '../../authority/local-story/__tests__/elapsed-host.test.ts';
import { compiled } from '../../authority/local-story/__tests__/compiled.ts';
import { book } from './__tests__/polish-book.test.ts';

type Case = {
  fight: boolean;
  revival?: boolean;
  wake?: boolean | number;
  woke?: boolean;
};
function world({ fight, revival, wake, woke = true }: Case) {
  const name = fight ? 'targets_sampler' : 'recap_sampler';
  const c = JSON.parse(compiled(`cartridges/${name}`).canonical);
  c.resources[`${name}@0.0.1:resource/hp`].start = 2;
  Object.assign(c.text, { 'r.dark': 'Dark.', 'r.woke': 'You wake.', 'r.fell': 'You fall.' });
  const { wake_after: _, ...death } = c.world.death;
  c.world.death = {
    ...death,
    narration: { player_died: 'r.fell', ...(woke && { woke: 'r.woke' }) },
    ...(wake && { wake_after: wake === true ? 3600 : wake }),
    ...(revival && { revival: { lines: ['r.dark'], seconds: 10 } }),
  };
  return bundled(c) as never;
}
type Shown = ReturnType<typeof book>;
const pulse = (b: Shown) => (b.game as unknown as { pulse(): { kind: string } }).pulse();
const settle = (b: Shown) => {
  while (pulse(b).kind === 'catching_up');
};

const BLOW = ['The goblin cuts you.', 'You fall.', 'The goblins are gone.'];
const TICK = ['The poison burns in your veins.', 'You fall.'];
const WAKE = ['You wake.'];
const GREETING = ['Maud keeps the hall by day and her garden by evening.'];
const told = (b: Shown, lines: readonly string[]) =>
  b.text().filter((t) => [...lines, ...WAKE, ...GREETING, 'Dark.'].includes(t));

// To the page of the death. `reads`: every batch the live region was given from the fatal update on.
function die(b: Shown, fight: boolean) {
  b.go('east');
  if (fight) (b.tap(/^A goblin, open/), b.tap(/^Attack/));
  const reads = new Map<number, string>();
  const look = () => {
    const { key, text } = b.draw().find((n: any) => n.type?.name === 'Heard').props.said;
    reads.set(key, text);
  };
  for (let i = 0; i < 9 && !b.text().includes('Let go'); i++) {
    look();
    reads.clear();
    b.clock.wall += 3000;
    b.clock.mono += 3000;
    pulse(b);
  }
  look();
  return {
    look,
    read: (lines: string[]) => lines.map((l) => [...reads.values()].join(' ').split(l).length - 1),
  };
}
const rise = (b: Shown) => {
  const real = Date.now;
  Date.now = () => real() + 10_000;
  try {
    b.tap('Rise');
  } finally {
    Date.now = real;
  }
};

// Breaks: the return room's log tells the death's own lines again, above the waking line or below the
// revival lines, or loses the waking line or the greeting; the page of the death misses a line; the
// live region reads a line twice, or the fatal ones never.
for (const fight of [true, false])
  for (const revival of [false, true])
    for (const wake of [false, true])
      test(`${fight ? 'a fight' : 'a bleed'}, revival ${revival}, wake_after ${wake}: each line told once`, () => {
        const b = book(world({ fight, revival, wake }));
        const { look, read } = die(b, fight);
        const own = fight ? BLOW : TICK;
        const back = [...WAKE, ...(fight ? [] : GREETING)];
        assert.deepEqual(told(b, own).slice(-own.length - (wake ? 0 : 1)), [
          ...own,
          ...(wake ? [] : WAKE),
        ]);
        settle(b);
        b.tap('Let go');
        look();
        if (revival) {
          assert.deepEqual(told(b, own), ['Dark.']);
          rise(b);
          look();
        }
        // Off a fight without `wake_after` the receipt names no arrival, so the log opens with all of it
        // (book-ui.md, World and status entry).
        const again = !fight && !wake;
        assert.deepEqual(told(b, own), [
          ...(revival ? ['Dark.'] : []),
          ...(again ? [...own, ...WAKE] : back),
        ]);
        const all = [...own, ...(again ? WAKE : back)];
        assert.deepEqual(
          read(all),
          all.map(() => 1),
        );
      });

// Breaks: a fight's death that tells no waking line (`woke` is optional) logs its last blows in the
// return room.
test('a death in a fight with no waking line leaves the return room nothing of the fight', () => {
  const b = book(world({ fight: true, woke: false }));
  const { read } = die(b, true);
  b.tap('Let go');
  assert.deepEqual(told(b, BLOW), []);
  assert.deepEqual(read(BLOW), [1, 1, 1]);
});

// Breaks: the app closed and opened again before the rise tells the fight's or the tick's lines in the
// return room, where the waking line is due.
for (const fight of [true, false])
  test(`${fight ? 'a fight' : 'a bleed'}: an app opened again before the rise tells the waking alone`, () => {
    const cartridge = world({ fight, revival: true, wake: 3600 * 24 * 20 });
    const b = book(cartridge);
    die(b, fight);
    assert.equal(pulse(b).kind, 'catching_up'); // she lies dead still
    b.unmount();
    const again = book(cartridge, b as never);
    const own = fight ? BLOW : TICK;
    assert.deepEqual(told(again, own), []);
    settle(again);
    assert.deepEqual(told(again, own), [...WAKE, ...(fight ? [] : GREETING)]);
  });
