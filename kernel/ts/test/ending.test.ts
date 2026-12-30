// loka-325f8 on the compiled ending sampler: the player's own act ends the story, its last scene is still
// read, and then the kernel takes nothing more (docs/system/mechanics.md, The story's end).
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { told, say } from '../play/say.ts';
import { gameView, INSTALLED, loadCartridge, newWorld, stepDev, type World } from '../src/index.ts';
import { value } from '../src/mechanics/fact.ts';
import { endedRef } from '../src/mechanics/ending.ts';
import type { Cartridge } from '../src/runtime/decision.ts';
import type { DefinitionRef } from '../src/contracts.gen.ts';
import { cmd, commands, ctx } from './harness.ts';

const cwd = fileURLToPath(new URL('../../../', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'loka-ending-'));
let bytes: Buffer;
try {
  const file = join(scratch, 'artifact.json');
  execFileSync('mix', ['loka.compile', 'cartridges/ending_sampler', file, '--allow-placeholders'], {
    cwd,
    stdio: 'pipe',
  });
  bytes = readFileSync(file);
} finally {
  rmSync(scratch, { recursive: true });
}
const { play, send, elapsed, mint } = commands('eeeeeeee-3258-4333-8444');
const code = (r: { decision: any }) => r.decision.error?.code ?? r.decision.kind;

// Breaks: the end bars its own last scene, so its on_end never lands; or a stale button, a command
// sent past the view or an hour of the clock still changes a story that ended.
test('the last scene is read to its end, and then nothing more is taken', () => {
  const loaded = loadCartridge(bytes, INSTALLED);
  assert.ok(loaded.ok, JSON.stringify(loaded));
  let w = newWorld(
    loaded.cartridge as Cartridge,
    ctx('7e1f0c2a-5d3b-4c8e-9a6f-000000000325'),
    [1, 2, 3, 4],
  );
  const onward = (x: World) => {
    const { scene, index: line } = gameView(x).scene!;
    return { type: 'continue', scene, line };
  };
  w = play(w, { type: 'perform', action: 'close_ledger' });
  w = play(w, onward(w));
  w = play(w, onward(w));
  assert.equal(gameView(w).scene, undefined);
  const ref = (key: string) => ({ ...endedRef(w), key }) as DefinitionRef;
  assert.deepEqual(
    ['shut', 'story_point_book_closed'].map((k) => value(w, w.character, ref(k))),
    [true, 'closed'],
  );
  for (const act of [
    { type: 'move', direction: 'north' },
    { type: 'perform', action: 'close_ledger' },
  ])
    assert.equal(code(send(w, act)), 'invalid_state', act.type);
  const go = {
    type: 'dev_go_to_room',
    actor_id: w.character,
    room: { ...endedRef(w), kind: 'room', key: 'lane' },
  };
  const dev = cmd({
    id: mint('eeeeeeee-3258-4333-8444'),
    world_context_id: w.context,
    payload: go,
  });
  assert.equal(code(stepDev(w, dev, 1)), 'invalid_state');
  assert.throws(() => elapsed(w, w.state.clock + 60), /invalid_state/);
});

// Breaks: a rule that cannot end the story is refused in words Build's picker does not have, so its search finds none.
test('the refusal names the moments that can end a story as the picker does', () => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-ending-'));
  try {
    cpSync(join(cwd, 'cartridges/ending_sampler'), dir, { recursive: true });
    const rule = { on: { event: 'clock_hour' }, steps: [{ op: 'end_story' }] };
    writeFileSync(join(dir, 'reactions/ledger_closed.json'), JSON.stringify(rule));
    const sent = ['loka.compile', dir, join(dir, 'out.json'), '--allow-placeholders'];
    const { stdout, stderr } = spawnSync('mix', sent, { cwd, encoding: 'utf8' });
    for (const event of ['action_completed', 'check_passed', 'check_failed', 'choice_resolved']) {
      const picked = told(say({ event }, () => undefined));
      assert.ok((stdout + stderr).includes(`"${picked}"`), `${picked}\n${stdout}${stderr}`);
    }
  } finally {
    rmSync(dir, { recursive: true });
  }
});
