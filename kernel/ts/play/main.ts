// size: allow 315, one session: the script, path-file and replay forms of `loka play`
import { locationLine } from './text.ts';
import { replayRecords } from './replay.ts';
// `loka play <artifact> [script|--path <file>|--replay <transcript>]`; game_trace is replay input (ADR-075 §4); byte-identical.
// --path (docs/guides/writing-the-game.md#keep-the-paths-you-play): a script on a fixed seed that prints each line's key, not
// its words; stops with exit 1 at a fault, a command it cannot read or an `expect <text>` the command before did not print.
import { randomUUID, getRandomValues } from 'node:crypto';
import { createReadStream, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { encode, hash, type Json } from '../src/foundation/canonical.ts';
import type { Command, CommandPayload, EntityId } from '../src/contracts.gen.ts';
import { commandId } from '../src/foundation/id_source.ts';
import { INSTALLED, loadCartridge } from '../src/index.ts';
import { gameView } from '../src/view/view.ts';
import { spoken } from './spoken.ts';
import { follow, keyed } from './path_file.ts';
import { units } from '../src/mechanics/calendar.ts';
import { sha256Hex } from '../src/foundation/sha256.ts';
import { doors, normalize } from '../src/commands/target.ts';
import { detailAt, resolved, type Offered } from '../src/commands/actions.ts';
import { append, kernelVersion, line, redact } from './obs.ts';
import {
  barrierAt,
  choice,
  clock,
  detail,
  door,
  inventory,
  journal,
  parse,
  pinned,
  reason,
  type Parsed,
  room,
  say,
  scan,
  status,
} from './text.ts';
import { decide, replayEntry, found, header, start, unmet, type Run } from './run.ts';

const [artifact, flag, file] = process.argv.slice(2);
if (!artifact || (flag === '--path' && !file))
  fail('usage: loka play <artifact> [script | --path <file> | --replay <transcript>]');
const path = flag === '--path' ? file : undefined;
const kernel_version = kernelVersion();
const bytes = readFileSync(artifact);
const loaded = loadCartridge(bytes, INSTALLED);
if (!loaded.ok) {
  const ids = { kernel_version, input_digest: sha256Hex(bytes) };
  const record = redact({
    format: 'loka-obs-v1',
    event: 'content.diagnostic',
    store: 'diagnostics',
    ids,
    data: loaded.diagnostic,
  } as unknown as Json);
  const rel = append('diagnostics', ids.input_digest, line(record), 'w'); // one load, one record
  fail(`cannot load ${artifact}: ${encode((record as { data: Json }).data)}\ndiagnostic: ${rel}`);
}
const { hash: content_hash, cartridge: own } = loaded;
// What is printed; the run itself keeps the loaded cartridge.
const cartridge = path ? keyed(own) : own;

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

const watch = path ? follow(path, fail) : undefined;

function seed(): number[] {
  if (path) return [1, 0, 0, 0];
  const words = [...getRandomValues(new Uint32Array(4))];
  return words.some((w) => w) ? words : [1, 0, 0, 0];
}

// size: allow 45, one line per kind of typed command
async function session(script: string | undefined) {
  const tty = !script && process.stdin.isTTY;
  const r = start(own, content_hash, randomUUID(), randomUUID(), seed(), kernel_version);
  const rel = append('game_trace', r.ids.run_id, header(r));
  shown(r);
  const input = createInterface({
    input: script ? createReadStream(script) : process.stdin,
    output: tty ? process.stdout : undefined,
    prompt: '> ',
  });
  if (tty) input.prompt();
  for await (const text of input) {
    if (watch?.skips(text)) continue;
    if (!tty) process.stdout.write(`> ${text}\n`);
    const action = scripted(r, text);
    const parsed = action ?? parse(text);
    if (parsed === 'quit') break;
    if (parsed === 'brief')
      process.stdout.write(`Brief mode ${(brief = !brief) ? 'on' : 'off'}.\n`);
    else if (parsed && typeof parsed === 'object' && 'door' in parsed) opening(r, parsed);
    else if (parsed === 'inventory') process.stdout.write(inventory(cartridge, r.world));
    else if (parsed === 'journal') process.stdout.write(journal(cartridge, r.world));
    else if (parsed === 'bye') answer(r, parsed);
    else if (typeof parsed === 'string') {
      process.stdout.write(`${parsed}\n`);
      watch?.stop(parsed);
    } else if (parsed && 'perform' in parsed) perform(r, parsed);
    else if (parsed && 'accept' in parsed) accept(r, parsed.accept);
    else if (parsed && 'choose' in parsed) answer(r, parsed);
    else if (parsed && 'lookup' in parsed) lookup(r, parsed);
    else if (parsed && 'wait' in parsed) {
      const until = r.world.state.clock + parsed.wait * units(r.world.cartridge).hour;
      if (Number.isSafeInteger(until)) {
        const payload = { type: 'wait', until };
        append('game_trace', r.ids.run_id, turn(r, command(r, payload)));
      } else process.stdout.write('Wait how many hours?\n');
    } else if (parsed) append('game_trace', r.ids.run_id, turn(r, command(r, parsed)));
    if (tty) input.prompt();
  }
  input.close();
  process.stdout.write(`transcript: ${rel}\n`);
}

// Brief mode (00 §4.1; owner decision R5 S4 Q1b), on by default: entering a room already
// visited this session shows its title and contents, not its description; look shows all.
// ponytail: presentation only, so the visited rooms live in this session, not in the kernel or
// the GameView; persistent visited state arrives with map discovery (21 §5).
let brief = true;
const visited = new Set<string>();
const arrived = (r: Run) => {
  const here = r.world.state.containers[r.world.body];
  const text = room(cartridge, r.world, brief && visited.has(here));
  visited.add(here);
  return text;
};

// The room on arrival, the status line and the initial state hash.
const shown = (r: Run) =>
  process.stdout.write(`${arrived(r)}${status(r.world)}[state ${hash(r.world.state as never)}]\n`);

const command = (r: Run, parsed: { type: string }): Command =>
  ({
    id: commandId(r.ids.run_id, randomUUID()),
    world_context_id: r.world.context,
    payload: { ...parsed, actor_id: r.world.character } as CommandPayload,
  }) as Command;

// Decides one command, prints what the player sees, the state hash and the step time, and
// returns its game_trace line; the latency metric goes to operations.
function turn(r: Run, cmd: Command, measured = true): string {
  return played(r, cmd, decide(r, cmd, measured), measured);
}

type Turn = ReturnType<typeof decide>;
// size: allow 45, terminal outcome projection retains ordinary command and located output
function played(r: Run, cmd: Command, result: Turn, measured: boolean): string {
  const { trace, latency, decision } = result;
  if (measured) append('operations', r.ids.run_id, line(latency)); // a replay's ids repeat the run's
  const p = cmd.payload as { type: string; target_id?: EntityId; item_id?: EntityId };
  const dir = (p as { direction?: string }).direction ?? '';
  const it = door(cartridge, r.world, dir);
  // A door without a key_item has no lock: lock and unlock say so, not that a key is missing.
  const lockless =
    ['lock', 'unlock'].includes(p.type) && !barrierAt(cartridge, r.world, dir)?.key_item;
  const done: Record<string, string> = {
    waited: `Time passes. It is ${clock(r.world.state.clock, r.world.cartridge)}.\n`,
    opened: `You open ${it}.\n`,
    closed: `You close ${it}.\n`,
    locked: `You lock ${it}.\n`,
    unlocked: `You unlock ${it}.\n`,
    activated: 'You agree to help.\n',
    activated_with_possession: 'You agree to help, and you already have what is needed.\n',
    choice_opened: choice(cartridge, r.world),
  };
  if (decision.kind === 'accepted' && decision.location)
    done.located = locationLine(r.world, decision.location);
  const narrated = decision.kind === 'accepted' && decision.narration;
  const shown =
    decision.kind !== 'accepted'
      ? `${unmet(r, p, cartridge) ?? reason(decision, lockless ? 'lockless' : p.type)}\n`
      : narrated
        ? narrated.map((t) => `${spoken(cartridge, t, r.world)}\n${pinned(t)}`).join('') +
          (decision.outcome === 'moved'
            ? arrived(r)
            : decision.outcome === 'choice_opened'
              ? choice(cartridge, r.world, false)
              : '')
        : (done[decision.outcome] ??
          (p.target_id
            ? detail(cartridge, r.world, p.target_id)
            : decision.outcome === 'moved'
              ? arrived(r)
              : (decision.outcome === 'scanned' ? scan : room)(cartridge, r.world)));
  const micros = latency.data.value;
  const state = hash(r.world.state as never);
  process.stdout.write(`${shown}${status(r.world)}[state ${state}  step ${micros} µs]\n`);
  if (decision.kind === 'fault') watch?.stop(`fault: ${decision.code}`);
  return line(trace);
}

// Resolves the player's words (commands/target.ts; 04 §17), and for give the recipient's: each unique
// id goes into a look, take, drop or give Command; none and ambiguous build no Command.
function lookup(r: Run, p: Extract<Parsed, { lookup: string }>) {
  const id = found(r, p.lookup, p.verb === 'where' ? 'where' : undefined);
  const to = p.verb === 'give' && id ? found(r, p.to!) : undefined;
  if (!id || (p.verb === 'give' && !to)) return;
  const payload =
    p.verb === 'give'
      ? { type: 'give', item_id: id, recipient_id: to }
      : p.verb === 'talk' || p.verb === 'read' || p.verb === 'where'
        ? { type: p.verb, target_id: id }
        : p.verb
          ? { type: p.verb, item_id: id }
          : { type: 'look', target_id: id };
  append('game_trace', r.ids.run_id, turn(r, command(r, payload)));
}

// open, close, lock or unlock the door in a direction, or the one the words name (target.ts
// doors): several ask which, none builds no Command.
function opening(r: Run, p: { door: string; direction?: string; words?: string }) {
  const ds = p.direction ? [p.direction] : doors(r.world, r.world.character, p.words!);
  if (ds.length !== 1) {
    const names = ds.map((d) => door(cartridge, r.world, d));
    const which = `Which do you mean: ${names.slice(0, -1).join(', ')} or ${names.at(-1)}?\n`;
    return void process.stdout.write(ds.length ? which : "You don't see that here.\n");
  }
  const payload = { type: p.door, direction: ds[0] };
  append('game_trace', r.ids.run_id, turn(r, command(r, payload)));
}

// choose <option> or bye: a choose or close_choice Command of the pending choice (GameView).
function answer(r: Run, p: 'bye' | { choose: string }) {
  const c = gameView(r.world).choice;
  if (!c) return void process.stdout.write('You have nothing to choose.\n');
  const input = p === 'bye' ? { type: 'close_choice' } : { type: 'choose', choice_id: p.choose };
  const payload = { ...input, continuation_id: c.continuation_id };
  append('game_trace', r.ids.run_id, turn(r, command(r, payload)));
}

// accept [words]: the quest offer of the player's ActionSet (commands/actions.ts) whose label has the
// words builds an accept_quest Command; several ask which (by label), none builds nothing.
function accept(r: Run, words: string) {
  const offers = Object.values(resolved(r.world, r.world.character)).filter(
    (a) => a.quest && say(cartridge, a.label).toLowerCase().includes(words),
  );
  if (offers.length !== 1) {
    const labels = offers.map((a) => say(cartridge, a.label)).join(' or ');
    return void process.stdout.write(offers.length ? `Which: ${labels}?\n` : 'No one asks.\n');
  }
  const payload = { type: 'accept_quest', quest: offers[0].quest };
  append('game_trace', r.ids.run_id, turn(r, command(r, payload)));
}

// The scripted actions of the player's ActionSet with the longest leading phrase of the words as an
// alias (commands/actions.ts; 06 §20 aliases; two scripted actions may share one), and the words after it.
function scripted(r: Run, text: string): { perform: Offered[]; rest: string } | undefined {
  const words = text.trim().toLowerCase().split(/\s+/);
  const scripted_actions = Object.values(resolved(r.world, r.world.character)).filter(
    (a) => a.scripted?.target.kind === 'detail', // ponytail: no text form for a use scripted action (G4) yet
  );
  for (let n = words.length; n > 0; n--) {
    const alias = words.slice(0, n).join('_');
    const perform = scripted_actions.filter((x) => x.scripted!.aliases.includes(alias as never));
    if (perform.length) return { perform, rest: words.slice(n).join(' ') };
  }
}

// The target first: the unique id of the words after the alias (none and ambiguous build no
// Command), else the room. Then the scripted actions whose detail that is: one builds a perform Command,
// several ask which (by label, in key order), none builds nothing.
function perform(r: Run, p: { perform: Offered[]; rest: string }) {
  const named = normalize(p.rest).length > 0;
  const id = named ? found(r, p.rest) : undefined;
  if (named && !id) return;
  const here = r.world.state.containers[r.world.body];
  const fits = p.perform
    .filter((a) => {
      const detail = detailAt(r.world, a)!; // a detail scripted action (scripted action above)
      return named ? detail === id : r.world.details[detail].room === here;
    })
    .sort((a, b) => (a.key < b.key ? -1 : 1));
  if (fits.length !== 1) {
    const labels = fits.map((a) => say(cartridge, a.label));
    const none = named ? "You can't do that to that.\n" : "You don't see that here.\n";
    const which = `Which do you mean: ${labels.slice(0, -1).join(', ')} or ${labels.at(-1)}?\n`;
    return void process.stdout.write(fits.length ? which : none);
  }
  const payload = { type: 'perform', action: fits[0].key, ...(id && { target_id: id }) };
  append('game_trace', r.ids.run_id, turn(r, command(r, payload)));
}

// Re-decides the transcript's Commands from its header (run, seed, world, and the recorded
// kernel_version, which is reported, not compared: ADR-075 §4) and prints each state hash;
// exits 1 unless the regenerated transcript is the file, byte for byte.
function replay(path: string | undefined) {
  if (!path) fail('usage: loka play <artifact> --replay <transcript>');
  let parsed: ReturnType<typeof replayRecords>;
  try {
    parsed = replayRecords(path, content_hash);
  } catch (e) {
    fail((e as Error).message);
  }
  const { file, head, entries } = parsed;
  const { run_id, seed, kernel_version: recorded } = head.ids;
  const r = start(own, content_hash, run_id, head.data.world_context_id, seed, recorded);
  if (recorded !== kernel_version)
    process.stdout.write(`recorded by ${recorded}\nreplayed on ${kernel_version}\n`);
  shown(r);
  const out =
    header(r) + entries.map((e) => played(r, e.data.command, replayEntry(r, e), false)).join('');
  if (out !== file) fail(`replay differs from ${path}`);
  process.stdout.write(`replay: ${entries.length} commands identical\n`);
}

if (flag === '--replay') replay(file);
else await session(path ?? flag);
