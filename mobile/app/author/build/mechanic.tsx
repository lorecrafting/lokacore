// Add mechanic… (split from form.tsx, size): a root object's fields its cartridge's capabilities
// gate (allowed.ts), each with its schema description; the refused ones greyed with why.
import type { Blocked } from '../../../../kernel/ts/play/allowed.ts';
import { side, WORDS } from './form.tsx';
import {
  id,
  opened,
  ops,
  own,
  set,
  toggle,
  type At,
  type Mechanics,
  type Write,
} from './formwrite.ts';
import { reveal } from './reveal.ts';
import { ed, run } from './roomedit.tsx';
import { act, greyed } from './sheet.tsx';

const why = (b: Mechanics['blocked'][number]) =>
  b.caps.length ? WORDS.needs(b.caps) + (b.on ? WORDS.turnOn : '') : WORDS.first; // F10.2: the row turns it on
/** Turn a greyed mechanic on: cartridge.json and then the field, one gesture (a refusal undoes both). */
const turn = (at: At, start: (k: string) => unknown, k: string, on: Write) => () => {
  const value = start(k); // none: the field is revealed empty once the capability is on
  const field: Write[] = value === undefined ? [] : [[at.file, at.was, own(at, ops([k], value))]];
  const empty = value === undefined && id(at, [k]); // revealed before the write: web reloads on it
  void run(async () => {
    const why = field.length ? at.gate?.(field[0]![2]) : undefined;
    const caps = on[2].map((o) => String(o.path.at(-1))); // the capabilities this turns on
    if (why && why !== WORDS.needs(caps)) return why; // refused for more: neither is written
    if (empty) reveal(empty, true);
    return ed.change(on, ...field).catch((e) => (empty && reveal(empty, false), Promise.reject(e)));
  });
};

/** Add mechanic…: the fields the cartridge takes, then the refused ones greyed with why (`turn`). */
export function mechanics(
  at: At,
  m: Mechanics,
  hidden: (k: string) => boolean,
  start: (k: string) => unknown,
  said: (k: string) => string | undefined,
) {
  const menu = id(at, ['+mechanic']);
  const yes = m.allowed.filter((k) => !hidden(k));
  const no = m.blocked.filter((b) => !hidden(b.field));
  if (!yes.length && !no.length) return [];
  const head = act(WORDS.mechanic, () => toggle(menu), opened.has(menu), `mechanic ${menu}`);
  if (!opened.has(menu)) return [side([], head)];
  return [
    head,
    ...yes.map((k) =>
      act(k, () => set(at, [k], start(k)), undefined, `mechanic ${k} ${menu}`, undefined, said(k)),
    ),
    ...no.map((b) =>
      greyed(
        b.field,
        why(b),
        `mechanic ${b.field} ${menu}`,
        b.on && turn(at, start, b.field, b.on),
        said(b.field),
      ),
    ),
  ].map((row) => side([], row)); // each row keeps the sheet's sides
}
