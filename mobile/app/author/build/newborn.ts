// What is made while the world does not compile: no /story lists it, so it stands with the known things until one does
// or its file is taken back.
import { nodeOf } from '../../../../kernel/ts/play/keys.ts';
import { standing } from './build.ts';
import { known } from './known.ts';
import { openIn, shutOne } from './one.ts';

const born = new Map<string, string>(); // each one's file, by ref
// ponytail: where Move to area put a file: its Undo takes back the move, not the thing. Not kept over the window's reload,
// where that Undo closes the page; keep it with the chip's ids if that is ever missed.
const moved = new Set<string>();
const without = (ref: string) =>
  Object.fromEntries(Object.entries(known.files).filter(([r]) => r !== ref));

/** Lists them with what the last /story listed; a world that compiles lists its own. */
export function bear() {
  if (!standing({ diagnostics: known.said })) return born.clear();
  for (const [ref, file] of born) {
    if (known.files[ref]) continue;
    known.nodes = [...known.nodes, { kind: ref.split(/[:/]/)[1]!, ref }];
    known.files = { ...known.files, [ref]: file };
  }
}
/** The file of the thing sheet `id` (`def:<file>`, `npc:<key>`) is of. */
const fileOf = (id: string) => {
  if (id.startsWith('def:')) return id.slice(4);
  const ref = Object.keys(known.files).find((r) => r.endsWith(`:${id.replace(':', '/')}`));
  return ref ? known.files[ref] : known.made[id];
};
/** Told of each write: /new's answer has its file. An undo may have taken one back: the thing's page closes, to the
 * page before it. */
export function wrote(
  route: string,
  sent: unknown,
  told: unknown,
  source: (f: string) => Promise<unknown>,
) {
  const { kind, name } = sent as { kind: string; name: string };
  const file = route === 'new' && (told as { files?: string[] })?.files?.find((f) => f.endsWith(`/${name}.json`)); // prettier-ignore
  const world = known.nodes[0]?.ref.split(':')[0];
  if (file) known.made[`${nodeOf(kind)}:${name}`] = file;
  if (file && world && kind !== 'rooms') born.set(`${world}:${nodeOf(kind)}/${name}`, file);
  if (file) moved.delete(file);
  const to = route === 'move' && (told as { file?: string } | null)?.file;
  if (to) moved.add(to);
  if (route === 'undo') {
    const gone = (at: string | undefined, then: () => void) =>
      at && source(at).catch((e) => e instanceof TypeError || then()); // the server down: not known
    for (const [ref, at] of born)
      gone(at, () => {
        born.delete(ref);
        known.nodes = known.nodes.filter((n) => n.ref !== ref);
        known.files = without(ref);
        known.redraw();
      });
    for (const id of [openIn(known.here() ?? ''), ...known.sheets()]) {
      const at = fileOf(id);
      if (!moved.has(at!)) gone(at, () => (shutOne(id), known.close(id)));
    }
  }
  bear();
}
