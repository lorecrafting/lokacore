// play/now.ts (docs/design/build-open-page.md#why-not) on the world scene.jsonl leaves after a step. Expected values come
// from the recording, as why.test.ts's: lantern activates at 1, is taken at 2, scene_bell_rung is 1 after 4.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  now,
  scheduledAt,
  verdict,
  whereIs,
  type DefinitionRef,
  type Policy,
  type World,
} from '../play/now.ts';
import { ROOT } from '../play/obs.ts';
import { replayRecords } from '../play/replay.ts';
import { replayEntry, start } from '../play/run.ts';
import { encode } from '../src/foundation/canonical.ts';
import { INSTALLED, loadCartridge, type Cartridge } from '../src/index.ts';
import { fragment } from './fragment.ts';
import { read } from './read.ts';

const S = 'scene_sampler@0.0.1:';
const text = encode(JSON.parse(read('protocol/fixtures/cartridge_scene_hash.json').canonical));
const hash = createHash('sha256').update(text).digest('hex');
const loaded = loadCartridge(
  new TextEncoder().encode(`{"cartridge":${text},"content_hash":"${hash}"}`),
  INSTALLED,
);
assert.ok(loaded.ok);
const path = `${ROOT}cartridges/scene_sampler/transcripts/scene.jsonl`;
const pin = JSON.parse(readFileSync(path, 'utf8').split('\n')[0]!).ids.content_hash;
const { head, entries } = replayRecords(path, pin);
/** The world after step `n`. */
const after = (n: number) => {
  const { content_hash, run_id, seed, kernel_version } = head.ids;
  const context = head.data.world_context_id;
  const r = start(
    loaded.cartridge as Cartridge,
    content_hash,
    run_id,
    context,
    seed,
    kernel_version,
  );
  for (const e of entries) if (e.data.ordinal <= n) replayEntry(r, e);
  return r.world;
};
const ref = (kind: string, key: string) =>
  ({ cartridge_id: 'scene_sampler', cartridge_version: '0.0.1', kind, key }) as DefinitionRef;
const lantern = ref('item', 'lantern');
const has = { op: 'has_item', item: lantern } as const;
const rung = (equals: unknown) =>
  ({ op: 'fact_compare', fact: ref('fact', 'scene_bell_rung'), equals }) as Policy;
const here = { op: 'target_present' } as const;

// Breaks: a leaf that does not read the target answers 'depends' too (it can be known), or one
// that does is read as a flat false, though the next command may well be admitted.
test('only the leaves admission reads at a target depend on it', () => {
  const w = after(3);
  const status = ref('status', 'burning');
  const wet = { op: 'has_tag', tag: 'wet' };
  const rows: [object, unknown][] = [
    [{ op: 'status_active', status, subject: 'target' }, 'depends'],
    [{ op: 'status_active', status, subject: 'subject' }, 'depends'],
    [{ op: 'status_active', status, subject: 'self' }, false],
    [{ ...(rung(true) as object), subject: 'target' }, 'depends'],
    [
      { op: 'fact_at_least', fact: ref('fact', 'bell_heard'), at_least: 1, subject: 'target' },
      'depends',
    ],
    [rung(true), false],
    [{ ...(rung(true) as object), subject: 'target', item: lantern }, false],
    [{ ...(rung(true) as object), subject: 'target', npc: ref('npc', 'bram') }, false],
    [{ ...wet, subject: 'target' }, 'depends'],
    [{ ...wet, subject: 'room' }, false],
    [{ ...wet, item: lantern }, false],
    [{ ...wet, barrier: ref('barrier', 'gate') }, false],
  ];
  for (const [p, answer] of rows) assert.equal(verdict(w, p as Policy), answer, JSON.stringify(p));
  const bram = w.entityIds[`${S}npc/bram`];
  assert.equal(verdict(w, here, bram), true); // step 3 is `talk`: he is here
});

// Breaks: a group settled by one line still answering depends, or one not settled answering yes or no; `not` leaving
// its line as it was, or turning depends into a no.
test('groups and not: one line settles what it can, the rest depends', () => {
  const w = after(2); // the lantern is held
  const no = { op: 'not', item: has } as const;
  const all = (...items: object[]) => verdict(w, { op: 'all', items } as Policy);
  const any = (...items: object[]) => verdict(w, { op: 'any', items } as Policy);
  assert.deepEqual([verdict(w, has), verdict(w, no)], [true, false]);
  assert.deepEqual(
    [all(has, here), all(no, here), all(has, has), all(has, no)],
    ['depends', false, true, false],
  );
  assert.deepEqual(
    [any(has, here), any(no, here), any(no, no), any(no, has)],
    [true, 'depends', false, true],
  );
  assert.equal(verdict(w, { op: 'not', item: here }), 'depends');
});

// Break: the value read before the last step, or of another thing; a quest not started given a state.
test('what is so now is the world as it stands', () => {
  const quest = { op: 'quest_state', quest: ref('quest', 'lantern'), state: 'active' } as Policy;
  assert.deepEqual(
    [now(after(0), quest), now(after(1), quest), now(after(4), quest)],
    [undefined, 'active', 'resolved'],
  );
  assert.deepEqual([now(after(3), rung(1)), now(after(4), rung(1))], [0, 1]);
  assert.equal(now(after(2), has), undefined);
  assert.equal(now(after(3), { ...(rung(1) as object), subject: 'target' } as Policy), undefined);
});

// Break: an item taken still said to be in its room, or a thing the world never made said to be somewhere.
test('where a thing is: in its room, with whoever holds it, or nowhere', () => {
  const at = (n: number, r = `${S}item/lantern`) => whereIs(after(n), r);
  const room = loaded.ok && (loaded.cartridge as any).items[`${S}item/lantern`].location.room.key;
  assert.deepEqual(at(0), { room: `${S}room/${room}` });
  assert.deepEqual(at(2), { held: 'player' });
  assert.equal(at(0, `${S}item/none`), 'none');
  // Break: someone who has died said to be in their room
  const { genesis, prefix } = fragment('protocol/fixtures/toolbox_showcase_hash.json');
  const w = genesis();
  const boar = `${prefix}:npc/boar`;
  const hp = Object.entries(w.state.resources ?? {}).find(([k]) => k.includes(w.entityIds[boar]!));
  assert.ok(hp && whereIs(w, boar) !== 'dead');
  const resources = { ...w.state.resources, [hp[0]]: { ...hp[1], value: 0 } };
  assert.equal(whereIs({ ...w, state: { ...w.state, resources } }, boar), 'dead');
});

// Breaks: an hour given that did not send them there: the next one, one of a day whose room they are not in, or none of
// yesterday's before the first; an hour's cases left out, its own room alone counted.
test('the hour that put a person where they are is the last one that names their room', () => {
  const { genesis, ref: r, prefix } = fragment('protocol/fixtures/toolbox_showcase_hash.json');
  const w = genesis();
  const warden = `${prefix}:npc/warden`;
  const [gate, green] = [r('room', 'warden_gate'), r('room', 'village_green')];
  const clock = (hour: number) => ({ ...w.state, clock: (24 + hour) * 3600 });
  const with_ = (npc: object, hour: number) =>
    ({
      ...w,
      state: clock(hour),
      cartridge: {
        ...w.cartridge,
        npcs: { ...w.cartridge.npcs, [warden]: { ...w.cartridge.npcs![warden]!, ...npc } },
      },
    }) as unknown as World;
  const day = { daily_schedule: { 9: gate, 14: green }, schedule_cases: {} };
  assert.equal(scheduledAt(with_(day, 10), warden), 9);
  assert.equal(scheduledAt(with_(day, 9), warden), 9, 'from the hour itself on');
  assert.equal(scheduledAt(with_(day, 15), warden), undefined, 'he never went');
  assert.equal(scheduledAt(with_(day, 3), warden), undefined, "yesterday's last");
  const cases = { ...day, schedule_cases: { 14: [{ when: {}, room: gate }] } };
  assert.equal(scheduledAt(with_(cases, 3), warden), 14);
  assert.equal(scheduledAt(with_({ daily_schedule: undefined }, 10), warden), undefined);
});
