// New words' box: what is typed from the press that adds it on is for it (roomedit.tsx `runNew`).
import { fieldName, id, nameFirst, nameStep, opened, ops, sent, set, unaim, type At, type Obj, type Ops, type Step, type Write } from './formwrite.ts'; // prettier-ignore
import { reveal } from './reveal.ts';
import { runNew } from './roomedit.tsx';

/** The cursor in the box of the new words at `path`. A root file's are text.json's, under the key `sent` for them; those
 * may stand there already, and are not new. */
function name(at: At, path: Step[], sent: Write[]) {
  if (at.file.includes('/') || at.file === 'text.json') return nameStep(at.file, path, at.spot);
  const its = (file: string) => sent.find(([f]) => f === file)?.[2] ?? [];
  const op = its(at.file).find((x) => x.path.every((s, i) => s === path[i]));
  if (!op || 'delete' in op) return; // held: nothing is sent yet
  const key = path.slice(op.path.length).reduce((v: unknown, s) => (v as Obj)?.[s], op.value);
  if (typeof key !== 'string') return;
  const made = its('text.json').some((x) => x.path[0] === key);
  (made ? nameStep : nameFirst)('text.json', [key], at.spot);
}
/** Writes `o`, which adds words to `at`, the cursor then in their box at `path`. */
export const newStep = (at: At, path: Step[], o: Ops) =>
  runNew(
    async () => {
      let sends: Write[] = [];
      const why = await sent(at, o, (w) => (sends = w));
      if (why !== undefined) return why;
      const list = id(at, o[0]!.path);
      reveal(list, false);
      unaim(list);
      name(at, path, sends);
    },
    at.undo ?? fieldName(at, o[0]!.path),
    id(at, o[0]!.path.slice(0, -1)),
    id(at, o[0]!.path),
    id(at, path),
  );
/** Where the first words still to be written stand in `value`. */
function blank(value: unknown): Step[] | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  if ((value as Obj).prose === '~') return [];
  for (const [k, v] of Object.entries(value)) {
    const at = blank(v);
    if (at) return [Array.isArray(value) ? Number(k) : k, ...at];
  }
  return undefined;
}
/** An Add's write of `value` at `path`, the cursor then in its first box of words, if it has one. */
export function setNew(at: At, path: Step[], value: unknown, busy = '') {
  const its = blank(value);
  if (!its) return set(at, path, value, busy);
  its.forEach((_, i) => opened.add(id(at, [...path, ...its.slice(0, i)])));
  return newStep(at, [...path, ...its], ops(path, value));
}
