// The author server's worlds (docs/system/cartridge.md#author-preview): GET /world lists the
// cartridges beside the open one, POST /world opens or makes one; write.ts routes both.
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { REPO, refuse, there } from './guard.ts';
import type { Answer } from './write.ts';

type Sent = Record<string, any>;

/** `mix loka.new` with `args`: undefined when it wrote, else the last line it printed. */
export const loka = (args: string[]) =>
  new Promise<string | undefined>((resolve) =>
    execFile('mise', ['exec', '--', 'mix', 'loka.new', ...args], { cwd: REPO }, (error, _, err) =>
      resolve(error ? `${err}`.trim().split('\n').at(-1) || error.message : undefined),
    ),
  );

// Worlds are the cartridges beside the open one (cartridges/). A name is one folder there, never a
// path, by mix loka.new's rule; a world is a real folder (no link) with a cartridge.json.
const NAME = /^[a-z][a-z0-9_]{0,31}$/;
const sibling = (root: string, name: unknown) => {
  if (typeof name !== 'string' || !NAME.test(name)) refuse(400, 'name: [a-z][a-z0-9_]{0,31}');
  return join(dirname(root), name as string);
};
const real = (path: string) =>
  !!there(path)?.isDirectory() && !!there(join(path, 'cartridge.json'))?.isFile();
const world = (root: string, name: unknown) => {
  const path = sibling(root, name);
  if (!real(path)) refuse(404, `no world ${name}`);
  return path;
};
const titled = (path: string) => {
  try {
    const { title } = JSON.parse(readFileSync(join(path, 'cartridge.json'), 'utf8'));
    return typeof title === 'string' && title !== '~' ? title : undefined;
  } catch {
    return undefined; // a broken cartridge.json is listed by its folder name
  }
};
// A frozen conformance fixture, never a world to author (docs/system/cartridge.md, the samplers).
const FROZEN = 'lantern_proof';
export function worlds(root: string): Answer {
  const names = readdirSync(dirname(root))
    .filter((name) => NAME.test(name) && name !== FROZEN && real(join(dirname(root), name)))
    .sort();
  const list = names.map((name) => ({ name, title: titled(join(dirname(root), name)) ?? name }));
  return [200, { current: basename(root), worlds: list }];
}
/** The world at `path`, just made, called `title`. */
function call(path: string, title: string) {
  const file = join(path, 'cartridge.json');
  const doc = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, `${JSON.stringify({ ...doc, title }, null, 2)}\n`);
}
/** POST /world `{name}` opens that world; with `new: true` it makes it first, a blank starter or
 * a copy `from` another world (mix loka.new, as `bin/loka new cartridge`), called `title` when one is given. editing.ts restarts the
 * watcher on the answer's world once it is sent. */
export async function opened(
  t: { root: string; busy: number },
  { name, new: make, from, title }: Sent,
): Promise<Answer> {
  if (make !== true) world(t.root, name);
  else {
    const path = sibling(t.root, name);
    if (there(path)) refuse(409, `${name} exists`);
    const copy = from === undefined ? [] : ['--from', world(t.root, from)];
    t.busy++;
    const refused = await loka(['cartridge', path, ...copy]); // never rejects
    t.busy--;
    if (refused !== undefined) refuse(400, refused);
    if (typeof title === 'string' && title.trim()) call(path, title.trim());
  }
  t.busy++; // leaving: no write or other switch may land before the watcher restarts
  return [200, { world: name }];
}
