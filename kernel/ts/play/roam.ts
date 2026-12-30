// `bin/loka roam <cartridge dir> [--runs N] [--steps M] [--seed S]` (docs/design/story-tooling.md §2b
// W1): a random player over the real authority, many seeded times, reporting what no run reached,
// zero-hit first. A run that breaks (breaks.ts says what does) is shrunk to the steps that still
// break it and written to `checkpoints/roam-<seed>.json`, which `bin/loka check` and R1's post-compile
// replay then guard on every compile. CI plays the showcase so (test/sim_roam.test.ts).
//
// It drives *intents*, not kernel payloads, because a checkpoint is a `Step[]` of intents
// (mobile/app/author/place.ts) and this is where a found bug has to be replayable.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { encode, hash, type Json } from '../src/foundation/canonical.ts';
import { INSTALLED, loadCartridge, type Cartridge } from '../src/index.ts';
import type { Step } from '../../../mobile/app/author/place.ts';
import type { Bundled } from '../../../mobile/authority/local-story/session.ts';
import { artifactBytes, compiled } from './compiled.ts';
import { marked } from './coverage.ts';
import { shrinkSteps } from './breaks.ts';
import { roamBytes } from './walk.ts';

type Options = { runs: number; steps: number; seed: number };

/** A cartridge directory roamed: the report the CLI prints, with each break's steps (not written to
 * disk — the CLI does that). Exported for kernel/ts/test/roam.test.ts. */
export function roam(source: string, opts: Options) {
  const built = compiled(resolve(source));
  if (typeof built === 'string') throw new Error('not compiled: ' + built);
  return roamArtifact(built, opts);
}

/** `roam` on a compiled cartridge: the same seeds walk the same way. */
export function roamArtifact(built: Bundled, opts: Options) {
  const plain = loadCartridge(artifactBytes(built), INSTALLED);
  if (!plain.ok) throw new Error(JSON.stringify(plain.diagnostic));
  const cartridge = plain.cartridge as Cartridge;
  const { cartridge: markedCartridge } = marked(cartridge);
  const markedJson = markedCartridge as unknown as Json;
  const bytes: Bundled = { canonical: encode(markedJson), sha256: hash(markedJson) };
  const out = roamBytes(
    bytes,
    { cartridge, marked: markedCartridge },
    opts.seed,
    opts.runs,
    opts.steps,
  );
  return {
    ...out,
    bytes,
    cartridge: cartridge.manifest.id + '@' + cartridge.manifest.version,
    runs: opts.runs,
    steps: opts.steps,
    seed: opts.seed,
  };
}

/** Writes one checkpoint per reason a run broke, shrunk, where `bin/loka check` already looks. An
 * existing file of that seed is the author's: kept. */
export function writeBreaks(source: string, out: ReturnType<typeof roam>): string[] {
  const written: string[] = [];
  for (const [i, b] of out.broke.entries()) {
    if (out.broke.findIndex((first) => first.why === b.why) < i) continue;
    const path = join(source, 'checkpoints', `roam-${b.seed}.json`);
    if (existsSync(path)) continue;
    const steps = shrinkSteps(out.bytes, b.steps as Step[]);
    if (!steps) {
      console.error(`seed ${b.seed}: breaks only in a save reopened on the way, so no checkpoint`);
      continue;
    }
    mkdirSync(join(source, 'checkpoints'), { recursive: true });
    writeFileSync(path, `${JSON.stringify({ steps }, null, 2)}\n`);
    written.push(path);
  }
  return written;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const flag = (name: string, fallback: number) => {
    const i = args.indexOf(name);
    if (i < 0) return fallback;
    return Number(args.splice(i, 2)[1]);
  };
  const [runs, steps, seed] = [flag('--runs', 10), flag('--steps', 150), flag('--seed', 1)];
  const source = args[0];
  const shape = args.length === 1 && [runs, steps, seed].every((x) => Number.isInteger(x) && x > 0);
  if (!source || !shape) {
    console.error(
      'usage: bin/loka roam <cartridge dir> [--runs N] [--steps M] [--seed S]\n' +
        '  The defaults (10 x 150) take about 25 s on the showcase; shrinking a break, some minutes.',
    );
    process.exit(2);
  }
  const at = resolve(source);
  let out: ReturnType<typeof roam>;
  try {
    out = roam(at, { runs, steps, seed });
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
  console.log(
    encode({
      cartridge: out.cartridge,
      runs,
      steps,
      seed,
      milliseconds: out.milliseconds,
      never_reached: out.never,
      reached: out.reached,
      broke: out.broke.map(({ steps: _s, ...rest }) => rest),
    } as unknown as Json),
  );
  writeBreaks(at, out); // after the report: shrinking takes minutes
}
