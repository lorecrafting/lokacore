// The cartridge the tests of "A win" (mechanics.md) share: the ranged sampler with its bow as a blade that strikes for
// 2, a wolf of 6 health that always misses, and spells that hold, hurt and poison it. Every blow lands, and an Attack
// strikes at once, so three strokes kill the wolf: at the Attack, 150 and 300 later.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Cartridge } from '../src/runtime/decision.ts';
import { cartridgeOf, reload } from './harness.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'loka-win-'));

function edit(path: string, change: (c: any) => void) {
  const file = join(dir, path);
  const c = JSON.parse(readFileSync(file, 'utf8'));
  change(c);
  writeFileSync(file, JSON.stringify(c));
}
function add(path: string, c: object) {
  mkdirSync(join(dir, path, '..'), { recursive: true });
  writeFileSync(join(dir, path), JSON.stringify(c));
}
const spell = (word: string, steps: object[]) =>
  add(`actions/${word}.json`, {
    name: 'win.word',
    aliases: [word],
    target: { kind: 'spell', word, learned: 'spoken' },
    priority: 0,
    policy: { op: 'all', items: [] },
    outcomes: { success: { steps, narration: { actor: 'win.word' } } },
  });
const fact = { version: 1, scopes: ['player'], meaning: 'A test fact.' };
const bool = (value: boolean) => ({ ...fact, value_type: { type: 'bool', default: value } });
const status = (rest: object) => ({
  tick_every: 100,
  resource: 'hp',
  name: 'win.word',
  narration: { applied: 'win.word', tick: 'win.word', expired: 'win.word' },
  ...rest,
});
const snare = { op: 'status.apply', status: 'held', npc: 'wolf' };
const hurt = (amount: number) => ({ op: 'damage', npc: 'wolf', kind: 'fire', amount });

let compiled: object;
try {
  cpSync(join(root, 'cartridges/ranged_sampler'), dir, { recursive: true });
  edit('cartridge.json', (c) => {
    c.requires.kernel_api.at_least = '1.168';
    for (const k of [
      'scripted_action',
      'status',
      'inspectable_detail',
      'target_resolution',
      'check',
    ])
      c.requires.capabilities[k] = 1;
    c.world.combat.initiative = true;
    c.world.combat.player_attack.skill = 'fists';
    Object.assign(c.world.combat.narration, { ally_hit: 'win.word', ally_miss: 'win.word' });
    c.world.derived = { damage: { terms: [{ skill: 'archery', per_point: 1, pivot: 1 }] } };
    c.world.levelling = {
      thresholds: [1000],
      points_per_level: 1,
      kills: [
        { npc: 'wolf', experience: 10 },
        { npc: 'goblin', experience: 5 },
      ],
      level_up: 'win.word',
    };
    c.world.death_credit = [{ npc: 'wolf', room: 'field', fact: 'wolf_dead' }];
  });
  edit('text.json', (c) => {
    c['win.word'] = 'So it is.';
    c['combat.sanctuary'] = 'Not here.';
  });
  edit('skills/archery.json', (c) => (c.growth = [1, 3]));
  add('skills/fists.json', { name: 'win.word', requirement: 'win.word', growth: [1] });
  edit('items/bow.json', (c) => {
    delete c.weapon.ranged;
    Object.assign(c.weapon.attack, { damage_min: 2, damage_max: 2 });
  });
  edit('npcs/wolf.json', (c) => (c.attack.chance = 0));
  edit('npcs/goblin.json', (c) => (c.attack.chance = 0));
  add('npcs/guard.json', {
    keywords: ['guard'],
    name: 'win.word',
    room_line: 'win.word',
    description: 'win.word',
    room: 'field',
    hp: { minimum: 0, maximum: 9, start: 9, gain: 0 },
    attack: { chance: 100, damage_min: 4, damage_max: 4 },
  });
  add('facts.json', { facts: { spoken: bool(true), wolf_dead: bool(false) } });
  add('statuses/held.json', status({ duration: 600, blocks: ['attack'] }));
  add('statuses/sick.json', status({ duration: 250, per_tick: -6 }));
  spell('hold', [snare]);
  spell('bolt', [hurt(6)]);
  spell('sting', [snare, hurt(1)]);
  spell('venom', [{ op: 'status.apply', status: 'sick', npc: 'wolf' }]);
  const out = join(dir, 'artifact.json');
  execFileSync('mix', ['loka.compile', dir, out, '--allow-placeholders'], {
    cwd: root,
    stdio: 'pipe',
  });
  compiled = cartridgeOf(readFileSync(out));
} finally {
  rmSync(dir, { recursive: true });
}

export const at = 'ranged_sampler@0.0.1';
/** The cartridge changed by `change`, loaded again. */
export function winCartridge(change?: (c: any) => void) {
  const r = reload(compiled, change);
  assert.ok(r.ok, JSON.stringify(r));
  return r.cartridge as Cartridge;
}
