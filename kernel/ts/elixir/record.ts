// Records what the kernel is asked and what it answers, for bin/rules_replay.exs to ask the Elixir
// rules the same. Load it before a test or a script that plays:
//   LOKA_RECORD=DIR node --import ./elixir/record.ts --test test/doors.test.ts
// Each thread writes DIR/<pid>-<thread>.ndjson: `["value", id, json]`, `["bytes", id, base64]` and
// `["object", id, {key: id}]` once per distinct part, and
// `["call", "runtime/world step", [id], {"ok": id} | {"error": code}, ms]` once per distinct question. Of the
// doors some tests ask thousands of times (OFTEN), it keeps the first LOKA_RECORD_EACH (20) of each kind: the
// same command type, outcome, and kinds of write and event.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, openSync, writeSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { threadId } from 'node:worker_threads';

/** The kernel's functions a host calls, by module, and two inner ones that have many tests of their own. */
const DOORS: { readonly [module: string]: readonly string[] } = {
  'content/cartridge': ['loadCartridge'],
  'foundation/compose': ['compose'],
  'commands/target': ['resolve'],
  'runtime/world': ['step', 'stepElapsed', 'stepDev'],
  'runtime/fresh': ['newWorld', 'startWorld'],
  'view/view': ['gameView'],
};
const OFTEN: ReadonlySet<string> = new Set([
  ...['commands/target resolve', 'runtime/world step', 'runtime/world stepElapsed'],
]);
/** How many levels of an object are parts of their own, so what a move leaves alone is written once. */
const SPLIT = 3;

const { LOKA_RECORD: dir = '', LOKA_RECORD_EACH = '20' } = process.env;
if (!dir) throw new Error('LOKA_RECORD names no directory');
let file: number | undefined;
const ids = new Map<string, number>();
const asked = new Set<string>();
const kept = new Map<string, number>();
let inside = false;

function write(line: string): void {
  if (file === undefined) {
    mkdirSync(dir, { recursive: true });
    file = openSync(join(dir, `${process.pid}-${threadId}.ndjson`), 'w');
  }
  writeSync(file, `${line}\n`);
}

function part(kind: 'value' | 'bytes' | 'object', json: string): number {
  const hash = createHash('sha256').update(kind).update(json).digest('base64');
  const before = ids.get(hash);
  if (before !== undefined) return before;
  const id = ids.size;
  ids.set(hash, id);
  write(`["${kind}",${id},${json}]`);
  return id;
}

/** JSON has no undefined: a property that holds it is left out, and an argument is null. */
function put(v: unknown, split = SPLIT): number {
  if (v instanceof Uint8Array) return part('bytes', `"${Buffer.from(v).toString('base64')}"`);
  if (typeof v !== 'object' || v === null || Array.isArray(v) || !split)
    return part('value', JSON.stringify(v ?? null));
  const parts = Object.entries(v).filter(([, x]) => x !== undefined);
  return part(
    'object',
    JSON.stringify(Object.fromEntries(parts.map(([k, x]) => [k, put(x, split - 1)]))),
  );
}

type Outcome = { ok: unknown } | { error: string };

type Asked = { readonly payload?: { readonly type?: string } } | undefined;
type Answered = {
  readonly kind?: string;
  readonly decision?: {
    readonly kind?: string;
    readonly code?: string;
    readonly delta?: { readonly ops: readonly { readonly op: string }[] };
    readonly events?: readonly { readonly payload: { readonly type: string } }[];
  };
};

/** Whether `door` was asked this kind of question, and answered so, often enough already. */
function enough(door: string, args: readonly unknown[], outcome: Outcome): boolean {
  if (!OFTEN.has(door)) return false;
  const ok = 'ok' in outcome ? (outcome.ok as Answered) : undefined;
  const { kind = ok?.kind, code, delta, events } = ok?.decision ?? {};
  const did = [
    ...(delta?.ops ?? []).map((o) => o.op),
    ...(events ?? []).map((e) => e.payload.type),
  ];
  const type = (args[1] as Asked)?.payload?.type;
  const error = 'error' in outcome && outcome.error;
  const same = [door, type, kind, code, error, ...new Set(did.sort())].join(' ');
  const count = (kept.get(same) ?? 0) + 1;
  kept.set(same, count);
  return count > Number(LOKA_RECORD_EACH);
}

/** Written as the door answers, before the test that asked can change what it gave or was given. */
function keep(door: string, args: readonly unknown[], outcome: Outcome, ms: number): void {
  if (enough(door, args, outcome)) return;
  const question = args.map((a) => put(a));
  const key = `${door} ${question.join(' ')}`;
  if (asked.has(key)) return;
  asked.add(key);
  const answer = 'ok' in outcome ? { ok: put(outcome.ok, SPLIT + 1) } : outcome;
  write(JSON.stringify(['call', door, question, answer, ms]));
}

function recorded(name: string, door: (...args: unknown[]) => unknown) {
  return (...args: unknown[]) => {
    if (inside) return door(...args);
    inside = true;
    const start = performance.now();
    try {
      const ok = door(...args);
      keep(name, args, { ok }, performance.now() - start);
      return ok;
    } catch (e) {
      const { code, message } = e as { code?: string; message: string };
      const error = code ?? message;
      keep(name, args, { error }, performance.now() - start);
      throw e;
    } finally {
      inside = false;
    }
  };
}

for (const module of Object.keys(DOORS))
  if (!existsSync(new URL(`../src/${module}.ts`, import.meta.url)))
    throw new Error(`record.ts: no kernel/ts/src/${module}.ts to record`);

Object.assign(globalThis, { lokaRecorded: recorded });
registerHooks({
  load(url, context, next) {
    const loaded = next(url, context);
    const module = /\/kernel\/ts\/src\/(.*)\.ts$/.exec(url)?.[1] ?? '';
    if (!Object.hasOwn(DOORS, module)) return loaded;
    // An exported function's name can be assigned in its own module, and importers see it.
    const lines = DOORS[module].map(
      (d) => `${d} = globalThis.lokaRecorded('${module} ${d}', ${d});`,
    );
    return { ...loaded, source: `${loaded.source}\n${lines.join('\n')}\n` };
  },
});
