// A release refuses the cheats; a dev host's are receipts a reopen re-decides (cartridge.md#author-preview).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { read } from '../../../../kernel/ts/test/read.ts';
import { openGame } from '../session.ts';
import type { Intent, Reply } from '../../../packages/game-view/session.ts';
import { sqliteHost } from './elapsed-host.test.ts';

const { canonical, sha256 } = read('protocol/fixtures/toolbox_showcase_hash.json');
const bundle = { canonical, sha256 };
const ref = (kind: string, key: string) => ({
  cartridge_id: 'toolbox_showcase',
  cartridge_version: '0.0.1',
  kind,
  key,
});
const cheat = (action_key: string, input: object, token: string) =>
  ({ action_key, target_ids: [], input, view_freshness_token: token }) as unknown as Intent;
// A fact row's key is its canonical target JSON; the instance scope carries a per-game context id.
const disarmed = (facts: Record<string, unknown>) =>
  Object.keys(facts)
    .filter((k) => k.includes('"key":"cellar_disarmed"'))
    .map((k) => facts[k]);
const answer = (r: Reply) =>
  r.kind === 'saved' && r.decision.kind === 'rejected'
    ? r.decision.error.code
    : r.kind === 'saved'
      ? r.decision.kind
      : r.kind;

// Break: the host gate is dropped, so a release decides a cheat; this is the release's refusal.
test('a host without dev refuses both cheats and the world stays', () => {
  const a = sqliteHost();
  const game = openGame(a.db, bundle, a.host);
  const { token, view } = game.view();
  const room = view.place.id;
  assert.equal(
    answer(game.invoke(cheat('dev_go_to_room', { room: ref('room', 'boar_run') }, token))),
    'unsupported_capability',
  );
  assert.equal(
    answer(
      game.invoke(
        cheat(
          'dev_set_fact',
          { fact: ref('fact', 'cellar_disarmed'), value: true },
          game.view().token,
        ),
      ),
    ),
    'unsupported_capability',
  );
  assert.equal(game.view().view.place.id, room);
  assert.deepEqual(disarmed(game.facts()), []);
});

// Break: reopen re-decides a dev receipt through `step`, which refuses it: the save would not open.
test('a dev host decides both cheats and a reopen holds them', () => {
  const a = sqliteHost();
  const game = openGame(a.db, bundle, { ...a.host, dev: true });
  const before = game.view().view.place.title.key;
  assert.equal(before, 'room.crossroads_inn.title');
  assert.equal(
    answer(
      game.invoke(cheat('dev_go_to_room', { room: ref('room', 'boar_run') }, game.view().token)),
    ),
    'accepted',
  );
  assert.equal(
    answer(
      game.invoke(
        cheat(
          'dev_set_fact',
          { fact: ref('fact', 'cellar_disarmed'), value: true },
          game.view().token,
        ),
      ),
    ),
    'accepted',
  );
  const again = openGame(a.db, bundle, { ...a.host, dev: true });
  assert.equal(again.view().view.place.title.key, 'room.boar_run.title');
  assert.deepEqual(disarmed(again.facts()), [true]);
});

// Break: dev_set_level is missing from the host gate (refused on dev) or the gate is dropped (decided on a release).
test('set level is refused without dev and holds across a dev reopen', () => {
  const level = { level: 2, allocated: [{ attribute: ref('attribute', 'cha'), points: 1 }] };
  const a = sqliteHost();
  const release = openGame(a.db, bundle, a.host);
  const refused = release.invoke(cheat('dev_set_level', level, release.view().token));
  assert.equal(answer(refused), 'unsupported_capability');
  assert.equal(release.view().view.levelling?.level, 1);
  const b = sqliteHost();
  const game = openGame(b.db, bundle, { ...b.host, dev: true });
  assert.equal(answer(game.invoke(cheat('dev_set_level', level, game.view().token))), 'accepted');
  const again = openGame(b.db, bundle, { ...b.host, dev: true }).view().view;
  assert.equal(again.levelling?.level, 2);
  assert.equal(again.attributes?.find((x) => x.attribute.key === 'cha')?.value, 7);
});

// Break: an item held or a status applied is refused on dev, decided on a release, or lost on a reopen.
test('hold item and apply status are refused without dev and hold across a dev reopen', () => {
  const cheats = [
    ['dev_hold_item', { item: ref('item', 'oilskin') }],
    ['dev_apply_status', { status: ref('status', 'poisoned') }],
  ] as const;
  const a = sqliteHost();
  const release = openGame(a.db, bundle, a.host);
  const b = sqliteHost();
  const game = openGame(b.db, bundle, { ...b.host, dev: true });
  for (const [key, input] of cheats) {
    const refused = release.invoke(cheat(key, input, release.view().token));
    assert.equal(answer(refused), 'unsupported_capability', key);
    assert.equal(answer(game.invoke(cheat(key, input, game.view().token))), 'accepted', key);
  }
  const again = openGame(b.db, bundle, { ...b.host, dev: true }).view().view;
  assert.ok(again.inventory.some((i) => i.name === 'item.oilskin.short'));
  assert.ok(again.conditions?.some((s) => s.label === 'condition.poisoned'));
});

const another = (t: { type: string; default: unknown; values?: unknown[] }) =>
  t.type === 'bool'
    ? !t.default
    : t.type === 'enum'
      ? t.values!.find((v) => v !== t.default)
      : t.default === 0
        ? 1
        : 0;

// Break: a cheat writes a fact a load proof demands a mechanic receipt for: the save never reopens.
for (const [name, refused] of [
  ['toolbox_showcase', []],
  ['codex_sampler', []],
  ['expedition_sampler', ['night_survived']],
] as const)
  test(`any fact a cheat sets on ${name} reopens; the proven ones are refused`, () => {
    const sampler = read(`protocol/fixtures/${name}_hash.json`);
    const facts: Record<string, any> = JSON.parse(sampler.canonical).facts;
    const answers = Object.values(facts).map((f) => {
      const a = sqliteHost();
      const game = openGame(a.db, sampler, { ...a.host, dev: true });
      const answered = answer(
        game.invoke(
          cheat(
            'dev_set_fact',
            {
              fact: { cartridge_id: name, cartridge_version: '0.0.1', kind: 'fact', key: f.key },
              value: another(f.value_type),
            },
            game.view().token,
          ),
        ),
      );
      if (answered === 'accepted') openGame(a.db, sampler, { ...a.host, dev: true });
      return [f.key, answered] as const;
    });
    for (const key of refused)
      assert.deepEqual(
        answers.find(([k]) => k === key),
        [key, 'invalid_state'],
      );
  });

// Break: a load proof that follows an item (a shop's wares, commerce-save.ts) meets a move of it that no receipt it
// knows made: the save never reopens.
test('any ware of a shop a cheat hands over reopens', () => {
  const npcs: Record<string, any> = JSON.parse(canonical).npcs;
  const offers = Object.values(npcs).flatMap((n) => n.shop?.offers ?? []);
  const wares = offers.filter((o) => !o.stock);
  const answers = wares.map(({ item }) => {
    const a = sqliteHost();
    const game = openGame(a.db, bundle, { ...a.host, dev: true });
    const answered = answer(game.invoke(cheat('dev_hold_item', { item }, game.view().token)));
    if (answered === 'accepted') openGame(a.db, bundle, { ...a.host, dev: true });
    return answered;
  });
  assert.ok(answers.filter((a) => a === 'accepted').length > 2, answers.join());
});

// Break: any item, or any place it went, taken as the cheat's own (review of #933): a damaged save opens unnoticed.
test('a hold that is not of its own item, or not into hand, does not reopen', () => {
  const held = () => {
    const a = sqliteHost();
    const game = openGame(a.db, bundle, { ...a.host, dev: true });
    const item = ref('item', 'bread');
    assert.equal(
      answer(game.invoke(cheat('dev_hold_item', { item }, game.view().token))),
      'accepted',
    );
    const bread = game.entityIds()['toolbox_showcase@0.0.1:item/bread'];
    const at = (column: string) =>
      a.db.getFirstSync<{ v: string }>(
        `SELECT ${column} v FROM receipt WHERE command LIKE '%dev_hold_item%'`,
      )!.v;
    return { a, bread, room: game.view().view.place.id, at };
  };
  const refused = (a: ReturnType<typeof sqliteHost>) =>
    assert.throws(
      () => openGame(a.db, bundle, { ...a.host, dev: true }),
      (e: any) => /inconsistent shop payment/.test(JSON.stringify(e.cause) + e.message),
    );
  const other = held();
  const command = other.at('command');
  other.a.db.runSync(
    'UPDATE receipt SET command=? WHERE command=?',
    command.replace('"key":"bread"', '"key":"beeswax_candle"'),
    command,
  );
  refused(other.a);
  const away = held();
  const response = away.at('response');
  const move = JSON.parse(response).delta.ops.find((o: any) => o.op === 'entity.transfer');
  const swap = (s: string) => s.replaceAll(move.destination_id, away.room);
  away.a.db.runSync('UPDATE receipt SET response=? WHERE response=?', swap(response), response);
  away.a.db.runSync(
    "UPDATE state_row SET value=? WHERE section='containers' AND key=?", // where it lies agrees
    JSON.stringify(away.room),
    away.bread,
  );
  refused(away.a);
});

// Break: a release replays a dev save instead of refusing it (a copied preview file). Both samplers:
// a cheat on one history-checked cartridge, and on one whose reopen skips the history replay.
for (const [name, room] of [
  ['toolbox_showcase', 'boar_run'],
  ['codex_sampler', ''],
] as const)
  test(`a release does not open a save holding a cheat (${name})`, () => {
    const sampler = read(`protocol/fixtures/${name}_hash.json`);
    const rooms = Object.values(JSON.parse(sampler.canonical).rooms as Record<string, any>);
    const a = sqliteHost();
    const game = openGame(a.db, sampler, { ...a.host, dev: true });
    const here = game.view().view.place.title.key;
    const key = room || rooms.find((r) => `room.${r.key}.title` !== here).key;
    const to = { cartridge_id: name, cartridge_version: '0.0.1', kind: 'room', key };
    assert.equal(
      answer(game.invoke(cheat('dev_go_to_room', { room: to }, game.view().token))),
      'accepted',
    );
    assert.throws(
      () => openGame(a.db, sampler, a.host),
      (e: any) => e.cause.kind === 'save_corrupt',
    );
    openGame(a.db, sampler, { ...a.host, dev: true }); // the refusal is the host's, not the save's
  });

// Break: the refusal reads the command another way than replay, so an edited save still opens.
for (const [form, edit] of [
  [
    'a duplicate type',
    (c: string) => c.replace('"type":"dev_go_to_room"', '"type":"look","type":"dev_go_to_room"'),
  ],
  [
    'a duplicate payload',
    (c: string) => c.replace('"payload":', '"payload":{"type":"look"},"payload":'),
  ],
  ['an escaped type', (c: string) => c.replace('"type":"dev_', '"type":"\\u0064ev_')],
] as const)
  test(`a release does not open a cheat hidden by ${form}`, () => {
    const a = sqliteHost();
    const game = openGame(a.db, bundle, { ...a.host, dev: true });
    const to = { room: ref('room', 'boar_run') };
    assert.equal(answer(game.invoke(cheat('dev_go_to_room', to, game.view().token))), 'accepted');
    const { command } = a.db.getFirstSync<{ command: string }>(
      `SELECT command FROM receipt WHERE command LIKE '%dev_go_to_room%'`,
    )!;
    const forged = edit(command);
    assert.notEqual(forged, command);
    a.db.runSync('UPDATE receipt SET command=? WHERE command=?', forged, command);
    assert.throws(
      () => openGame(a.db, bundle, a.host),
      (e: any) => e.cause.kind === 'save_corrupt',
    );
  });

// Break: `adopt` loads without the host's dev flag, so the settled cheat reads as a corrupt save.
test('a dev cheat retried after a lost COMMIT acknowledgement replays', () => {
  const a = sqliteHost();
  const game = openGame(a.db, bundle, { ...a.host, dev: true });
  const intent = cheat('dev_go_to_room', { room: ref('room', 'boar_run') }, game.view().token);
  Object.assign(a.fault, { kind: 'lost', armed: true });
  assert.equal(game.invoke(intent).kind, 'pending');
  a.fault.reads = false;
  assert.equal(answer(game.invoke(intent)), 'accepted');
  assert.equal(game.view().view.place.title.key, 'room.boar_run.title');
});

// Break: every receive target is refused again, though no reopen proves one by state.
test('a receive target is set and reopens', () => {
  const lantern = read('protocol/fixtures/cartridge_lantern_hash.json');
  const b = { canonical: lantern.canonical, sha256: lantern.sha256 };
  const a = sqliteHost();
  const game = openGame(a.db, b, { ...a.host, dev: true });
  const fact = { ...ref('fact', 'search_plan'), cartridge_id: 'lantern_proof' };
  const set = cheat('dev_set_fact', { fact, value: 'party_led' }, game.view().token);
  assert.equal(answer(game.invoke(set)), 'accepted');
  const again = openGame(a.db, b, { ...a.host, dev: true });
  assert.match(JSON.stringify(again.facts()), /party_led/);
});

// Break: the accepted filter goes, and a cheat that changed nothing shuts a release out.
test('a save holding only a refused cheat opens on a release', () => {
  const a = sqliteHost();
  const game = openGame(a.db, bundle, { ...a.host, dev: true });
  const missing = cheat('dev_go_to_room', { room: ref('room', 'nowhere') }, game.view().token);
  assert.equal(answer(game.invoke(missing)), 'not_found');
  assert.ok(openGame(a.db, bundle, a.host).view().token);
});
