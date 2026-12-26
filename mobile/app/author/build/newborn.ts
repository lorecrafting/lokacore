// What is made while the world does not compile: no /story lists it, so it stands with the known things until one does
// or its file is taken back.
import { nodeOf } from '../../../../kernel/ts/play/keys.ts';
import { standing } from './build.ts';
import { known } from './known.ts';

const born = new Map<string, string>(); // each one's file, by ref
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
/** Told of each write: /new's answer has its file, and an undo may have taken one back. */
export function wrote(
  route: string,
  sent: unknown,
  told: unknown,
  source: (f: string) => Promise<unknown>,
) {
  const { kind, name } = sent as { kind: string; name: string };
  const file = route === 'new' && (told as { files?: string[] })?.files?.find((f) => f.endsWith(`/${name}.json`)); // prettier-ignore
  const world = known.nodes[0]?.ref.split(':')[0];
  if (file && world && kind !== 'rooms') born.set(`${world}:${nodeOf(kind)}/${name}`, file);
  if (route === 'undo')
    for (const [ref, at] of born)
      source(at).catch((e) => {
        if (e instanceof TypeError) return; // the server down: not known
        born.delete(ref);
        known.nodes = known.nodes.filter((n) => n.ref !== ref);
        known.files = without(ref);
        known.redraw();
      });
  bear();
}
