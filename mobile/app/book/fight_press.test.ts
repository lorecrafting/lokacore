// A fight's buttons across a round (book-ui.md, Live action freshness), on a real session: a press
// made as the round lands still acts; once the fight has closed it does nothing.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { compiled } from '../../authority/local-story/__tests__/compiled.ts';
import { book } from './__tests__/polish-book.test.ts';
import type { Button } from './presenter.ts';

const { slotsOf } = await import('./Hotbar.tsx');

// A copy of a cartridge with each named file changed.
function edited(name: string, edits: Record<string, (json: any) => void>) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-fight-press-'));
  try {
    cpSync(fileURLToPath(new URL(`../../../cartridges/${name}`, import.meta.url)), dir, {
      recursive: true,
    });
    for (const [file, change] of Object.entries(edits)) {
      const json = JSON.parse(readFileSync(join(dir, `${file}.json`), 'utf8'));
      change(json);
      writeFileSync(join(dir, `${file}.json`), JSON.stringify(json));
    }
    return compiled(dir);
  } finally {
    rmSync(dir, { recursive: true });
  }
}

// The goblin den: a chief with 40 hp, flamma for the goblins and ward known from the start.
const den = () =>
  edited('toolbox_showcase', {
    facts: (j) => {
      j.facts.known_here = { ...j.facts.lux_known, value_type: { type: 'bool', default: true } };
    },
    'areas/magic/actions/flamma': (j) => {
      j.target.learned = 'known_here';
      j.policy = { op: 'not', item: j.policy };
    },
    'actions/ward': (j) => {
      j.target.learned = 'known_here';
      delete j.policy;
    },
    'areas/traps/npcs/chief': (j) => Object.assign(j.hp, { maximum: 40, start: 40 }),
    cartridge: (j) => (j.entry = 'chief_den'),
  });
const goblins = () => compiled('cartridges/targets_sampler');
// The hound that attacks a sleeper mends as it fights, and never hits, so the sleeper sleeps on.
const hound = () =>
  edited('sleep_sampler', {
    'npcs/hound': (j) => {
      j.hp = { minimum: 0, maximum: 4, start: 1, gain: 1 };
      j.attack.chance = 0;
    },
  });

function fight(t: { after(f: () => void): void }, cartridge: () => unknown) {
  const b = book(cartridge() as never);
  t.after(() => b.sql.close());
  const combat = () => b.game.view().view.combat;
  const find = (key: string) =>
    b.p.screen().buttons.find((x: Button) => x.action_key === key) as Button | undefined;
  const button = (key: string) => find(key) ?? assert.fail(key);
  if (cartridge === goblins) b.go('east');
  b.p.press(button(cartridge === hound ? 'sleep' : 'attack'));
  assert.ok(combat(), 'the fight is open');
  if (find('strong_blow')) b.p.press(button('strong_blow')); // the next round uses it: the queue changes
  const wait = () => {
    b.clock.wall += 3000;
    b.clock.mono += 3000;
  };
  const round = () => (wait(), (b.game as unknown as { pulse(): void }).pulse());
  // Rounds until the fight's own view changes: the foe's condition, or the queue.
  const changed = () => {
    const was = JSON.stringify(combat());
    for (let i = 0; i < 99 && JSON.stringify(combat()) === was; i++) round();
    assert.notEqual(JSON.stringify(combat()), was, 'a round changed the fight');
    assert.ok(combat(), 'the fight goes on');
  };
  const lines = () => JSON.stringify([b.p.screen().log, b.p.screen().combatLog]);
  return { b, combat, button, wait, round, changed, lines };
}
type Fight = ReturnType<typeof fight>;
const logged = (text: string) => (f: Fight) => f.lines().includes(text);

// Breaks: a button drawn before a round is refused after it, for the foe's condition or the queue
// the round changed; or the hotbar's spell is drawn with nothing to carry it over a round.
const KEPT: [string, () => unknown, (f: Fight) => Button, (f: Fight) => boolean][] = [
  ['Flee', den, (f) => f.button('flee'), (f) => !f.combat()],
  ['a move', den, (f) => f.button('guard'), (f) => f.combat()!.queue?.at(-1) === 'guard'],
  ['an aimed spell', den, (f) => f.button('flamma'), logged('You speak flamma')],
  [
    "the hotbar's spell",
    den,
    (f) => {
      const { view, buttons } = f.b.p.screen();
      return slotsOf(view, buttons, f.b.game.text).find((s) => s.key === 'ward')!.b!;
    },
    logged('You speak the word of warding.'),
  ],
  ["another foe's Attack", goblins, (f) => f.button('attack'), logged('You turn on the other')],
  ['Stand', hound, (f) => f.button('stand'), logged('You stand up.')],
];
for (const [name, cartridge, drawn, did] of KEPT)
  test(`${name}, drawn before a round, acts after it`, (t) => {
    const f = fight(t, cartridge);
    const old = drawn(f);
    f.changed();
    assert.ok(!did(f));
    f.b.p.press(old);
    assert.ok(did(f), f.lines());
  });

// Breaks: a press made as the last round lands adds a refusal to the ended page, whether the round
// settled before the press or inside it.
test('a press made as the fight closes does nothing', (t) => {
  const last = () => {
    const f = fight(t, goblins);
    const dying = () => f.combat()!.active_opponents!.length === 1 && f.combat()!.band === 'dying';
    for (let i = 0; i < 9 && !dying(); i++) f.round();
    assert.ok(dying());
    return { ...f, flee: f.button('flee') };
  };
  const before = last();
  before.round();
  const ended = before.lines();
  before.b.p.press(before.flee);
  const inside = last();
  inside.wait();
  inside.b.p.press(inside.flee);
  for (const f of [before, inside]) {
    assert.ok(!f.combat() && f.b.p.screen().ended);
    assert.equal(f.lines(), ended);
  }
});
