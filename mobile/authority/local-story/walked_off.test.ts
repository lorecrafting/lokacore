// Where a creature or the player stands is the rules' to say, not the open's (save.md, What reopen
// proves): each save here is made by play through real SQLite and must open again, by itself.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import type { EntityId } from '../../../kernel/ts/src/contracts.gen.ts';
import { hydrate } from '../../../kernel/ts/src/runtime/created.ts';
import { living } from '../../../kernel/ts/src/mechanics/death/shared.ts';
import { trailFacts } from '../../../kernel/ts/src/content/cartridge_trails.ts';
import { fragment } from '../../../kernel/ts/test/fragment.ts';
import { presses } from '../../../kernel/ts/play/press.ts';
import { patrolSource } from '../../../kernel/ts/test/patrol_fixture.ts';
import type { Intent } from '../../packages/game-view/session.ts';
import { caughtUp } from '../../app/author/place.ts';
import { compiled } from './__tests__/compiled.ts';
import { elapsedHost } from './__tests__/elapsed-host.test.ts';

type Bundle = ReturnType<typeof compiled>;

/** A new game of `bundle` in a file of its own; its host is a release's, so a refusal is save_corrupt. */
function play(t: TestContext, bundle: Bundle) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-walked-off-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const clock = { wall: 10000, mono: 0 };
  const open = () => elapsedHost(join(dir, 'save.db'), clock, bundle);
  let a = open();
  t.after(() => a.sql.close());
  const world = () => a.game.world();
  const rows = () => JSON.stringify(a.sql.prepare('SELECT * FROM state_row ORDER BY 1, 2').all());
  const press = (action_key: string, target_ids: string[] = [], input: object = {}) => {
    const r = a.game.invoke({ action_key, target_ids, input } as never);
    assert.equal(r.kind === 'saved' && r.decision.kind, 'accepted', JSON.stringify(r));
  };
  const { id, version } = world().cartridge.manifest;
  const prefix = `${id}@${version}`;
  return {
    world,
    /** Presses the button on the page that `which` picks. */
    offer(which: (b: Intent) => boolean) {
      const b = presses(a.game.view().view, a.game).find(which)!;
      press(b.action_key, b.target_ids as never, b.input);
    },
    press,
    go: (...ways: string[]) => ways.forEach((direction) => press('move', [], { direction })),
    /** Game seconds pass, at the 50 a real second these cartridges run at. */
    wait(seconds: number) {
      clock.wall += seconds * 20;
      clock.mono += seconds * 20;
      assert.equal(caughtUp(a.game), 'ready');
    },
    room: (key: string) => world().roomIds[`${prefix}:room/${key}`]!,
    at: (id: string) => world().state.containers[id as EntityId],
    npc: (key: string) => world().entityIds[`${prefix}:npc/${key}`]!,
    members: (plan: string) =>
      Object.entries(world().state.created ?? {})
        .filter(
          ([, { origin: o }]) => o.kind === 'spawned' && o.role !== 'loot' && o.by.key === plan,
        )
        .map(([id]) => id as EntityId),
    /** The save as it lies on disk, opened by a new launch, which changes none of it. */
    reopen() {
      const before = rows();
      a.sql.close();
      a = open();
      assert.equal(rows(), before);
    },
  };
}

// Break (loka-t8yic): the load refuses a member its hunt took out of its plan's area, alive or killed there.
test('a hunter that followed the player out of its area opens again, alive and dead', (t) => {
  const g = play(t, compiled('cartridges/tracks_sampler'));
  g.wait(3450);
  g.go('north');
  g.wait(300);
  const hunter = g.members('hunters')[0]!;
  assert.equal(g.at(hunter), g.room('burrow'));
  g.reopen();
  g.press('attack', [hunter]);
  for (let i = 0; living(g.world(), hunter) && i < 40; i++) g.wait(150);
  assert.ok(!living(g.world(), hunter));
  assert.equal(g.at(hunter), g.room('burrow'));
  g.reopen();
  g.go('south');
});

// Break (loka-t8yic): the load counts only the rooms the cartridge writes, so a hunter in a room the
// player built refuses it. The showcase's hens hunt here, as no public world has both.
test('a hunter in a room the player built opens again', (t) => {
  const showcase = fragment('protocol/fixtures/toolbox_showcase_hash.json');
  const hunting = showcase.bundle((c) => {
    const hens = c.populations[`${showcase.prefix}:population/hens`];
    delete hens.wander_when;
    hens.hunts = true;
    for (const [key, fact] of Object.entries(trailFacts(c)))
      c.facts[`${showcase.prefix}:fact/${key}`] = fact;
    c.world.trails = { fresh_for: 86400, leads: {} };
  });
  const g = play(t, hunting);
  g.go('north', 'west', 'west');
  const service = showcase.ref('service', 'raise_hut_plain');
  g.press('raise_hut_plain', [g.npc('carpenter')], { service, quoted_price: 5 });
  g.go('east', 'north');
  const hut = g.at(g.world().body);
  const inside = () => g.members('hens').filter((hen) => g.at(hen) === hut);
  for (let i = 0; !inside().length && i < 12; i++) g.wait(3600);
  assert.ok(g.world().state.created![hut!] && inside().length);
  g.reopen();
});

/** `c` with one rule: who comes to `room` calls `who` there. */
function called(c: any, room: object, who: object) {
  c.lock.capabilities.reaction = c.manifest.requires.capabilities.reaction = 1;
  c.reactions = {
    [`${c.manifest.id}@${c.manifest.version}:reaction/called`]: {
      key: 'called',
      on: { event: 'entity_entered_room', room },
      steps: [{ op: 'npc.move', room, ...who }],
    },
  };
}

// Break (loka-t8yic): the load asks a member born with the world for no room, or asks a hunter only,
// so a damaged row puts it in the player's pack, where no page and no job can move it again.
test('a hunter or a deer born with the world does not open inside the player', (t) => {
  for (const [name, plan] of [
    ['tracks_sampler', 'hunters'],
    ['shoo_sampler', 'orchard_deer'],
  ] as const) {
    const g = play(t, compiled(`cartridges/${name}`));
    const { state, body } = g.world();
    const loads = (at: EntityId) => {
      const containers = { ...state.containers, [g.members(plan)[0]!]: at };
      return !!hydrate(g.world(), { ...state, containers }, true);
    };
    assert.deepEqual([body!, g.at(body!)!].map(loads), [false, true], plan);
  }
});

// Break (loka-t8yic): the next job of a crow a rule took off its corridor in mid-errand faults, so no
// time ever passes again.
for (const [last, ways, end] of [
  ['ferry_landing', ['east'], 'in the nest'],
  ['reed_path', ['east', 'south'], 'on the ground there'],
] as const)
  test(`a crow a rule calls to the ${last} opens again and its coin ends ${end}`, (t) => {
    const { bundle, ref, prefix } = fragment('protocol/fixtures/shoo_sampler_hash.json');
    const g = play(
      t,
      bundle((c) => called(c, ref('room', last), { plan: ref('population', 'crow') })),
    );
    const item = (key: string) => g.world().entityIds[`${prefix}:item/${key}`]!;
    const [coin, crow] = [item('old_coin'), g.members('crow')[0]!];
    g.go('west');
    g.press('take', [coin]);
    g.press('drop', [coin]);
    g.wait(150);
    g.go(...ways);
    assert.deepEqual([g.at(coin), g.at(crow)], [crow, g.room(last)]);
    g.reopen();
    g.wait(900);
    assert.equal(g.at(coin), last === 'reed_path' ? g.room(last) : item('crow_nest'));
    assert.equal(Object.values(g.world().state.crows!)[0]!.phase, 'idle');
    g.reopen();
  });

const watch = fragment('protocol/fixtures/cartridge_sampler_hash.json');
const on = (key: string) => watch.ref('room', key);

/** A patrol just begun at the watch post, beside its leader Tobin. */
function patrolling(t: TestContext, change: (c: any) => void) {
  const bundle = watch.bundle((c) => {
    patrolSource(c);
    change(c);
  });
  const g = play(t, bundle);
  const say = (choice_id: string) => {
    g.press('tobin_watch', [g.npc('tobin')]);
    g.offer((b) => 'choice_id' in b.input && b.input.choice_id === choice_id);
  };
  g.go('north', 'north', 'north', 'east');
  say('start');
  const status = () => Object.values(g.world().state.patrols!)[0]!.status;
  return { ...g, say, status, tobin: () => g.at(g.npc('tobin')) };
}

// Break (loka-t8yic): the load refuses a patrol whose leader a rule moved off the room its route is at.
test('a patrol whose leader a rule moved opens again', (t) => {
  const g = patrolling(t, (c) => called(c, on('east_gate'), { npc: watch.ref('npc', 'tobin') }));
  g.go('west', 'south', 'east');
  assert.deepEqual([g.status(), g.tobin()], ['paused', g.room('east_gate')]);
  g.reopen();
  g.say('rejoin');
});

// Break (loka-t8yic): the load refuses a patrol whose player a ferry took from the leader's side.
test('a patrol whose player took a ferry opens again', (t) => {
  const text = 'movement.moved';
  const route = watch.ref('transport', 'ferry');
  const g = patrolling(t, (c) => {
    for (const k of ['transport', 'inspectable_detail'])
      c.lock.capabilities[k] = c.manifest.requires.capabilities[k] = 1;
    c.npcs[`${watch.prefix}:npc/tobin`].resource_starts = { mv: 0 };
    c.rooms[`${watch.prefix}:room/watch_post`].details = {
      quay: { aliases: ['quay'], description: text, transport: { route, title: text } },
    };
    c.actions[`${watch.prefix}:action/ferry`] = {
      key: 'ferry',
      command: 'use_transport',
      input: ['route', 'quoted_fare'],
      name: text,
      accessibility: text,
      policy: { op: 'all', items: [] },
      priority: 0,
      target: { kind: 'entity', scopes: ['inspectable_details'] },
    };
    c.transports = {
      [`${watch.prefix}:transport/ferry`]: {
        key: 'ferry',
        action: 'ferry',
        name: text,
        narration: text,
        detail: 'quay',
        room: on('watch_post'),
        destination: on('village_green'),
        reverse: route,
        fare: 0,
        currency: watch.ref('resource', 'mv'),
        recipient: watch.ref('npc', 'tobin'),
        recovery_rooms: [],
      },
    };
  });
  g.offer((b) => b.action_key === 'ferry');
  assert.equal(g.at(g.world().body), g.room('village_green'));
  assert.equal(g.tobin(), g.room('watch_post'));
  g.reopen();
  g.go('north', 'east');
});
