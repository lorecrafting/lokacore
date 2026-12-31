// mutate-covers: src/runtime/proposal_hours.ts
// Two jobs of one instant that change one thing (loka-6tddw): they run one after the other in a fixed order,
// never by job id. Each test walks 16 world contexts, so both id orders occur. Literals by hand from the samplers.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { newWorld } from '../src/index.ts';
import type { World } from '../src/runtime/decision.ts';
import type { DefinitionRef, EncounterRow } from '../src/contracts.gen.ts';
import { key } from '../src/foundation/compose.ts';
import { barrierState } from '../src/mechanics/lookups.ts';
import { level, resourceRef } from '../src/mechanics/resource.ts';
import * as crow from './crow_fixture.ts';
import * as deer from './deer_fixture.ts';
import * as water from './water_fixture.ts';
import { cartridgeOf, commands, ctx, reload } from './harness.ts';

type Send = ReturnType<typeof commands>;
type Edit = (c: any) => void;

function compiled(name: string) {
  const dir = mkdtempSync(join(tmpdir(), `loka-${name}-`));
  try {
    const cwd = fileURLToPath(new URL('../../../', import.meta.url));
    execFileSync('mix', ['loka.compile', `cartridges/${name}`, join(dir, 'a')], {
      cwd,
      stdio: 'pipe',
    });
    return cartridgeOf(readFileSync(join(dir, 'a')));
  } finally {
    rmSync(dir, { recursive: true });
  }
}
const loaded = (base: object, edit: Edit) => {
  const r = reload(base, edit);
  assert.ok(r.ok, JSON.stringify(r));
  return r.cartridge;
};
const typed =
  (name: string, version = '0.0.1') =>
  (kind: string, k: string) =>
    ({ cartridge_id: name, cartridge_version: version, kind, key: k }) as DefinitionRef;
/** One more rule of `prefix` on `on`, open for the one hour `from`; `after` it so many seconds. */
const rule = (c: any, prefix: string, on: object, step: object, from?: number, after?: number) => {
  for (const cap of ['reaction', 'fact'])
    c.lock.capabilities[cap] = c.manifest.requires.capabilities[cap] = 1;
  const when = from === undefined ? {} : { when: { op: 'time_window', from, to: from + 1 } };
  const key = after ? 'later' : 'meets';
  const late = after && { after };
  (c.reactions ??= {})[`${prefix}:reaction/${key}`] = { key, on, ...when, ...late, steps: [step] };
};
const HOURLY = { event: 'clock_hour' };
const waited = (w: World, s: Send, until: number): World => {
  if (w.cartridge.manifest.time_policy?.profile === 'real_elapsed') return s.elapsed(w, until);
  const r = s.send(w, { type: 'wait', until });
  assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
  return r.world;
};

/** The rows and places of what the world was made with; a created thing's id differs with its command. */
const settled = ({ state: s, entities }: World) => ({
  facts: s.facts,
  barriers: s.barriers,
  resources: s.resources,
  jobs: Object.keys(s.jobs ?? {}).length,
  places: Object.fromEntries(
    Object.entries(s.containers).filter(
      ([id, at]) => entities[id] && !s.created?.[id] && !s.created?.[at],
    ),
  ),
});

/** What `show` reads at `at` in each context; the jobs due then must come in more than one id order.
 * One wait to `until` ends as the same wait in steps of a quarter hour. */
function each(
  c: World['cartridge'],
  at: number,
  show: (w: World) => unknown,
  want: unknown,
  setup: (w: World, s: Send) => World = (w) => w,
  { orders = 2, until = at } = {},
) {
  const seen = new Set<string>();
  for (const k of '0123456789abcdef') {
    const s = commands('bbbbbbbb-0000-4000-8000');
    const w = setup(
      newWorld(c, ctx(`${k.repeat(8)}-0000-4000-8000-000000000001`), [1, 2, 3, 4]),
      s,
    );
    const due = Object.entries(w.state.jobs!)
      .filter(([, j]) => j.status === 'pending' && j.due_time === at)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([, j]) => j.job.kind + (j.sight ? '/sight' : ''));
    seen.add(due.join());
    assert.deepEqual(show(waited(w, s, at)), want, `context ${k}: ${due}`);
    let steps = w;
    while (steps.state.clock < until)
      steps = waited(
        steps,
        s,
        Math.min(until, steps.state.clock - (steps.state.clock % 900) + 900),
      );
    assert.deepEqual(settled(waited(w, s, until)), settled(steps), `one wait, context ${k}`);
  }
  assert.equal(seen.size, orders, [...seen].join(' | '));
}

const S = 'schedule_sampler@0.0.1';
const schedule = compiled('schedule_sampler');
const maudIn = (w: World) =>
  Object.keys(w.roomIds).find(
    (r) => w.roomIds[r] === w.state.containers[w.entityIds[`${S}:npc/maud`]!],
  );
const sends = {
  op: 'npc.move',
  npc: typed('schedule_sampler')('npc', 'maud'),
  room: typed('schedule_sampler')('room', 'green'),
};

// Breaks: a clock rule and a person's own schedule move him at one hour, and time never moves again.
test('a rule sends Maud to the green at the hour her schedule sends her to the garden', () => {
  each(
    loaded(schedule, (c) => rule(c, S, HOURLY, sends, 8)),
    28800,
    maudIn,
    `${S}:room/green`,
  );
});

// Breaks: one wait over several hours runs the clock at the first of them, before what falls due later.
test('one wait from five to eight tells the clock at eight, after her schedule', () => {
  const c = loaded(schedule, (c) => {
    rule(c, S, HOURLY, sends, 8);
    c.calendar.start = 18000;
  });
  const s = commands('bbbbbbbb-0000-4000-8000');
  const w = newWorld(c, ctx('aaaaaaaa-0000-4000-8000-000000000001'), [1, 2, 3, 4]);
  assert.equal(maudIn(waited(w, s, 28800)), `${S}:room/green`);
});

// Breaks: a delayed rule due at an hour runs before the clock's rules of that hour, which then have the last word.
test('a delayed rule due at eight sends Maud home after the rule of eight sent her to the green', () => {
  const home = { ...sends, room: typed('schedule_sampler')('room', 'cottage') };
  each(
    loaded(schedule, (c) => {
      rule(c, S, HOURLY, sends, 8);
      rule(c, S, HOURLY, home, undefined, 3600);
      c.calendar.start = 21600;
    }),
    28800,
    maudIn,
    `${S}:room/cottage`,
    (w, s) => waited(w, s, 25200),
    { orders: 5 },
  );
});

// Breaks: a wait that ends past the hour runs the clock's rules at its end, so what falls due later in it, or at that
// hour, writes the same pool in the past: the press is refused.
test('a rope coiled from half past to half past pays what each hour and a delayed rule take', () => {
  const P = 'scene_sampler';
  const tires = { op: 'resource.adjust', resource: typed(P)('resource', 'ma'), by: -1 };
  const c = loaded(compiled(P), (c) => {
    rule(c, `${P}@0.0.1`, HOURLY, tires);
    rule(c, `${P}@0.0.1`, HOURLY, tires, undefined, 3600);
  });
  const s = commands('bbbbbbbb-0000-4000-8000');
  const w = waited(
    waited(newWorld(c, ctx('aaaaaaaa-0000-4000-8000-000000000001'), [1, 2, 3, 4]), s, 25200),
    s,
    27000,
  );
  const coiled = s.play(w, { type: 'perform', action: 'coil_rope' });
  assert.deepEqual(coiled.state.resources, waited(waited(w, s, 28800), s, 30600).state.resources);
});

// Breaks: the rule that answers a job's own event may not write what the job wrote: one job alone stops time.
test('a rule that answers Maud entering the garden sends her on to the green', () => {
  const { npc } = sends;
  const on = {
    event: 'entity_entered_room',
    npc,
    room: typed('schedule_sampler')('room', 'garden'),
  };
  each(
    loaded(schedule, (c) => rule(c, S, on, sends)),
    28800,
    maudIn,
    `${S}:room/green`,
    undefined,
    {
      orders: 1,
    },
  );
});

// Breaks: a clock rule sets the gate the guard unlocks, passes and locks at that hour. The rule has the last word.
test('a rule opens the gate at the hour the guard locks it behind him', () => {
  const D = 'doors_sampler@0.0.1';
  const gate = typed('doors_sampler')('barrier', 'gate');
  const c = loaded(compiled('doors_sampler'), (c) =>
    rule(c, D, HOURLY, { op: 'barrier.set', barrier: gate, to: 'open' }, 9),
  );
  const show = (w: World) => [
    barrierState(w, gate),
    w.state.containers[w.entityIds[`${D}:npc/guard`]!] === w.roomIds[`${D}:room/keep`],
  ];
  each(c, 32400, show, ['open', true], (w, s) => waited(w, s, 28800));
});

/** The willow deer never strikes back, and the way it would flee is shut. */
const cornered = (hp?: number) =>
  loaded(deer.content, (c) => {
    c.populations[deer.ref('population', 'willow_deer')].wander_when = {
      op: 'not',
      item: { op: 'all', items: [] },
    };
    const npc = c.npcs[deer.ref('npc', 'willow_deer')];
    if (hp) npc.hp = { ...npc.hp, start: hp, maximum: hp };
    npc.attack.chance = 0;
    c.lock.capabilities.barrier = c.manifest.requires.capabilities.barrier = 1;
    c.barriers = {
      ...c.barriers,
      [deer.ref('barrier', 'bar')]: {
        initial: 'closed',
        key: 'bar',
        keywords: ['bar'],
        name: npc.name,
      },
    };
    for (const r of Object.values<any>(c.rooms))
      for (const x of Object.values<any>(r.exits))
        if (x.to.key === 'drowned_oak') x.barrier = { ...x.to, kind: 'barrier', key: 'bar' };
  });
const prey = (w: World) =>
  Object.entries(w.state.created!).filter(
    ([, i]) =>
      i.definition.key === 'willow_deer' && i.origin.kind === 'spawned' && i.origin.role === 'prey',
  );
const hunted = (w: World, s: Send) => {
  for (const direction of ['south', 'south', 'west']) w = s.play(w, { type: 'move', direction });
  return s.play(w, { type: 'attack', target_id: prey(w)[0]![0] });
};

// Breaks: a deer with nowhere to flee takes fright at the instant the blow kills it. It dies once.
test('a cornered deer is slain at the instant it sees the player', () => {
  const slain = (w: World) => {
    const slot = Object.values(w.state.population_slots!).filter((s) => s.replacement_due !== null);
    return [prey(w).length, slot.length, Object.values(w.state.encounters!).map((e) => e!.status)];
  };
  each(cornered(2), 65100, slain, [1, 1, ['closed']], (w, s) => s.elapsed(hunted(w, s), 64950), {
    until: 65400,
  });
});

// Breaks: a wait over the instant a cornered deer sees the player may not go on with its fight, so time stops.
test('the fight with a cornered deer goes on after it sees the player', () => {
  const c = cornered(30);
  const rounds = (w: World) =>
    Object.values(w.state.encounters!).map((e: EncounterRow) => [e.status, e.round]);
  // Round 1 at 64800, the start of the fight; one more each 150.
  each(c, 65400, rounds, [['open', 5]], hunted, { orders: 1 });
});

// Breaks: a crow takes a coin at the instant it is struck dead. The blow comes first, so the coin stays where it lay.
test('a crow slain at the instant it takes a coin leaves it', () => {
  const g = crow.genesis((c) => {
    c.world.combat.player_attack = { chance: 100, damage_min: 1, damage_max: 1 };
    c.world.combat.interval = 150;
  });
  const coin = (w: World) => w.entityIds[`${crow.prefix}:item/old_coin`]!;
  const lies = (w: World) =>
    w.state.containers[coin(w)] === w.roomIds[`${crow.prefix}:room/burrow`];
  each(g.cartridge, crow.START + 150, lies, true, (w, s) => {
    for (const type of ['take', 'drop']) w = s.play(w, { type, item_id: coin(w) });
    const taker = Object.values(w.state.crows!).find((r) => r.phase === 'acquire')!;
    return s.play(w, { type: 'attack', target_id: taker.member_id });
  });
});

// Breaks: a man drowns at the instant his illness ticks: both write his hp. He dies once and wakes whole.
test('a drowning and an illness tick at one instant', () => {
  const ill = `${water.prefix}:status/ill`;
  const [id, version] = water.prefix.split('@');
  const as = typed(id!, version);
  const c = loaded(water.fresh().cartridge, (c) => {
    rule(c, water.prefix, HOURLY, { op: 'status.apply', status: as('status', 'ill') }, 19);
    c.lock.capabilities.status = c.manifest.requires.capabilities.status = 1;
    const say = 'skill.swim.label';
    const narration = { applied: say, expired: say, tick: say };
    const ticks = { duration: 7200, per_tick: -1, tick_every: 2400 };
    c.statuses = {
      [ill]: { key: 'ill', name: say, narration, resource: as('resource', 'hp'), ...ticks },
    };
  });
  const show = (w: World) => [
    level(w, w.body, resourceRef(w, 'hp')),
    w.state.containers[w.body] === w.roomIds[`${water.prefix}:room/chapel_nave`],
  ];
  each(c, 70800, show, [10, true], (w, s) => {
    const scope = { kind: 'player', character_id: w.character };
    const swims = key({ kind: 'fact', fact: as('fact', 'skill_swim'), scope });
    const state = { ...w.state, facts: { ...w.state.facts, [swims]: true } } as World['state'];
    return waited(s.play({ ...w, state }, { type: 'move', direction: 'down' }), s, 68400);
  });
});

// Breaks: an unpaid hireling leaves at the hour a rule hires him. The rule has the last word: he stays hired.
test('a rule hires Hal at the hour his unpaid wage ends his service', () => {
  const H = 'hireling_sampler@0.0.1';
  const as = typed('hireling_sampler');
  const c = loaded(compiled('hireling_sampler'), (c) => {
    c.calendar = { ...(deer.content as any).calendar, start: 0 };
    c.lock.capabilities.calendar = c.manifest.requires.capabilities.calendar = 1;
    c.world.group.wage.every = 3600;
    rule(
      c,
      H,
      HOURLY,
      { op: 'fact.assign', fact: as('fact', 'hired'), npc: as('npc', 'hal'), value: true },
      1,
    );
  });
  const hired = (w: World) => {
    const scope = { kind: 'player', character_id: w.character };
    const subject_id = w.entityIds[`${H}:npc/hal`]!;
    return key({ kind: 'fact', fact: as('fact', 'hired'), scope, subject_id });
  };
  each(
    c,
    3600,
    (w) => w.state.facts![hired(w)],
    true,
    (w) => {
      const purse = key({ kind: 'resource', resource: as('resource', 'coins'), entity_id: w.body });
      const resources = {
        ...w.state.resources,
        [purse]: { ...(w.state.resources![purse] as object), value: 0 },
      };
      return {
        ...w,
        state: { ...w.state, facts: { ...w.state.facts, [hired(w)]: true }, resources },
      } as World;
    },
  );
});

// Breaks: a quest's deadline runs before the rule that finishes the quest at that very hour, so it fails as late.
// So does a delayed rule due then.
test('a quest a rule resolves at the hour of its deadline is resolved', () => {
  const Q = 'quest_sampler';
  const quest = typed(Q)('quest', 'find_key');
  const sampler = compiled(Q);
  const world = (on: object, from?: number, after?: number) =>
    loaded(sampler, (c) => {
      c.calendar = { ...deer.content.calendar, start: 25200 };
      c.lock.capabilities.calendar = c.manifest.requires.capabilities.calendar = 1;
      c.quests[`${Q}@0.0.1:quest/find_key`].deadline.after = 3600;
      rule(c, `${Q}@0.0.1`, on, { op: 'quest.resolve', quest, outcome: 'done' }, from, after);
    });
  const ends = (w: World) => Object.values(w.state.quests!).map((q) => [q.state, q.outcome]);
  for (const c of [world(HOURLY, 8), world({ event: 'quest_activated' }, undefined, 3600)])
    each(c, 28800, ends, [['resolved', 'done']], (w, s) => {
      const item_id = w.entityIds[`${Q}@0.0.1:item/key`]!;
      return s.play(s.play(w, { type: 'accept_quest', quest }), { type: 'take', item_id });
    });
});
