// What a typed number is, or why its field does not take it, said under the field before anything is written:
// the limits are its source schema's (lacks.ts), and an hour of the day is typed as the clock shows it.
import type { Defs } from '../../../../kernel/ts/play/generic.ts';
import type { Obj, Step } from './formwrite.ts';
import { lacks } from './lacks.ts';

/** The whole-number fields that hold an hour of the day (Policy time_window, a rule's clock hour, a time policy's night). */
const HOURS = ['from', 'to', 'hour', 'night_start', 'night_end'];
/** Why a number is not taken, by the limit it breaks. */
export const SAYS: Record<string, (n: unknown) => string> = {
  type: (t) => (t === 'integer' ? 'Type a whole number.' : 'Type a number.'),
  hour: () => 'Type a whole hour, such as 20:00.',
  minimum: (n) => `It is ${n} or more.`,
  maximum: (n) => `It is ${n} or less.`,
  exclusiveMinimum: (n) => `It is more than ${n}.`,
  not: () => 'It cannot be 0.',
};

/** Why the field `node` describes does not take `v`, its limit written as `say` writes it; undefined when it does. */
export const notTaken = (
  node: Obj | undefined,
  defs: Defs,
  v: number,
  say: (n: number) => string = String,
) => {
  const [why] = lacks(node, v, defs);
  const limit = typeof why?.limit === 'number' ? say(why.limit) : why?.limit;
  return why && (SAYS[why.need]?.(limit) ?? 'This number does not fit here.');
};
/** The number `text` says at `path`, and why the field does not take it when it does not. */
export function numbered(node: Obj | undefined, defs: Defs, path: Step[], text: string) {
  const hour = HOURS.includes(String(path.at(-1)));
  const [, h, m] = (hour && /^(\d{1,2}):(\d\d)$/.exec(text)) || [];
  const v = Number(h ?? text);
  if (hour && (Number(m ?? 0) || !Number.isInteger(v))) return { v, no: SAYS.hour!(0) };
  return { v, no: notTaken(node, defs, v) };
}
