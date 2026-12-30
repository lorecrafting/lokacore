// `bin/loka check <cartridge dir>` (docs/guides/writing-the-game.md#test-your-checkpoints): compiles
// the cartridge as the author preview does, then replays each `checkpoints/*.json` on a fresh
// session through the preview's own replay(), with no Book and so no prompt. Prints one line per
// checkpoint, `ok` or the first refused step, and exits 1 if any failed. No `random` in the host
// and the frozen clock: the same seed and time as the preview, so a run repeats there.
// Then plays each `paths/*.txt` (`bin/loka play --path`), and lists what no path takes: a report, never a failure.
//
// The replay itself is `checkpoints.ts`, which the watcher runs after each compile (R1,
// docs/design/story-tooling.md §2); one function, so the editor and this command cannot disagree.
import { spawnSync } from 'node:child_process';
import { globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { INSTALLED, loadCartridge } from '../src/index.ts';
import { names, replayed1 } from './checkpoints.ts';
import { artifactBytes, compiled } from './compiled.ts';
import { coverage } from './coverage.ts';
import { ROOT } from './obs.ts';
import { replayRecords } from './replay.ts';

/** Each path file played on `artifact`, then the choices, actions, quests and reactions none of them took. */
function played(files: string[], artifact: string, sha256: string) {
  const main = join(import.meta.dirname, 'main.ts');
  const traces: ReturnType<typeof replayRecords>[] = [];
  let ok = true;
  const lines = files.map((file) => {
    const run = spawnSync(process.execPath, [main, artifact, '--path', file], { encoding: 'utf8' });
    const trace = /^transcript: (.+)$/m.exec(run.stdout)?.[1];
    if (run.status === 0 && trace) traces.push(replayRecords(ROOT + trace, sha256));
    else ok = false;
    const why = run.stderr.trim().replace(`${file}:`, 'line ') || 'it did not end';
    const proves = /^\s*expect\s/m.test(readFileSync(file, 'utf8'))
      ? 'ok'
      : 'ok, but it expects nothing';
    return `paths/${basename(file)}: ${run.status === 0 && trace ? proves : why}`;
  });
  const loaded = loadCartridge(readFileSync(artifact), INSTALLED);
  if (ok && loaded.ok) {
    const { choices, ...never } = coverage(loaded.cartridge, traces).never;
    const refs = [
      ...Object.values(never).flat(),
      ...choices.map((c) => `${c.dialogue}#${c.choice}`),
    ];
    lines.push(...refs.map((ref) => `no path takes ${ref.replace(/^[^:]*:/, '')}`));
  }
  return { lines, ok };
}

/** The report's lines and whether every checkpoint passed. */
function check(source: string): { lines: string[]; ok: boolean } {
  const files = names(source);
  const paths = globSync('paths/*.txt', { cwd: source }).sort();
  if (!files.length && !paths.length)
    return { lines: [`no checkpoints/*.json or paths/*.txt in ${source}`], ok: false };
  const bundled = compiled(source);
  if (typeof bundled === 'string') return { lines: [`not compiled: ${bundled}`], ok: false };
  let ok = true;
  const lines = files.map((file) => {
    const why = replayed1(source, file, bundled);
    if (why) ok = false;
    return `${file.slice(0, -5)}: ${why ?? 'ok'}`;
  });
  if (!paths.length) return { lines, ok };
  const tmp = mkdtempSync(join(tmpdir(), 'loka-paths-'));
  try {
    const artifact = join(tmp, 'artifact.json');
    writeFileSync(artifact, artifactBytes(bundled));
    const walked = played(
      paths.map((p) => join(source, p)),
      artifact,
      bundled.sha256,
    );
    return { lines: [...lines, ...walked.lines], ok: ok && walked.ok };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

const [dir, ...rest] = process.argv.slice(2);
if (!dir || rest.length) {
  console.error('usage: bin/loka check <cartridge dir>');
  process.exit(2);
}
const { lines, ok } = check(resolve(dir));
for (const line of lines) console.log(line);
process.exit(ok ? 0 : 1);
