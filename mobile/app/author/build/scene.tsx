// A scene's rows in Build (slice 5.2, docs/design/scene-structure-rulings.md §1, §3-§5): a `.scene`
// file's lines, each with its acts through one `/restructure`, refused as scene() refuses them on the
// bytes shown (a refused act is greyed with why and sends nothing); a `.cut`'s pages are cutpages.tsx's;
// and a modal scene's trigger and treatment (scene_trigger.ts). Labels are
// placeholders.
import { Pressable, Text, View } from 'react-native';
import {
  offers as kindsAt,
  rows,
  scene,
  type Op,
  type SceneKind,
} from '../../../../kernel/ts/play/scene_structure.ts';
import type { On } from '../../../../kernel/ts/play/scene_trigger.ts';
import { buildType, space } from '../../book/tokens.ts';
import { ink, ROW as height } from './build.ts';
import { block } from './form.tsx';
import { opened, toggle, type Block } from './formwrite.ts';
import { known } from './known.ts';
import { ed, io, row, run, tell } from './roomedit.tsx';
import { act, greyed } from './sheet.tsx';
import { playsWhen, trigger } from './trigger.tsx';
import { valued } from './value.tsx';

export const WORDS = {
  unwritten: 'Unwritten', // ruling 9: never `~`
  add: (n: number) => `Add after line ${n}`,
  up: (n: number) => `Move up line ${n}`,
  down: (n: number) => `Move down line ${n}`,
  remove: (n: number) => `Remove line ${n}`,
  kind: (k: SceneKind, role?: string) =>
    k === 'speaker' || k === 'words' ? `${k} line${role ? ` ${role}` : ''}` : k,
};
const UNDER = 1; // mutate-skip: layout only (an act row's indent under its line)

export type Src = { bytes: string; sha256: string };
type Row = ReturnType<typeof rows>[number];
const got = new Map<string, Src | null>(); // each file's bytes as last read; null, no such file
const fresh = new Set<string>(); // read under the latest /story
let of: unknown;
/** `file`'s bytes as last read, null for one that is not there; read again under a new /story (generic.tsx `load`), then a
 * redraw. */
export function source(file: string) {
  if (of !== known.files) (fresh.clear(), (of = known.files));
  if (!fresh.has(file)) {
    fresh.add(file);
    io.source(file).then(
      (s) => (got.set(file, s), known.redraw()),
      // gone (a scene with no .cut); not reached (a cut call, a stopped server): unread, asked again at the next draw
      (e) => (e instanceof TypeError ? fresh.delete(file) : (got.set(file, null), known.redraw())),
    );
  }
  return got.get(file);
}

const ROW = 'loka-build-row'; // [row, open, end]: a `.scene` op's compile reloads the Book (App.tsx)
let focus: string | undefined; // the row to take focus once drawn (rulings §5)
try {
  const [k, open, end] = JSON.parse(localStorage.getItem(ROW) ?? 'null') ?? [];
  if (end > Date.now()) {
    if (open) opened.add(k);
    focus = k;
  }
  localStorage.setItem(ROW, 'null');
} catch {} // a damaged entry or none (a test, native): no row takes focus
/** Line `op` leaves its row at in `now` (was `was`): an add's new line, the first changed non-blank
 * one; a move's row at the start of the unit (`starts`) it passed, above on `was`, below on `now`. */
function landed(op: Op, was: string[], now: string[], starts: (ls: string[]) => number[]) {
  if ('add' in op) {
    let i = now.findIndex((l, j) => l !== was[j]);
    while (!now[i].trim()) i++;
    return i + 1;
  }
  if (!('move' in op)) return undefined; // a remove, split or join lands no row
  const at = op.move - 1;
  const above = starts(was).filter((k) => k < at);
  return (op.by < 0 ? above.at(-1) : starts(now).find((k) => k > at))! + 1;
}
/** Sends `op` on `s`; once done, a moved row stays open and focused at its new line, an added row
 * takes focus. */
const restructure = (
  file: string,
  s: Src,
  op: Op,
  now: string,
  starts: (ls: string[]) => number[],
) => run(() => restructured(file, s, op, now, starts));
/** `restructure` within a gesture already running. */
export const restructured = (
  file: string,
  s: Src,
  op: Op,
  now: string,
  starts: (ls: string[]) => number[],
) =>
  landing(
    file,
    'move' in op ? op.move : undefined,
    landed(op, s.bytes.split('\n'), now.split('\n'), starts),
    () => ed.call('restructure', { file, was: s.sha256, op, carry: [] }), // a refusal throws
  );
/** Sends `go`, which moves `file`'s row `from` to `to`, or, with no `from`, adds row `to` (none: it only shifts them):
 * that row takes focus, also past the reload its compile makes, a moved one still open. A refusal passes through. */
export async function landing(
  file: string,
  from: number | undefined,
  to: number | undefined,
  go: () => Promise<unknown>,
) {
  const [was, next] = [`${file}:${from}`, `${file}:${to}`]; // `:undefined`: no row
  // kept first, as the reload can come first; so not cleared on success, but ending soon
  localStorage.setItem(ROW, JSON.stringify([next, opened.has(was), Date.now() + 10_000]));
  const why = await go().catch((e) => {
    localStorage.setItem(ROW, 'null');
    throw e;
  });
  if (typeof why === 'string') return (localStorage.setItem(ROW, 'null'), why);
  focus = next;
  if (from !== undefined) opened.delete(was) && opened.add(next);
  else for (const k of opened) if (/^\d/.test(k.replace(`${file}:`, ''))) opened.delete(k); // the rows shifted
}
/** An act: pressable when `why` is undefined, else greyed with it. */
const acted = (label: string, why: string | undefined, go: () => void) =>
  why === undefined ? act(label, go) : greyed(label, why, label);
type Done = { after: string } | { refused: string };
const why = (r: Done) => ('refused' in r ? r.refused : undefined);

/** `file`'s acts on `s`, each checked by `check`: its refusal, a send, a press that tells or sends,
 * and a drawn act. */
export function acts(
  file: string,
  s: Src,
  test: (op: Op) => Done,
  starts: (ls: string[]) => number[],
) {
  const check = (op: Op) => why(test(op));
  const go = (op: Op) => restructure(file, s, op, (test(op) as { after: string }).after, starts);
  const press = (op: Op) => () => (check(op) === undefined ? go(op) : tell(check(op)!));
  const draw = ([label, op]: readonly [string, Op]) => acted(label, check(op), () => go(op));
  return { press, draw };
}

export const wrap = (indent: number, children: unknown) => (
  <View style={{ ...row, flexWrap: 'wrap', paddingLeft: space.md * indent }}>
    {children as never}
  </View>
);

type Key = {
  altKey?: boolean;
  key: string;
  target?: { tagName?: string };
  preventDefault: () => void;
};
/** One line of a file: its words, a press that opens its acts, Alt-arrows a move, Alt-Enter Add. */
export function line(
  key: string,
  text: string,
  keys: Record<string, () => void>,
  indent: number,
  look: object = { ...buildType.note, color: ink('fg') },
) {
  return (
    <Pressable
      accessibilityRole="button"
      aria-expanded={opened.has(key)} // the web draws no accessibilityState (act.tsx)
      accessibilityState={{ expanded: opened.has(key) }}
      onPress={() => toggle(key)}
      // the row's keys, never an input's (rulings §5)
      {...({
        onKeyDown: (e: Key) => {
          const k = keys[e.key];
          if (!k || !e.altKey || /INPUT|TEXTAREA/.test(e.target?.tagName ?? '')) return;
          e.preventDefault();
          k();
        },
      } as object)}
      ref={(el) => {
        if (el && focus === key) ((el as unknown as HTMLElement).focus(), (focus = undefined));
      }}
      style={{
        paddingLeft: space.md * (indent + 1),
        minHeight: height,
        justifyContent: 'center',
      }} // mutate-skip: layout only
    >
      <Text style={look}>{text.trim().replace(/(^|\s)~$/, `$1${WORDS.unwritten}`)}</Text>
    </Pressable>
  );
}

/** A `.scene` file's lines (the Dialogue sheet), each opening to its acts. */
export function lines(file: string) {
  const s = source(file);
  if (!s) return null; // unread
  const rs = rows(s.bytes.split('\n'));
  return rs.map((r, i) => (r.text.trim() ? sceneRow(file, s, rs, i) : null));
}

/** A move's units for row `me`: rows at its depth, choices for a choice, lines for a line (shifted()). */
const units = (me: Row) => (ls: string[]) =>
  rows(ls).flatMap((r, j) =>
    r.text.trim() && r.indent === me.indent && (r.key === undefined) === (me.key === undefined)
      ? [j]
      : [],
  );

// Add items: a speaker line per role the header names (rulings §1); none: the one refused item
const adds = (rs: Row[], i: number) => {
  const roles = new Set(rs.flatMap((r) => /^(?:npc|with): (\w+)/.exec(r.text)?.slice(1) ?? []));
  return kindsAt(rs, i).flatMap((kind) =>
    (kind === 'speaker' && roles.size ? [...roles] : [undefined]).map((value) => {
      const op = { add: { after: i + 1, kind, ...(value && { value }) } };
      return [WORDS.kind(kind, value), op] as const;
    }),
  );
};

/** Line `i + 1`'s Add after (its kinds), Move up and down and Remove, checked by scene() on `s`. */
function sceneRow(file: string, s: Src, rs: Row[], i: number) {
  const n = i + 1;
  const key = `${file}:${n}`;
  const menu = `${key}:+`;
  const { press, draw } = acts(file, s, (op) => scene(s.bytes, op), units(rs[i]));
  const up: Op = { move: n, by: -1 };
  const down: Op = { move: n, by: 1 };
  const moves: [string, Op][] = [
    [WORDS.up(n), up],
    [WORDS.down(n), down],
    [WORDS.remove(n), { remove: n }],
  ];
  const open = opened.has(key);
  const depth = rs[i].indent / 2; // mutate-skip: layout only
  return (
    <View key={key}>
      {line(
        key,
        rs[i].text,
        {
          ArrowUp: press(up),
          ArrowDown: press(down),
          Enter: () => (opened.add(key), opened.add(menu), known.redraw()), // opens, never shuts (loka-hcnlh.53)
        },
        depth,
      )}
      {open &&
        wrap(depth + UNDER, [
          act(WORDS.add(n), () => toggle(menu), opened.has(menu), `add ${key}`),
          ...moves.map(draw),
        ])}
      {open && opened.has(menu) && wrap(depth + UNDER + UNDER, adds(rs, i).map(draw))}
      {open && valued(file, rs[i].text, n, depth + UNDER)}
    </View>
  );
}

/** A scene's `on` and `treatment` (registry book.edit `scene.tsx`): `treatment` shown only when the
 * scene is modal; `on` a trigger whose switch writes the whole new on when the scene is modal or a
 * dream (loka-hcnlh.153), else the form's. */
export const scenic =
  (doc: Record<string, unknown>): Block =>
  (at, path, node, value, removable) =>
    path[0] === 'on' && playsWhen(doc) && known.story
      ? trigger(at, path, value as On, doc.on_end)
      : doc.control !== 'modal' && path[0] !== 'on'
        ? null
        : block(at, path, node, value, removable);
