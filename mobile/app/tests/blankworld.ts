// A blank world as New world makes it, its real pages drawn and pressed against the editor's own write
// path (kernel/ts/play/write.ts) in a scratch folder: what adds.test.ts and its parts share.
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'; // prettier-ignore
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const scratch = mkdtempSync(join(tmpdir(), 'loka-blank-'));
process.on('exit', () => rmSync(scratch, { recursive: true, force: true }));
// the server runs `mise exec -- mix`; CI has mix on the PATH and no mise
mkdirSync(join(scratch, 'bin'));
const resident = join(scratch, 'served'); // the resident compiler's pid: this process would wait for it for ever
writeFileSync(
  join(scratch, 'bin/mise'),
  `#!/bin/sh\ncase "$*" in *--serve*) echo $$ > ${resident};; esac\nshift 2\nexec "$@"\n`,
);
after(
  () => existsSync(resident) && process.kill(Number(readFileSync(resident, 'utf8')), 'SIGKILL'),
);
chmodSync(join(scratch, 'bin/mise'), 0o755);
process.env.PATH = `${join(scratch, 'bin')}:${process.env.PATH}`;
const kept = new Map<string, string>();
const store = {
  getItem: (k: string) => kept.get(k) ?? null,
  setItem: (k: string, v: string) => void kept.set(k, v),
  removeItem: (k: string) => void kept.delete(k),
};
const none = () => {};
const hidden: (() => void)[] = [];
/** The page goes, as for a reload: its drafts are what the next one has (formkeep.test.ts). */
export const hides = () => hidden.forEach((f) => f());
Object.assign(globalThis, {
  localStorage: store,
  sessionStorage: store,
  addEventListener: (type: string, f: () => void) => type === 'pagehide' && hidden.push(f),
  removeEventListener: none,
  requestAnimationFrame: (f: () => void) => setTimeout(f),
  fetch: async () => new Response('{}'),
});
const { story } = await import('../author/build/room.tsx');
const { sheets } = await import('../author/build/sheet.tsx');
await import('../author/build/Build.tsx');
const { known } = await import('../author/build/known.ts');
const { give } = await import('../author/build/given.ts');
const { cursor, opened, drafts, holding, over } = await import('../author/build/formwrite.ts');
const { refused, running, unsaid } = await import('../author/build/roomedit.tsx');
export const { NAMED, undo } = await import('../../../kernel/ts/play/mapedit.ts');
export const { KINDS, makes } = await import('../../../kernel/ts/play/kinds.ts');
const { writer } = await import('../../../kernel/ts/play/write.ts');
const { loka } = await import('../../../kernel/ts/play/worlds.ts');
const { compiler } = await import('../../../kernel/ts/play/compile_run.ts');
const served = await import('../../../kernel/ts/play/story.ts');

const dir = join(scratch, 'world/blank');
mkdirSync(dirname(dir));
const art = join(scratch, 'a.json');
const bundle = join(scratch, 'bundle.json'); // as the author server keeps it: what a delete looks in
const compile = compiler(dir, true);
type Files = Map<string, string>;
const walk = (d: string, rel = ''): string[] =>
  readdirSync(d).flatMap((n) =>
    statSync(`${d}/${n}`).isDirectory() ? walk(`${d}/${n}`, `${rel}${n}/`) : [rel + n],
  );
/** What stands on the disk now. */
export const files = (): Files =>
  new Map(
    walk(dir)
      .sort()
      .map((f) => [f, readFileSync(`${dir}/${f}`, 'utf8')]),
  );
/** Another program's write to `file`. */
export const put = (file: string, text: string) => writeFileSync(`${dir}/${file}`, text);
export { cursor, holding, known, nodes, refused, words };

let w: any, told: any;
const json = (v: unknown) => JSON.parse(JSON.stringify(v ?? null));
/** The writes answered since the last `take()`: [route, status, answer]. */
let sent: [string, number, any][] = [];
export const take = () => sent.splice(0);
let slow: Promise<unknown> | undefined;
/** The next writes' answers wait for `go`, run once they are on the disk or refused. */
export async function meanwhile(write: () => void, go: () => Promise<unknown>) {
  let done = () => {};
  slow = new Promise<void>((r) => (done = r));
  write();
  await go();
  slow = undefined;
  done();
  await settle();
  await settle();
}
export const api = async (path: string, body?: any): Promise<[number, any]> => {
  if (body !== undefined) {
    if (/^\/(hold|why|world|reports)/.test(path)) return [200, {}];
    const [status, answer] = await w.post(path, json(body));
    if (slow) await slow;
    sent.push([path, status, json(answer)]);
    return [status, json(answer)];
  }
  if (path === '/story') return told ? [200, { ...told, files: { ...told.files } }] : [500, null];
  if (path.startsWith('/world')) return [200, { current: 'blank', worlds: [] }];
  const got = await w.get(path);
  return got ? json(got) : [404, null];
};
export const settle = async () => {
  await new Promise((r) => setTimeout(r));
  for (let i = 0; i < 30_000 && running() && !slow; i++) await new Promise((r) => setTimeout(r, 2)); // a minute: a loaded computer took over four seconds
};
/** Makes the blank world. */
export async function blank() {
  const why = await loka(['cartridge', dir]);
  if (why) throw new Error(why);
  return files();
}
/** Compiles what is on the disk: '' or the compiler's words. */
export async function compiles() {
  const run = await compile(art);
  return run.status === 0 ? '' : run.stderr.trim() || 'refused';
}
/** What the last compile refused or warned of, as the page hears it. */
export const warned = () =>
  JSON.parse(readFileSync(join(scratch, 'diagnostics.json'), 'utf8')) as unknown[];
/** Forgets what the page holds: its folds, what is typed and what is waiting. */
export function fold() {
  kept.clear();
  opened.clear();
  drafts.clear();
  over.clear();
  holding.length = 0;
  unsaid();
}
const built = new WeakMap<Files, string>(); // each world opened, as it compiled
/** Opens the world `was` afresh, as a reload does: '' or why it does not compile. */
export async function open(was: Files) {
  rmSync(dir, { recursive: true, force: true });
  for (const [f, text] of was) {
    mkdirSync(dirname(`${dir}/${f}`), { recursive: true });
    writeFileSync(`${dir}/${f}`, text);
  }
  const why = built.has(was) ? (writeFileSync(art, built.get(was)!), '') : await compiles();
  if (why) return why;
  built.set(was, readFileSync(art, 'utf8'));
  fold();
  known.story = undefined; // the page loads anew
  await reload();
  return '';
}
export const page = { at: '' };
/** The compile's answer reaching the page, its folds kept. */
export async function reload() {
  const [, canonical, sha256] = /^\{"cartridge":(.*),"content_hash":"(\w+)"\}$/s.exec(
    readFileSync(art, 'utf8'),
  ) as unknown as [string, string, string];
  told = json(served.story(dir, { canonical, sha256 }, []));
  const canon = JSON.parse(canonical);
  writeFileSync(bundle, JSON.stringify({ canonical, sha256 }));
  w ??= writer(dir, none, () => ({}), bundle); // one, as the server has: its journal outlives a compile
  give({
    canon: () => canon,
    here: () => told.map[0]?.key,
    game: {
      text: (k: string) => canon.text[k],
      view: () => ({ view: { entities: [] } }),
      entityIds: () => ({}),
    },
  } as never);
  story(api, none, none, (id: string) => void (page.at = id));
  await settle();
}
/** Page `id`'s nodes, once what they read has come. */
export async function draw(id = page.at) {
  const cut = id.indexOf(':');
  const [name, arg] = cut < 0 ? [id, ''] : [id.slice(0, cut), id.slice(cut + 1)];
  const sheet = sheets[name]!;
  const all = () => nodes([sheet.heads?.(arg), sheet.body(arg)]);
  for (let i = 0, was = -1; i < 8; i++) {
    const now = all().length;
    await settle();
    if (now === was) break;
    was = now;
  }
  return all();
}
export const label = (n: any) => String(n.props.accessibilityLabel ?? words(n)).trim();
export const buttons = (all: any[]) =>
  all.filter(
    (n) => n?.props?.onPress && !n.props.disabled && !n.props.accessibilityState?.disabled,
  );
export async function press(n: any) {
  n.props.onPress({ stopPropagation: none, preventDefault: none });
  await settle();
  await settle();
}
