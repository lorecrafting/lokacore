// loka-325f8: the story ends at the press, for good (docs/system/mechanics.md, The story's end; save.md,
// Time). The ending sampler's own files are joined to a sampler that has the danger each row needs.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { validate } from '../../../kernel/ts/src/foundation/validate.ts';
import { compiled } from './__tests__/compiled.ts';
import {
  bundled,
  checkpoint,
  coldReopen,
  elapsedHost,
  receipts,
} from './__tests__/elapsed-host.test.ts';

const RATE = 50;
const HOUR = 3600;
const sampler = (name: string) =>
  compiled(`cartridges/${name}`, ['--allow-placeholders']).canonical;
const ending = sampler('ending_sampler');
type Bundle = ReturnType<typeof bundled>;
type Host = ReturnType<typeof elapsedHost>;

/** `name`, its entry room holding the ledger whose closing ends the story and starts the dedication. */
function withEnding(name: string, change: (c: any, own: (k: string) => string) => void): Bundle {
  const c = JSON.parse(sampler(name));
  const e = JSON.parse(
    ending.replaceAll('ending_sampler', name).replaceAll('"landing"', `"${c.entry.key}"`),
  );
  for (const kind of ['facts', 'reactions', 'scenes', 'scripted_actions', 'story_points', 'text'])
    c[kind] = { ...c[kind], ...e[kind] };
  for (const caps of [c.lock, c.manifest.requires])
    caps.capabilities = { ...e.lock.capabilities, ...caps.capabilities };
  c.manifest.requires.kernel_api = e.manifest.requires.kernel_api;
  c.world = { ...c.world, ending: e.world.ending };
  const own = (k: string) => `${name}@0.0.1:${k}`;
  c.rooms[own(`room/${c.entry.key}`)].details = e.rooms[own('room/landing')].details;
  change(c, own);
  return bundled(c);
}
const ok = (a: Host, action_key: string, target_ids: string[] = [], input: object = {}) => {
  const r = a.game.invoke({ action_key, target_ids, input } as never);
  assert.equal(r.kind === 'saved' && r.decision.kind, 'accepted', JSON.stringify(r));
};
const view = (a: Host) => a.game.view().view;
const pass = (a: Host, seconds: number) => {
  a.clock.wall += (seconds * 1000) / RATE;
  a.clock.mono += (seconds * 1000) / RATE;
};
const settle = (a: Host) => {
  for (let i = 0, s = a.game.pulse(); ; s = a.game.pulse('drain'), i++) {
    if (s.kind === 'ready') return;
    assert.ok(s.kind === 'catching_up' && i < 50, JSON.stringify(s));
  }
};
const offering = (a: Host, action: string) =>
  view(a).entities.find((e) => e.actions.some((x) => x.action_key === action))!.id;
const close = (a: Host) => ok(a, 'close_ledger');
const read = (a: Host) => {
  const s = (view(a) as any).scene;
  ok(a, 'continue', [], { scene: s.scene, line: s.index });
};
const buttons = (a: Host) => view(a).actions.map((x) => x.action_key);
function file(t: { after: (f: () => void) => void }) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-ending-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, 'save.db');
}

const HP = (start: number) => ({ key: 'hp', minimum: 0, maximum: 20, start, gain: 0 });
const go = (direction: string) => (a: Host) => ok(a, 'move', [], { direction });

/** What is still owed at the closing press; `lost` is what it does to a player whose story goes on. */
const ROWS: {
  name: string;
  world: () => Bundle;
  before: (a: Host) => void;
  press?: (a: Host) => void; // else the ledger
  lost: (v: ReturnType<typeof view>, was: ReturnType<typeof view>) => boolean;
}[] = [
  {
    name: 'a poison that kills within minutes, and hours to lie dead after it',
    world: () => withEnding('recap_sampler', (c, own) => (c.resources[own('resource/hp')] = HP(1))),
    before: (a) => (go('east')(a), go('west')(a)),
    lost: (v, was) => v.time >= was.time + 3 * HOUR,
  },
  {
    name: 'a fight, the player bleeding, closed by a spell',
    world: () =>
      withEnding('bleed_sampler', (c, own) => {
        for (const npc of Object.values(c.npcs) as any[]) if (npc.attack) npc.attack.chance = 100;
        c.world.combat.player_attack.chance = 0;
        c.facts[own('fact/known')] = {
          ...c.facts[own('fact/shut')],
          key: 'known',
          value_type: { type: 'bool', default: true },
        };
        const known = { ...c.entry, kind: 'fact', key: 'known' };
        c.scripted_actions[own('action/close_ledger')].target = {
          kind: 'spell',
          word: 'shut',
          learned: known,
        };
        // The spell keeps a vow, and the vow's end starts the last scene over the open fight.
        const vow = { ...c.entry, kind: 'quest', key: 'vow' };
        const offer = { label: 'actions.close_ledger' };
        const when = { op: 'fact_compare', fact: known, equals: true };
        const objective = { evidence: 'current_state', policy: when };
        c.quests = { [own('quest/vow')]: { key: 'vow', name: offer.label, offer, objective } };
        c.lock.capabilities.quest = c.manifest.requires.capabilities.quest = 1;
        c.reactions[own('reaction/vow_kept')] = {
          ...c.reactions[own('reaction/ledger_closed')],
          key: 'vow_kept',
          steps: [{ op: 'quest.resolve', quest: vow, outcome: 'done' }],
        };
        c.scenes[own('scene/dedication')].on = { quest: vow, outcome: 'done' };
      }),
    before: (a) => {
      ok(a, 'vow');
      ok(a, 'attack', [offering(a, 'attack')]);
      pass(a, 150);
      settle(a);
      assert.ok(view(a).combat && view(a).bleeding);
    },
    press: (a) => ok(a, 'cast', [], { word: 'shut' }),
    lost: (v, was) => v.place.id !== was.place.id,
  },
  {
    name: 'a talk left open',
    world: () => withEnding('water_sampler', () => {}),
    before: (a) => ok(a, 'sedge_swim', [offering(a, 'sedge_swim')]),
    lost: (v) => v.choice !== undefined,
  },
  {
    name: 'a breath that runs out',
    world: () =>
      withEnding('water_sampler', (c, own) => {
        const { details } = c.rooms[own('room/pool')];
        delete c.rooms[own('room/pool')].details;
        c.rooms[own('room/pool_bottom')].details = details;
        c.scripted_actions[own('action/close_ledger')].target.room.key = 'pool_bottom';
        c.scenes[own('scene/dedication')].on.room.key = 'pool_bottom';
      }),
    before: (a) => {
      ok(a, 'sedge_swim', [offering(a, 'sedge_swim')]);
      const { continuation_id } = (view(a) as any).choice;
      ok(a, 'choose', [], { continuation_id, choice_id: 'learn' });
      go('down')(a);
    },
    lost: (v, was) => v.place.id !== was.place.id,
  },
  {
    name: 'a meal still at work',
    world: () => withEnding('fed_sampler', () => {}),
    before: (a) => {
      const bread = offering(a, 'take');
      ok(a, 'take', [bread]);
      ok(a, 'consume', [bread]);
    },
    lost: (v, was) => hp(v) > hp(was),
  },
];
const hp = (v: ReturnType<typeof view>) =>
  v.resources!.find((r) => r.resource.key === 'hp')!.current;
const reopen = (path: string, a: Host, bundle: Bundle, hours: number) => {
  a.sql.close();
  return elapsedHost(path, { wall: a.clock.wall + (hours * HOUR * 1000) / RATE, mono: 0 }, bundle);
};

for (const row of ROWS)
  // Breaks: the clock goes on after the press, or the press's own minutes still pass, so the player
  // dies on their last page, or the save is "catching up" for ever or does not open.
  test(`closed wins over ${row.name}`, (t) => {
    const path = file(t);
    const bundle = row.world();
    const press = row.press ?? close;
    const a = elapsedHost(path, undefined, bundle);
    a.game.pulse();
    row.before(a);
    const was = view(a);
    press(a);
    assert.equal(a.game.pulse().kind, 'ready');

    const b = reopen(path, a, bundle, 9); // closed on the dedication's first line, and nine hours on
    assert.equal(b.game.pulse('resume').kind, 'ready');
    assert.deepEqual([buttons(b), view(b).closed], [['continue'], undefined]);
    read(b);
    read(b);
    const end = view(b);
    assert.deepEqual(validate('GameView', end), []);
    assert.deepEqual({ ...end.closed }, { afterword: ['afterword.one', 'afterword.two'] });
    assert.deepEqual(
      [
        end.time,
        end.place.id,
        end.resources,
        end.combat,
        end.bleeding,
        end.water,
        end.conditions,
        end.choice,
        buttons(b),
      ],
      [
        was.time,
        was.place.id,
        was.resources,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        [],
      ],
    );
    const lines = receipts(b.sql);

    const c = reopen(path, b, bundle, 24 * 400);
    assert.equal(c.game.pulse('resume').kind, 'ready');
    pass(c, 9 * HOUR);
    assert.equal(c.game.pulse().kind, 'ready');
    assert.deepEqual(view(c), end);
    assert.equal(receipts(c.sql), lines);
    c.sql.close();
    coldReopen(path, bundle);

    // The control: the same press, with the rule that ends the story gone.
    const d = JSON.parse(bundle.canonical);
    for (const key of Object.keys(d.reactions))
      if (/ledger_closed/.test(key)) delete d.reactions[key];
    const on = elapsedHost(undefined, undefined, bundled(d));
    on.game.pulse();
    row.before(on);
    press(on);
    pass(on, 2 * HOUR);
    settle(on);
    assert.ok(row.lost(view(on), was), JSON.stringify([was, view(on)]));
  });

// Breaks: hours owed at the press are dropped, or passed after it, in place of passing first.
test('hours owed when the ledger closes pass before it, and none after', () => {
  const a = elapsedHost(undefined, undefined, bundled(JSON.parse(ending)));
  a.game.pulse();
  const { time } = view(a);
  pass(a, 5 * HOUR);
  close(a);
  assert.equal(view(a).time, time + 5 * HOUR);
  pass(a, 5 * HOUR);
  assert.equal(a.game.pulse().kind, 'ready');
  assert.equal(view(a).time, time + 5 * HOUR);
  assert.equal(checkpoint(a.sql).target, time + 5 * HOUR);
});

// Breaks: the press's own minutes pass after the end (a world with no real clock gives an action a
// duration), so the poison is overdue and the save does not open.
test('the minutes the closing press would take do not pass', (t) => {
  const path = file(t);
  const bundle = withEnding('recap_sampler', (c, own) => {
    delete c.manifest.time_policy;
    delete c.world.death.wake_after;
    c.resources[own('resource/hp')] = HP(1);
    c.scripted_actions[own('action/close_ledger')].duration = 600;
  });
  const a = elapsedHost(path, undefined, bundle);
  go('east')(a);
  go('west')(a);
  const { time, place } = view(a);
  close(a);
  const b = reopen(path, a, bundle, 0);
  assert.deepEqual(buttons(b), ['continue']);
  assert.deepEqual([view(b).time, view(b).place.id], [time, place.id]);
  b.sql.close();
});

// Breaks: an NPC the closing press itself brings, who attacks on arrival, opens a fight on a story
// that ended: its line is the last thing told, over rows that never run.
test('nobody attacks as the story ends', () => {
  const attacked = (ends: boolean) => {
    const bundle = withEnding('recap_sampler', (c, own) => {
      c.scenes = {}; // no last scene, which alone would hold the attack off
      const fighting = JSON.parse(sampler('bleed_sampler'));
      c.manifest.requires.capabilities.combat = c.lock.capabilities.combat = 1;
      c.world.combat = fighting.world.combat;
      Object.assign(c.text, fighting.text);
      const garden = { ...c.entry, key: 'garden' };
      Object.assign(c.npcs[own('npc/maud')], {
        ...{ room: garden, daily_schedule: { '6': garden } },
        hp: { minimum: 0, maximum: 5, start: 5, gain: 0 },
        attack: { chance: 100, damage_min: 1, damage_max: 1 },
        disposition: {
          hostile: { op: 'all', items: [] },
          engage: 'afterword.two',
          attacks_on_arrival: true,
        },
      });
      const come = { op: 'npc.move', npc: { ...c.entry, kind: 'npc', key: 'maud' }, room: c.entry };
      const rule = c.reactions[own('reaction/ledger_closed')];
      rule.steps = [come, ...rule.steps.filter((s: any) => ends || s.op !== 'end_story')];
    });
    const a = elapsedHost(undefined, undefined, bundle);
    a.game.pulse();
    const r: any = a.game.invoke({
      action_key: 'close_ledger',
      target_ids: [],
      input: {},
    } as never);
    assert.equal(r.decision?.kind, 'accepted', JSON.stringify(r));
    const told = (r.decision.narration ?? []).some((n: any) => n.key === 'afterword.two');
    return [told, r.decision.delta.ops.some((o: any) => o.op.startsWith('encounter.'))];
  };
  assert.deepEqual(attacked(false), [true, true]);
  assert.deepEqual(attacked(true), [false, false]);
});

// Breaks: the last view still offers a shop, whose every trade is refused.
test('a closed story has no shop', (t) => {
  const a = elapsedHost(
    file(t),
    undefined,
    withEnding('prices_sampler', () => {}),
  );
  a.game.pulse();
  const shops = () => view(a).entities.filter((e) => e.shop).length;
  assert.equal(shops(), 1);
  close(a);
  read(a);
  read(a);
  assert.ok(view(a).closed);
  assert.deepEqual([shops(), validate('GameView', view(a))], [0, []]);
});
