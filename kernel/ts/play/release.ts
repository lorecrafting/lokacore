// `bin/loka release <cartridge dir>` (docs/system/save.md, The release check): run before each release. It compares the
// cartridge with the last one released, opens the saves kept of every older release in it and plays them on; only when
// all pass does it write the list of releases the new one carries, and keep the new one with saves of its own.
//
// What it keeps is under `<cartridge dir>/releases/`, beside the source, so a private cartridge's stays private:
// `carries.json`, and one numbered folder a release. It names definitions and saves, never the words of a cartridge.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'; // prettier-ignore
import { join, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { rulesHash } from '../src/content/cartridge.ts';
import type { Cartridge } from '../src/index.ts';
import { carriedInto, type Carried } from '../../../mobile/authority/local-story/fit.ts';
import type { Bundled } from '../../../mobile/authority/local-story/session.ts';
import { LONG, opened, stuck, thrown, type Opened } from './breaks.ts';
import { artifactBytes, compiled, partsOf } from './compiled.ts';
import { removedNames, rowsOf, spoiled } from './release_diff.ts';
import { walk } from './walk.ts';

/** Presses played on from each kept save, and those each new save is made with. */
const ON = 200; // mutate-skip: a chosen amount
const LENGTHS = [0, 50, 200];
const ARTIFACT = 'cartridge.json.gz';

type Kept = { name: string; bytes: Uint8Array };
type Release = { n: number; built: Bundled; saves: Kept[] };

const cartridgeIn = ({ canonical }: Bundled) => JSON.parse(canonical) as Cartridge;

/** The releases kept under `at`, the oldest first. */
function releases(at: string): Release[] {
  const names = existsSync(at) ? readdirSync(at).filter((name) => /^[1-9]\d*$/.test(name)) : [];
  return names
    .map(Number)
    .sort((a, b) => a - b)
    .map((n) => {
      const read = (name: string) => {
        try {
          return gunzipSync(readFileSync(join(at, `${n}`, name)));
        } catch (e) {
          throw new Error(`releases/${n}/${name} cannot be read: ${(e as Error).message}`);
        }
      };
      const built = partsOf(read(ARTIFACT).toString());
      const files = readdirSync(join(at, `${n}`)).filter((name) => name.endsWith('.db.gz'));
      if (!built || !files.length)
        throw new Error(`releases/${n} has no whole cartridge or no save`);
      const saves = files
        .sort()
        .map((file) => ({ name: `releases/${n}/${file}`, bytes: read(file) }));
      return { n, built, saves };
    });
}

/** The releases these saves were made in, as the list names them; a save of another cartridge stands for none. */
function carriedFrom(older: readonly Release[], into: string): Carried[] {
  const pairs = new Map<string, Carried>();
  for (const { n, built, saves } of older) {
    const rules_hash = rulesHash(cartridgeIn(built));
    for (const { name, bytes } of saves) {
      const { pin } = rowsOf(bytes);
      if (pin.content_hash !== built.sha256)
        throw new Error(`${name} was not made in releases/${n}`);
      pairs.set(`${rules_hash} ${pin.kernel_api}`, {
        rules_hash,
        kernel_api: pin.kernel_api,
        into,
      });
    }
  }
  const list = [...pairs.values()];
  if (carriedInto(into, list).length !== list.length)
    throw new Error('a kept save names a rules_hash or a kernel_api that no app would read');
  return list;
}

/** The furthest a kept save's jobs are waited for, in game seconds: a hundred days. */
// ponytail: a job due later is not met; authors write a thousand million seconds for "never" (replenish).
const HORIZON = 100 * 86_400; // mutate-skip: a chosen amount

/** Time passes, in one wait, until every job the save holds has met its hour. */
function waited(open: Opened): string | undefined {
  const { state, cartridge } = open.game().world();
  const rate = cartridge.manifest.time_policy?.rate;
  if (!rate) return undefined; // no clock: only a press moves time
  const waits = Object.values(state.jobs ?? {}).map((job) => job.due_time - state.clock);
  const last = Math.max(0, ...waits.filter((wait) => wait <= HORIZON));
  return open.send({ advance: Math.ceil((last * 1000) / rate) + LONG }).why;
}

/** Why a save kept of an older release does not open in `next`, or does not play on. */
export function refusal(next: Bundled, from: Bundled, save: Uint8Array, seed: number) {
  let open: Opened;
  try {
    open = opened(next, save);
  } catch (e) {
    const { message } = e as Error;
    return message === 'pinned_release_missing'
      ? 'does not open: it holds something the new version removed, or does not allow'
      : `does not open: ${message}`;
  }
  try {
    const changed = spoiled(save, readFileSync(open.file), cartridgeIn(from), open.game().world());
    const why = changed ?? waited(open) ?? stuck(open) ?? open.reopen();
    if (why) return `opens, then: ${why}`;
  } catch (e) {
    return `opens, then: ${thrown(e)}`;
  } finally {
    open.close();
  }
  const { broke } = walk(opened(next, save), seed, ON);
  return broke && `opens, then at press ${broke.at}: ${broke.why}`;
}

/** Saves of `built` after each number of random presses. */
export function newSaves(built: Bundled): Kept[] {
  return LENGTHS.map((presses, i) => {
    const open = opened(built);
    let bytes!: Uint8Array;
    const close = () => {
      bytes = readFileSync(open.file);
      open.close();
    };
    const { broke } = walk({ ...open, close }, i + 1, presses);
    if (broke)
      throw new Error(`a new game breaks at press ${broke.at} (seed ${i + 1}): ${broke.why}`);
    return { name: `${presses}-presses.db.gz`, bytes };
  });
}

/** Written beside its place, then moved there: never half of it under its name. */
function put(at: string, write: (to: string) => void) {
  rmSync(`${at}.new`, { recursive: true, force: true });
  write(`${at}.new`);
  renameSync(`${at}.new`, at);
}

const gz = (bytes: Uint8Array) => gzipSync(bytes, { level: 9 });

export function keep(at: string, built: Bundled, saves: readonly Kept[]) {
  put(at, (to) => {
    mkdirSync(to, { recursive: true });
    writeFileSync(join(to, ARTIFACT), gz(artifactBytes(built)));
    for (const { name, bytes } of saves) writeFileSync(join(to, name), gz(bytes));
  });
}

/** What stops the release of `built`, in words; or nothing, once its list is written and its own saves are kept. */
export function release(source: string, built: Bundled): { failed: string[] } | { said: string } {
  const at = join(source, 'releases');
  const cartridge = cartridgeIn(built);
  const older = releases(at);
  const last = older.at(-1);
  const gone = last ? removedNames(cartridgeIn(last.built), cartridge) : [];
  if (gone.length)
    return { failed: gone.map((name) => `removed or renamed since releases/${last!.n}: ${name}`) };
  const into = rulesHash(cartridge);
  const carries = carriedFrom(older, into);
  const next = { ...built, carries };
  const failed = older.flatMap(({ built: from, saves }) =>
    saves.flatMap(({ name, bytes }, i) => {
      const why = refusal(next, from, bytes, i + 1);
      return why ? [`${name} ${why}`] : [];
    }),
  );
  if (failed.length) return { failed };
  const saves = newSaves(built);
  const same = last && rulesHash(cartridgeIn(last.built)) === into && sameEngine(last, saves);
  const n = (last?.n ?? 0) + 1;
  if (!same) keep(join(at, `${n}`), built, saves);
  const text = `${JSON.stringify(carries, null, 2)}\n`; // mutate-skip: layout
  put(join(at, 'carries.json'), (to) => writeFileSync(to, text));
  const tried = older.map((r) => `releases/${r.n} (${r.saves.length} saves)`).join(', ');
  return {
    said:
      (tried ? `Opens and plays on: ${tried}.` : 'No older release is kept yet.') +
      ` Written: releases/carries.json${same ? '' : `, releases/${n}`}.` +
      (same ? ` Its rules are those of releases/${last.n}, so no new saves are kept.` : ''),
  };
}

const sameEngine = (last: Release, [save]: readonly Kept[]) =>
  rowsOf(last.saves[0]!.bytes).pin.kernel_api === rowsOf(save!.bytes).pin.kernel_api;

if (import.meta.main) {
  const [source, ...rest] = process.argv.slice(2);
  if (!source || rest.length) {
    console.error('usage: bin/loka release <cartridge dir>');
    process.exit(2);
  }
  const stop = (why: string[]): never => {
    console.error(`${why.join('\n')}\nNothing was written: this version may not go out yet.`);
    process.exit(1);
  };
  try {
    const built = compiled(resolve(source));
    if (typeof built === 'string') stop([`not compiled: ${built}`]);
    const out = release(resolve(source), built as Bundled);
    if ('failed' in out) stop(out.failed);
    else console.log(out.said);
  } catch (e) {
    stop([(e as Error).message]);
  }
}
