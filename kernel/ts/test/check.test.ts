// `bin/loka check` (docs/system/cartridge.md#author-preview): real compile, real replay, literal
// report. mise is stubbed as CI has none (as author.test.ts); mix comes from PATH.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import {
  chmodSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { frozenClock, replay, type Step } from '../../../mobile/app/author/place.ts';
import { sqliteHost } from '../../../mobile/authority/local-story/__tests__/elapsed-host.test.ts';
import { openGame } from '../../../mobile/authority/local-story/session.ts';
import type { GameView, Intent } from '../../../mobile/packages/game-view/session.ts';
import { ROOT } from '../play/obs.ts';

const tmp = mkdtempSync(join(tmpdir(), 'loka-check-test-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
const bin = join(tmp, 'bin');
mkdirSync(bin);
writeFileSync(join(bin, 'mise'), '#!/bin/sh\nshift 2\nexec "$@"\n');
chmodSync(join(bin, 'mise'), 0o755);

/** A copy of the sampler to edit. */
function sampler(name: string, from = 'rooms_sampler') {
  const dir = join(tmp, name);
  cpSync(join(ROOT, 'cartridges', from), dir, { recursive: true });
  return dir;
}
const write = (dir: string, file: string, content: string) =>
  writeFileSync(join(dir, 'checkpoints', file), content);
const NORTH = { intent: { action_key: 'move', target_ids: [], input: { direction: 'north' } } };

/** Runs the command with stdin left open, so a prompt would hang until the timeout kills it. */
function run(...args: string[]) {
  return new Promise<{ code: number | null; out: string }>((done) => {
    const child = spawn(join(ROOT, 'bin/loka'), ['check', ...args], {
      cwd: ROOT,
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
      stdio: ['pipe', 'pipe', 'ignore'],
      timeout: 90_000,
    });
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.on('close', (code) => done({ code, out }));
  });
}

// Break: the gate stops replaying through the preview's path, or fails a good checkpoint.
test('a checkpoint the cartridge accepts prints ok and exits 0', async () => {
  assert.deepEqual(await run(join(ROOT, 'cartridges/rooms_sampler')), {
    code: 0,
    out: 'to_the_well: ok\n',
  });
});

// Break: a refusal exits 0, is not named, or a bad checkpoint ends the run before the others report.
test('an edit that refuses a step names it and exits 1; each checkpoint still reports', async () => {
  const dir = sampler('refused');
  const room = join(dir, 'rooms/ferry_landing.json');
  const data = JSON.parse(readFileSync(room, 'utf8')) as { exits: Record<string, unknown> };
  delete data.exits['north'];
  writeFileSync(room, JSON.stringify(data));
  write(dir, 'a_no_steps.json', '{}');
  write(dir, 'a_empty.json', '{"steps":[]}');
  write(dir, 'a_odd_step.json', '{"steps":[{"go":1}]}');
  write(dir, 'b_back_clock.json', '{"steps":[{"advance":-1}]}');
  write(
    dir,
    'to_the_boathouse.json',
    JSON.stringify({ steps: [{ intent: { ...NORTH.intent, input: { direction: 'west' } } }] }),
  );
  assert.deepEqual(await run(dir), {
    code: 1,
    out:
      'a_empty: not replayed (a checkpoint is {"steps": [...]} with at least one step)\n' +
      'a_no_steps: not replayed (a checkpoint is {"steps": [...]} with at least one step)\n' +
      'a_odd_step: step 1: not a step (needs advance or intent, not both)\n' +
      'b_back_clock: step 1 (advance -1): not whole milliseconds\n' +
      'to_the_boathouse: ok\n' +
      'to_the_well: step 1 (move north): rejected not_found\n',
  });
});

// Break: a reworded scene choice reads `rejected invalid_state`, naming neither the recorded choice,
// its dialogue nor what the dialogue offers now (the session's choices tool, through the real compile).
test('a reworded scene choice is named with its dialogue and the choices it offers now', async () => {
  const dir = sampler('reworded', 'cellar_sampler');
  const { version } = JSON.parse(readFileSync(join(dir, 'cartridge.json'), 'utf8')) as {
    version: string;
  };
  const ref = (kind: string, key: string) => ({
    cartridge_id: 'cellar_sampler',
    cartridge_version: version,
    kind,
    key,
  });
  const maud = `cellar_sampler@${version}:npc/maud`;
  mkdirSync(join(dir, 'checkpoints'));
  const scene = (choice: string) =>
    writeFileSync(
      join(dir, 'scenes/maud_hello.scene'),
      `npc: maud\nmaud: Well?\n- ${choice}\nmaud: Hello.\n- leave\nmaud: Bye.\n`,
    );
  scene('say hello');
  const steps = [
    {
      action_key: 'dev_go_to_room',
      target_ids: [],
      input: { room: ref('room', 'drowned_lantern') },
    },
    { action_key: 'maud_hello', target_ids: [maud], input: {} },
    {
      action_key: 'choose',
      target_ids: [],
      input: { choice_id: 'say_hello', continuation_id: 'x' },
    },
  ];
  write(dir, 'met_maud.json', JSON.stringify({ steps: steps.map((intent) => ({ intent })) }));
  assert.deepEqual(await run(dir), { code: 0, out: 'met_maud: ok\n' });
  scene('say hi');
  const { code, out } = await run(dir);
  assert.equal(code, 1);
  for (const named of ['step 3', 'say_hello', 'maud_hello', 'say hi', 'leave'])
    assert.ok(out.includes(named), out);
});

// Break: check's host lacks `dev`, so a checkpoint the preview recorded with a cheat fails here; or a
// cheat that does nothing still passes (from the well, south is the landing; from the landing, none).
test('a recorded cheat replays', async () => {
  const dir = sampler('cheat');
  const room = {
    cartridge_id: 'rooms_sampler',
    cartridge_version: '0.0.1',
    kind: 'room',
    key: 'well_lane',
  };
  const there = { intent: { action_key: 'dev_go_to_room', target_ids: [], input: { room } } };
  const south = { intent: { ...NORTH.intent, input: { direction: 'south' } } };
  write(dir, 'to_the_well.json', JSON.stringify({ steps: [there, south] }));
  write(dir, 'without.json', JSON.stringify({ steps: [south] }));
  assert.deepEqual(await run(dir), {
    code: 1,
    out: 'to_the_well: ok\nwithout: step 1 (move south): rejected not_found\n',
  });
});

// Break: a session carries over between checkpoints instead of the start over the preview's jump
// does, or a jump's path reaches a prompt: the run would hang on the open stdin.
test('each checkpoint starts over without a prompt', async () => {
  const dir = sampler('twice');
  write(dir, 'again.json', JSON.stringify({ steps: [NORTH] }));
  assert.deepEqual(await run(dir), {
    code: 0,
    out: 'again: ok\nto_the_well: ok\n',
  });
});

// Break: an advance step does not reach the game: the clock stays put, or the time is not delivered
// and the next step is refused catching up. Ten real days and 6 s land in hour 3 of a 1000-unit day at
// rate 50, the one window the door opens in; one pulse delivers only part of that.
test('an advance moves the world for the next step', async () => {
  const dir = sampler('later', 'time_sampler');
  mkdirSync(join(dir, 'checkpoints'));
  const manifest = join(dir, 'cartridge.json');
  const data = JSON.parse(readFileSync(manifest, 'utf8')) as object;
  writeFileSync(
    manifest,
    JSON.stringify({
      ...data,
      time_policy: { profile: 'real_elapsed', rate: 50, recap_after_minutes: 30 },
    }),
  );
  const open = { intent: { action_key: 'open', target_ids: [], input: { direction: 'east' } } };
  write(dir, 'at_once.json', JSON.stringify({ steps: [open] }));
  write(dir, 'later.json', JSON.stringify({ steps: [{ advance: 864_006_000 }, open] }));
  assert.deepEqual(await run(dir), {
    code: 1,
    out: 'at_once: step 1 (open east): rejected invalid_state\nlater: ok\n',
  });
});

/** A fresh game on the author preview's host (App.tsx): no random, the frozen clock, its own ids. */
function preview(dir: string) {
  const artifact = join(tmp, 'preview.json');
  const made = spawnSync('mix', ['loka.compile', dir, artifact, '--allow-placeholders'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.equal(made.status, 0, made.stderr);
  const parts = /^\{"cartridge":(.*),"content_hash":"([0-9a-f]{64})"\}$/s.exec(
    readFileSync(artifact, 'utf8'),
  )!;
  const { db, host } = sqliteHost();
  let moved = 0;
  const game = openGame(
    db,
    { canonical: parts[1]!, sha256: parts[2]! },
    { ...host, newId: () => randomUUID(), time: frozenClock(() => moved) },
  );
  return {
    game,
    replayed: (steps: Step[]) => replay(steps, game, (ms) => (moved += ms), undefined).failed,
  };
}
/** The recorded input for the action a room detail offers: its id comes from the world's context. */
function onDetail(view: Pick<GameView, 'notices'>, action_key: string) {
  const detail = view.notices!.find((n) => n.actions?.some((a) => a.action_key === action_key))!;
  return { intent: { action_key, target_ids: [detail.id], input: {} } as unknown as Intent };
}

// Break: the check and the preview draw different seeds (either passing `random`), so a chance roll
// splits them. The roll comes out one way at 50% and the other at 20%, so neither answer is vacuous;
// picking twice is refused only after the first pick opened the gate.
test('a luck check gives the same result in the check and in the preview, both ways', async () => {
  const results = [];
  for (const chance of [50, 20]) {
    const dir = sampler(`luck${chance}`, 'check_sampler');
    mkdirSync(join(dir, 'checkpoints'));
    const file = join(dir, 'actions/pick_lock.json');
    const action = JSON.parse(readFileSync(file, 'utf8')) as { check: { chance: number } };
    action.check.chance = chance;
    writeFileSync(file, JSON.stringify(action));
    const { game, replayed } = preview(dir);
    const pick = onDetail(game.view().view, 'pick_lock');
    write(dir, 'twice.json', JSON.stringify({ steps: [pick, pick] }));
    const failed = replayed([pick, pick]);
    assert.deepEqual(await run(dir), {
      code: failed ? 1 : 0,
      out: `twice: ${failed ?? 'ok'}\n`,
    });
    results.push(failed && failed.replace(/\(.*\)/, ''));
  }
  assert.deepEqual(results, ['step 2 : rejected invalid_state', undefined]);
});

// Break: a Read's target, not a ref, stops matching in the next run: the review's invalid_target.
test('a recorded Read replays in the check and in another preview session', async () => {
  const dir = sampler('reads', 'voices_sampler');
  mkdirSync(join(dir, 'checkpoints'));
  const { actions } = preview(dir).game.view().view;
  const { target_ids } = actions.find((a) => a.action_key === 'read')!;
  assert.equal(target_ids?.length, 1);
  const read = { intent: { action_key: 'read', target_ids, input: {} } as unknown as Intent };
  write(dir, 'read.json', JSON.stringify({ steps: [read] }));
  assert.equal(preview(dir).replayed([read]), undefined);
  assert.deepEqual(await run(dir), { code: 0, out: 'read: ok\n' });
});

const lay = (dir: string, files: Record<string, string>) => {
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(join(dir, file, '..'), { recursive: true });
    writeFileSync(join(dir, file), content);
  }
};

// Break: a path reads the words, so writing a line breaks it; a refusal on the way fails it; or a choice no path takes
// goes unnamed.
test('a path file passes on keys whatever the words, and what no path takes is listed', async () => {
  const dir = sampler('walked', 'errand_sampler');
  lay(dir, {
    'paths/found.txt':
      '# the lantern before the job\nexpect room.ferry_landing.title\neast\nnorth\ntake lantern\nsouth\naccept\n' +
      'journal\nexpect quest.lantern.title\nexpect (active)\n',
    'paths/idle.txt': 'look\n',
  });
  const text = JSON.parse(readFileSync(join(dir, 'text.json'), 'utf8')) as Record<string, string>;
  text['quest.lantern.title'] = 'Another name';
  writeFileSync(join(dir, 'text.json'), JSON.stringify(text));
  assert.deepEqual(await run(dir), {
    code: 0,
    out:
      'paths/found.txt: ok\npaths/idle.txt: ok, but it expects nothing\n' +
      'no path takes quest/lantern\n',
  });
});

// Break: a line that never came, a mistyped command or a fault passes. The fault is a real one: the hand-over takes what
// the quest's objective still looks for (docs/guides/dialogue-cookbook.md, turn-in).
test('a path file fails at the line that was not printed, not understood or faulted', async () => {
  const dir = sampler('strayed', 'errand_sampler');
  const manifest = JSON.parse(readFileSync(join(dir, 'cartridge.json'), 'utf8'));
  Object.assign(manifest.requires.capabilities, { dialogue: 1, reaction: 1 });
  const line = { prose: 'Words.' };
  lay(dir, {
    'cartridge.json': JSON.stringify(manifest),
    'dialogues/bram_takes.json': JSON.stringify({
      npc: 'bram',
      name: line,
      prompt: line,
      roles: { bram: { role: 'npc', npc: 'bram' }, lantern: { role: 'item', item: 'lantern' } },
      choices: {
        hand_in: { label: line, narration: line, hand_over: { item: 'lantern', to: 'bram' } },
      },
    }),
    'reactions/handed_in.json': JSON.stringify({
      on: { event: 'choice_resolved', choice: 'hand_in' },
      steps: [{ op: 'quest.resolve', quest: 'lantern', outcome: 'handed_in' }],
    }),
    'paths/a_not_printed.txt': 'accept\njournal\nexpect (resolved)\n',
    'paths/b_mistyped.txt': 'look\ntke lantern\n',
    'paths/c_fault.txt': 'accept\nnorth\ntake lantern\nsouth\ntalk bram\nchoose hand_in\n',
  });
  assert.deepEqual(await run(dir), {
    code: 1,
    out:
      'paths/a_not_printed.txt: line 3: not printed: (resolved)\n' +
      "paths/b_mistyped.txt: line 2: I don't understand that.\n" +
      'paths/c_fault.txt: line 6: fault: precondition_failed\n',
  });
});

// Break: a gate with nothing to replay passes, or a broken cartridge replays anyway.
test('no checkpoints and a failed compile each exit 1', async () => {
  const none = sampler('none');
  rmSync(join(none, 'checkpoints'), { recursive: true });
  assert.deepEqual(await run(none), {
    code: 1,
    out: `no checkpoints/*.json or paths/*.txt in ${none}\n`,
  });
  const broken = sampler('broken');
  writeFileSync(join(broken, 'cartridge.json'), '{');
  const { code, out } = await run(broken);
  assert.equal(code, 1);
  assert.match(out, /^not compiled: (?!compile failed)/); // the compiler's own words
});

// Break: a machine without mise reads as a bare "compile failed", with no cause.
test('a compiler that cannot start says why', () => {
  const r = spawnSync(
    process.execPath,
    [join(ROOT, 'kernel/ts/play/check.ts'), sampler('nomise')],
    {
      env: { PATH: '' },
      encoding: 'utf8',
    },
  );
  assert.equal(r.status, 1);
  assert.equal(r.stdout, 'not compiled: spawnSync mise ENOENT\n');
});

// Break: a mistyped command replays the wrong thing or reads as a gate failure (exit 1).
test('a command without exactly one cartridge is a usage error', async () => {
  assert.deepEqual(await run(), { code: 2, out: '' });
  assert.deepEqual(await run('a', 'b'), { code: 2, out: '' });
});
