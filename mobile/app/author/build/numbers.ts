// What a typed number or word is, or why its field does not take it, said under the field before anything is written: the
// limits are its source schema's (lacks.ts) and its fact's, and an hour of the day is typed as the clock shows it.
import type { Defs } from '../../../../kernel/ts/play/generic.ts';
import { refusedValue } from './factrow.ts'; // a cycle: read at render time only
import type { Obj, Step } from './formwrite.ts';
import { known } from './known.ts';
import { lacks } from './lacks.ts';

/** The whole-number fields that hold an hour of the day (Policy time_window, a rule's clock hour, a time policy's night). */
const HOURS = ['from', 'to', 'hour', 'night_start', 'night_end'];
const KEY = 'Type lowercase letters, digits and _, with a letter first.';
/** What a word is made of, by its pattern in the schemas. */
const SHAPES: Record<string, string> = {
  '^[a-z][a-z0-9_]*$': KEY,
  '^[a-z][a-z0-9_]{0,63}$': KEY,
  '^[a-z0-9][a-z0-9_]*$': 'Type lowercase letters, digits and _.',
  '^[a-z]{1,32}$': 'Type one word of up to 32 lowercase letters.',
  '^[a-zA-Z]{1,32}$': 'Type one word of up to 32 letters.',
  '^(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)$': 'Type two numbers with a dot, such as 1.2.',
  '^(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)$': 'Type three numbers with dots, such as 1.4.0.', // prettier-ignore
};
/** Why a number or a word is not taken, by the limit it breaks. */
export const SAYS: Record<string, (n: unknown) => string> = {
  type: (t) => (t === 'integer' ? 'Type a whole number.' : 'Type a number.'),
  hour: () => 'Type a whole hour, such as 20:00.',
  minimum: (n) => `It is ${n} or more.`,
  maximum: (n) => `It is ${n} or less.`,
  exclusiveMinimum: (n) => `It is more than ${n}.`,
  not: () => 'It cannot be 0.',
  maxLength: (n) => `It is ${n} letters or fewer.`,
  pattern: (p) => SHAPES[String(p)] ?? 'This does not fit here.',
};

/** Why the field `node` describes does not take `v`, its limit written as `say` writes it; undefined when it does. */
export const notTaken = (
  node: Obj | undefined,
  defs: Defs,
  v: number | string,
  say: (n: number) => string = String,
) => {
  const [why] = lacks(node, v, defs);
  const limit = typeof why?.limit === 'number' ? say(why.limit) : why?.limit;
  return why && (SAYS[why.need]?.(limit) ?? 'This number does not fit here.');
};
/** Why the start of the fact at `path` of the file `doc` is not one it may hold, as the file has the fact now (its last
 * build where it does not say); undefined for any other field. */
function start(doc: unknown, path: Step[], v: unknown) {
  if (path.slice(-2).join('.') !== 'value_type.default') return undefined;
  const built = known.story?.facts?.find((f) => f.key === path.at(-3));
  const now = path.slice(0, -1).reduce((o, s) => (o as Obj | undefined)?.[s], doc);
  return refusedValue(now ? ({ value_type: now } as typeof built) : built, v);
}
/** The word `text` at `path` of the file `doc`, and why the field does not take it when it does not. */
export const worded = (
  node: Obj | undefined,
  defs: Defs,
  doc: unknown,
  path: Step[],
  text: string,
) => ({
  v: text,
  no: notTaken(node, defs, text) ?? start(doc, path, text),
});
/** The number `text` says at `path` of the file `doc`, and why the field does not take it when it does not. */
export function numbered(
  node: Obj | undefined,
  defs: Defs,
  doc: unknown,
  path: Step[],
  text: string,
) {
  // prettier-ignore
  const hour = HOURS.includes(String(path.at(-1)));
  const [, h, m] = (hour && /^(\d{1,2}):(\d\d)$/.exec(text)) || [];
  const v = Number(h ?? text);
  if (hour && (Number(m ?? 0) || !Number.isInteger(v))) return { v, no: SAYS.hour!(0) };
  return { v, no: notTaken(node, defs, v) ?? start(doc, path, v) };
}
