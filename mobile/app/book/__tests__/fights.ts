// The fights the Book's tests play on a real session (fight_press.test.ts, rounds.test.ts).
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compiled } from '../../../authority/local-story/__tests__/compiled.ts';
import { book } from './polish-book.test.ts';
import type { Button } from '../presenter.ts';

// A copy of a cartridge with each named file changed.
function edited(name: string, edits: Record<string, (json: any) => void>) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-fight-press-'));
  try {
    cpSync(fileURLToPath(new URL(`../../../../cartridges/${name}`, import.meta.url)), dir, {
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

// The goblin den: a chief with `hp` who hits at `chance`, flamma for the goblins and ward known from the start; `shut`
// locks its way out.
export const den = (hp = 40, chance = 100, shut = false) =>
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
    'areas/traps/npcs/chief': (j) => {
      Object.assign(j.hp, { maximum: hp, start: hp });
      j.attack.chance = chance;
    },
    'areas/traps/rooms/chief_den': (j) => {
      if (shut)
        j.exits.south.locks = {
          traverse: { op: 'fact_compare', fact: 'known_here', equals: false },
        };
    },
    cartridge: (j) => (j.entry = 'chief_den'),
  });
export const goblins = () => compiled('cartridges/targets_sampler');
// The hound that attacks a sleeper mends as it fights, and never hits, so the sleeper sleeps on.
export const hound = () =>
  edited('sleep_sampler', {
    'npcs/hound': (j) => {
      j.hp = { minimum: 0, maximum: 4, start: 1, gain: 1 };
      j.attack.chance = 0;
    },
  });

export function fight(t: { after(f: () => void): void }, cartridge: () => unknown) {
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
