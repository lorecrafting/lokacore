// A shop's wares and coin move in ways its shop never sees (save.md, Shop recovery; loka-kgd.224): eaten, spilled by a
// corpse, given in talk, moved or paid by a rule. Each is ordinary play on a release, so each save opens again.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fragment } from '../../../kernel/ts/test/fragment.ts';
import { openGame } from './session.ts';
import { sqliteHost } from './__tests__/elapsed-host.test.ts';

const { bundle, ref, prefix } = fragment('protocol/fixtures/toolbox_showcase_hash.json');
type Run = (action_key: string, target_ids: string[], input?: object) => void;
/** The showcase from Nell's green with `change`, played by `play`, then opened again. */
function played(
  change: (c: any) => void,
  play: (
    run: Run,
    id: (ref: string) => string,
    wait: (seconds: number) => void,
    choice: () => unknown,
  ) => void,
) {
  const b = bundle((c) => {
    c.entry = ref('room', 'village_green');
    delete c.world.intro;
    change(c);
  });
  const clock = { wall: 10000, mono: 0 };
  const a = sqliteHost(undefined, clock);
  const game = openGame(a.db, b, a.host);
  const id = (r: string) => game.entityIds()[`${prefix}:${r}`]!;
  const run: Run = (action_key, target_ids, input = {}) => {
    const { token } = game.view();
    const r = game.invoke({ action_key, target_ids, input, view_freshness_token: token } as never);
    assert.equal(r.kind === 'saved' && r.decision.kind, 'accepted', JSON.stringify(r));
  };
  const wait = (seconds: number) => {
    clock.wall += seconds * 1000;
    clock.mono += seconds * 1000;
    game.pulse('active');
    while (game.pulse('drain').kind === 'catching_up');
  };
  play(run, id, wait, () => game.view().view.choice!.continuation_id);
  const was = JSON.stringify(game.view().view);
  const again = openGame(a.db, b, a.host);
  assert.equal(JSON.stringify(again.view().view), was);
  return { a, b, id };
}
const at = (c: any, kind: string, key: string) => c[kind][`${prefix}:${kind.slice(0, -1)}/${key}`];
const none = () => {};
const buy = (run: Run, id: (r: string) => string) =>
  run('buy', [id('npc/nell'), id('item/bread')], { quoted_price: 4 });
const rule = (c: any, on: object, step: object) => {
  c.reactions[`${prefix}:reaction/paid`] = { key: 'paid', on, steps: [step] };
};

test('bought, dropped, taken again', () =>
  void played(none, (run, id) => {
    buy(run, id);
    run('drop', [id('item/bread')]);
    run('take', [id('item/bread')]);
  }));
test('bought and eaten', () =>
  void played(
    (c) => (at(c, 'items', 'bread').edible = at(c, 'items', 'loaf').edible),
    (run, id) => {
      buy(run, id);
      run('consume', [id('item/bread')]);
    },
  ));
test('handed over in talk', () =>
  void played(
    (c) => {
      const { policy: _, quest: __, ...talk } = at(c, 'dialogues', 'wat_letter');
      const { hand_over: ___, ...deliver } = talk.choices.deliver;
      c.dialogues[`${prefix}:dialogue/nell_bread`] = {
        ...talk,
        key: 'nell_bread',
        npc: ref('npc', 'nell'),
        roles: {
          bread: { item: ref('item', 'bread'), role: 'item' },
          nell: { npc: ref('npc', 'nell'), role: 'npc' },
        },
        choices: { deliver: { ...deliver, hand_over: { item: 'bread', to: 'nell' } } },
      };
    },
    (run, id, _, choice) => {
      buy(run, id);
      run('nell_bread', [id('npc/nell')]);
      run('choose', [], { continuation_id: choice(), choice_id: 'deliver' });
    },
  ));
test('left in a corpse that decays', () =>
  void played(
    (c) => {
      Object.assign(at(c, 'npcs', 'boar'), {
        room: ref('room', 'village_green'),
        attack: { attacks: 1, chance: 100, damage_min: 100, damage_max: 100 },
      });
      c.world.death.player_corpse_decay = 1000;
    },
    (run, id, wait) => {
      buy(run, id);
      run('attack', [id('npc/boar')]);
      wait(60);
    },
  ));
test('bought where a rule answers the sale', () =>
  void played(
    (c) =>
      rule(
        c,
        { event: 'item_acquired', item: ref('item', 'bread') },
        { op: 'narrate', text: 'npc.nell.refuse' },
      ),
    buy,
  ));
// Breaks: a rule's coin, which joins the writer group of the purse's last writer, taken as a sale's second price.
for (const event of ['item_dropped', 'item_acquired'])
  test(`coin a rule pays on ${event}`, () =>
    void played(
      (c) =>
        rule(
          c,
          { event, item: ref('item', 'bread') },
          { op: 'resource.adjust', resource: ref('resource', 'pennies'), by: 3 },
        ),
      (run, id) => {
        buy(run, id);
        run('drop', [id('item/bread')]);
        run('take', [id('item/bread')]);
        run('sell', [id('npc/nell'), id('item/bread')], { quoted_price: 1 });
      },
    ));
// Breaks: a rule's restock of the ware the player just moved, which joins that move's writer group (hs-1), or its move of
// another ware beside it, taken as the player's own.
const bess = { in: 'npc', npc: ref('npc', 'bess') };
for (const [how, event, ware, from] of [
  ['dropped', 'item_dropped', 'bread', { in: 'room', room: ref('room', 'village_green') }],
  ['sold', 'item_acquired', 'bread', { in: 'npc', npc: ref('npc', 'nell') }],
  ['dropped', 'item_dropped', 'hall_bread', bess],
  ['bought', 'item_acquired', 'hall_bread', bess],
] as const)
  test(`${ware} cleared away by a rule as bread is ${how}`, () => {
    const { a } = played(
      (c) => {
        const to = { in: 'room', room: ref('room', 'midden') };
        const items = [ref('item', ware)];
        c.replenish[`${prefix}:replenish/clear`] = {
          key: 'clear',
          every: 1000000000,
          from,
          to,
          items,
          cap: 1,
          count: 1,
        };
        rule(
          c,
          { event, item: ref('item', 'bread') },
          { op: 'replenish.run', replenish: ref('replenish', 'clear') },
        );
      },
      (run, id) => {
        buy(run, id);
        if (how === 'dropped') run('drop', [id('item/bread')]);
        if (how === 'sold') run('sell', [id('npc/nell'), id('item/bread')], { quoted_price: 1 });
      },
    );
    const moves = a.db
      .getAllSync<{ response: string }>('SELECT response FROM receipt ORDER BY revision')
      .map((r) =>
        (JSON.parse(r.response).delta?.ops ?? []).filter((o: any) => o.op === 'entity.transfer'),
      );
    assert.equal(moves.at(-1).length, 2, 'the rule moved it too');
  });
// Breaks: a spawned creature's purse, which has no row, looked for in the save.
test('a world whose spawned creatures carry coin', () =>
  void played(
    (c) => (at(c, 'npcs', 'goblin').resource_starts = { pennies: 2 }),
    (run) => run('look', []),
  ));
// Breaks: a sale's line in another of its wordings (row W7) read as no sale's.
test('a sale told in other words, and no others', () => {
  const others = ['npc.nell.refuse', 'shop.sold'];
  const { a, b } = played(
    (c) => (c.alternates['shop.bought'] = others),
    (run, id) => {
      for (let i = 0; i < 3; i++) {
        buy(run, id);
        run('sell', [id('npc/nell'), id('item/bread')], { quoted_price: 1 });
      }
    },
  );
  const sold = () =>
    a.db
      .getAllSync<{ command_id: string; command: string; response: string }>(
        'SELECT * FROM receipt',
      )
      .filter((r) => JSON.parse(r.command).payload.type === 'buy');
  const told = sold().map((r) => JSON.parse(r.response).narration[0].key);
  assert.ok(
    told.some((key) => others.includes(key)),
    String(told),
  );
  for (const change of [
    "json_set(response,'$.narration[0].key','npc.wat.refuse')",
    "json_remove(response,'$.narration')",
  ]) {
    const [was] = sold();
    a.db.execSync(`UPDATE receipt SET response=${change} WHERE command_id='${was!.command_id}'`);
    assert.throws(() => openGame(a.db, b, a.host), /save_corrupt/, change);
    a.db.runSync(
      'UPDATE receipt SET response=? WHERE command_id=?',
      was!.response,
      was!.command_id,
    );
    assert.ok(openGame(a.db, b, a.host));
  }
});

/** Nell sells an answer for a penny, behind `check`; the rule pays 3 for failing it. */
const answer = (c: any, check?: object) => {
  const { policy: _, quest: __, ...talk } = at(c, 'dialogues', 'wat_letter');
  const { hand_over: ___, ...deliver } = talk.choices.deliver;
  c.dialogues[`${prefix}:dialogue/nell_bread`] = {
    ...talk,
    key: 'nell_bread',
    npc: ref('npc', 'nell'),
    roles: { nell: { npc: ref('npc', 'nell'), role: 'npc' } },
    choices: {
      deliver: {
        ...deliver,
        ...(check && { check }),
        lesson_payment: { amount: 1, resource: ref('resource', 'pennies'), to: 'nell' },
      },
    },
  };
  rule(
    c,
    { event: 'check_failed', check: 'press_nell_ash' },
    { op: 'resource.adjust', resource: ref('resource', 'pennies'), by: 3 },
  );
};
type Play = Parameters<typeof played>[1];
const answered: Play = (run, id, _, choice) => {
  run('nell_bread', [id('npc/nell')]);
  run('choose', [], { continuation_id: choice(), choice_id: 'deliver' });
};
test('coin a rule pays for a failed test on an answer with a price', () =>
  void played((c) => answer(c, at(c, 'dialogues', 'nell_ash').choices.press.check), answered));

test('coin a rule pays for an answer priced in another coin', () =>
  void played((c) => {
    answer(c);
    const ash = ref('resource', 'ash');
    at(c, 'resources', 'ash').start = 5;
    at(c, 'npcs', 'nell').resource_starts.ash = 0;
    const { choices } = at(c, 'dialogues', 'nell_bread');
    choices.deliver.lesson_payment.resource = ash;
    rule(
      c,
      { event: 'choice_resolved', choice: 'deliver' },
      { op: 'resource.adjust', resource: ref('resource', 'pennies'), by: 3 },
    );
  }, answered));

// Breaks: a move that does not follow on from the last holder or purse taken as the engine's own; a sale's own coin or
// ware taken as a rule's.
test('a record that does not follow on is save_corrupt', () => {
  const pays = (c: any) =>
    rule(
      c,
      { event: 'item_dropped', item: ref('item', 'bread') },
      { op: 'resource.adjust', resource: ref('resource', 'pennies'), by: 3 },
    );
  type Ops = Record<'buy' | 'drop' | 'take' | 'choose', any[]>;
  const handled: Play = (run, id) => {
    buy(run, id);
    run('drop', [id('item/bread')]);
    run('take', [id('item/bread')]);
  };
  const forged = (
    change: (ops: Ops, id: (ref: string) => string) => void,
    [world, play]: [(c: any) => void, Play] = [pays, handled],
  ) => {
    const { a, b, id } = played(world, play);
    const rows = a.db
      .getAllSync<{ command_id: string; command: string; response: string }>(
        'SELECT * FROM receipt',
      )
      .map((r) => ({
        command_id: r.command_id,
        type: JSON.parse(r.command).payload.type,
        response: JSON.parse(r.response),
      }));
    change(Object.fromEntries(rows.map((r) => [r.type, r.response.delta?.ops])) as Ops, id);
    for (const { command_id, response } of rows)
      a.db.runSync(
        'UPDATE receipt SET response=? WHERE command_id=?',
        JSON.stringify(response),
        command_id,
      );
    return () => openGame(a.db, b, a.host);
  };
  const money = (ops: any[]) => ops.filter((o) => o.op === 'resource.adjust');
  const move = (ops: any[]) => ops.find((o) => o.op === 'entity.transfer');
  assert.ok(forged(none)()); // unchanged, it opens
  const refused: Parameters<typeof forged>[0][] = [
    ({ drop }) => (money(drop)[0].from += 1), // coin from nowhere
    ({ drop }) => (money(drop)[0].to += 1), // more than the purse holds after
    ({ take }) => (move(take).source_id = move(take).destination_id), // from who never had it
    ({ buy }) => (money(buy)[0].writer_group = 1), // the price as a rule's
    ({ buy }) => buy.splice(buy.indexOf(money(buy)[1]), 1), // the shop unpaid
    ({ buy, drop, take }) => {
      move(drop).writer_group = 1; // as below, and called a rule's
      move(drop).destination_id = move(take).source_id = money(buy)[1].entity_id;
    },
    ({ buy, drop, take }) => {
      const nell = money(buy)[1].entity_id; // dropped into the shop's hands, and taken from them
      move(drop).destination_id = move(take).source_id = nell;
    },
    ({ buy }) => {
      const { to, ...paid } = money(buy)[0]; // a sale's coin beside its price, given and taken back
      buy.push({ ...paid, from: to, to: to - 1 }, { ...paid, from: to - 1, to });
    },
    ({ buy }, id) => {
      const ware = { ...move(buy), entity_id: id('item/hall_bread') }; // another ware lent and given back in a sale
      const [bess, body] = [id('npc/bess'), move(buy).destination_id];
      buy.push(
        { ...ware, source_id: bess, destination_id: body },
        { ...ware, source_id: body, destination_id: bess },
      );
    },
    ({ buy, drop }) => {
      const [paid, got] = money(buy); // the price moved on to a later rule
      for (const o of [paid, got]) buy.splice(buy.indexOf(o), 1);
      const { writer_group } = money(drop)[0];
      drop.splice(
        drop.indexOf(money(drop)[0]),
        0,
        ...[paid, got].map((o) => ({ ...o, writer_group })),
      );
    },
  ];
  for (const change of refused) assert.throws(forged(change), /save_corrupt/, String(change));
  const priced: [(c: any) => void, Play] = [(c) => answer(c), answered];
  assert.ok(forged(none, priced)());
  const as = (change: object) => (ops: Ops) =>
    money(ops.choose).forEach((o) => Object.assign(o, change));
  assert.throws(forged(as({ at: 0, writer_group: 1 }), priced), /save_corrupt/); // an answer's price as a rule's
});
