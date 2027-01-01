// size: allow 320, the strip's and Checks' words and the Hold, pure, for one test file
// Build mode's state and auto-hold (docs/system/book-ui.md#author-mode; ruling 7 of
// docs/design/prose-in-the-book-rulings.md). Pure: the storage and the hold requests are passed in.
import type { ReactNode } from 'react';
import { buildType, color, size } from '../../book/tokens.ts';
import type { Message } from '../live.ts';
import { steps } from '../../../../kernel/ts/play/card.ts';
import { named, type Step } from '../place.ts';

/** The Book's current palette, night included: page.ts sets `--loka-<role>` from
 * `paletteNear(pagePaper(...))` after every Book render; light until it first has. */
export const ink = (role: keyof typeof color.light) => `var(--loka-${role}, ${color.light[role]})`;
// here, not in roomedit.tsx: form.tsx spreads it while loading, inside the roomedit -> room -> thing -> world -> form import cycle
export const inRow = { ...buildType.note, color: ink('fg'), paddingHorizontal: 0 }; // mutate-skip: layout; a row already pads its edges
/** A control's height: a touch target, or a line and its air under a mouse on a wide window (Build.tsx sets it). */
export const ROW = `var(--loka-row, ${size.touch}px)` as never;
/** Sheet kinds by the id's head (`room:cellar` is `room` with `cellar`); `back`, the id Back shows in this sheet's place, not
 * closing it (the Flow walk's trail); `file`, the source file its foot names; `bleeds`, a body that fills the pane to its edges and
 * `controls` beside its title (the Map). Outside the import cycle, as room.tsx and thing.tsx write into it while they load (loka-sfmwc). */
export const sheets: Record<
  string,
  {
    title: (arg: string) => string;
    body: (arg: string) => ReactNode;
    back?: (arg: string) => string | undefined;
    file?: (arg: string) => string | undefined;
    bleeds?: true;
    controls?: () => ReactNode;
    heads?: (arg: string) => boolean; // its body draws its title, to be changed there: the frame's is only heard
  }
> = {};
/** Where the builder state is kept, beside the place (`loka-place`), so a reload restores it. */
export const BUILD = 'loka-build';
/** The strip's places, each a tab, one open at a time. */
export const PLACES = ['contents', 'map', 'checks'];
export const TOOLS = ['add', 'play']; // used with the game's page in sight
/** Whether sheet `id` is a page of its own, which on a wide window stands in the Book's place, not beside it. */
export const isPage = (id?: string) => !!id && ![...PLACES, ...TOOLS].includes(id);
/** On a wide window, of the open sheets `ids`: the page over the Book's, and the list or tool beside them. */
export const laid = (ids: string[]) => ({
  over: TOOLS.includes(ids.at(-1)!) ? undefined : ids.findLast(isPage), // a place opened on a phone has it under
  beside: ids.findLast((id) => !isPage(id)),
});
/** Shuts the pages over the Book's: what stands beside it stays. */
export const uncovered = ({ sheets = [], ...b }: Builder): Builder => {
  const rest = sheets.filter((id) => !isPage(id));
  return kept(rest.length ? { ...b, sheets: rest } : b);
};
/** Build on or off, and the open sheets (bottom first, ids like `checks` or `room:<key>`), open only in Build.
 * `at`: how far each is scrolled, a place's kept while it is shut.
 * `room`: the room of the last write, which Start in this room goes back to. */
export type Builder = {
  on: boolean;
  sheets?: string[];
  at?: Record<string, number>;
  room?: string;
};
/** At most four sheets stack; a fifth replaces the top (design §5). */
const STACK = 4;
type Store = Pick<Storage, 'getItem' | 'setItem'>;

export function restored(store: Store): Builder {
  try {
    const b = JSON.parse(store.getItem(BUILD) ?? 'null') as Partial<Builder> | null;
    const room = typeof b?.room === 'string' ? { room: b.room } : {};
    if (b?.on !== true) return { on: false, ...room };
    const sheets = (Array.isArray(b.sheets) ? b.sheets : [])
      .filter((id) => typeof id === 'string')
      .slice(-STACK)
      .filter((id, i, all) => !i || i === all.length - 1 || !PLACES.includes(id));
    const at = Object.entries(b.at ?? {}).filter(([, y]) => typeof y === 'number');
    return kept({
      on: true,
      ...(sheets.length && { sheets }),
      ...(at.length && { at: Object.fromEntries(at) }),
      ...room,
    });
  } catch {
    return { on: false }; // a stale or hand-edited value is forgotten, not fatal to the Book
  }
}
/** Kept where it can be: storage missing, refused or full is no refusal of the write that landed before it. */
export const stores = (key: string, value: string, store?: Store) => {
  try {
    (store ?? localStorage).setItem(key, value);
  } catch {}
};
/** Saved on every change: the reload a compile brings is abrupt, with no unload to save on. */
export const keep = (store: Store, b: Builder) => stores(BUILD, JSON.stringify(b), store);
/** `b` with the scroll of nothing but its sheets and the places. */
function kept({ at, ...b }: Builder): Builder {
  const held = Object.entries(at ?? {}).filter(([id]) =>
    [...(b.sheets ?? []), ...PLACES].includes(id),
  );
  return held.length ? { ...b, at: Object.fromEntries(held) } : b;
}
/** Leaving Build closes every sheet. */
export const toggled = ({ on, room }: Builder): Builder => ({
  on: !on,
  ...(room && { room }),
});
const popped = (b: Builder, id: string, s = b.sheets!) => kept({ ...b, sheets: s.slice(0, s.indexOf(id) + 1) }); // prettier-ignore
/** `id` on top, scrolled to its start; already lower, the stack pops back to it as it was left; on top, nothing changes. A
 * place shuts no page: it stands over them, or on a `wide` window under; a tool or place goes. A full stack loses its top. */
export function opened(b: Builder, id: string, wide = false): Builder {
  const s = b.sheets ?? [];
  if (s.at(-1) === id) return b;
  if (PLACES.includes(id)) {
    const pages = s.filter(isPage).slice(1 - STACK);
    return kept({ ...b, sheets: wide ? [id, ...pages] : [...pages, id] });
  }
  if (s.includes(id)) return popped(b, id);
  const under = s.length < STACK ? s : s.slice(0, -1);
  return { ...kept({ ...b, sheets: under }), sheets: [...under, id] }; // none of a closed one's scroll
}
/** The top sheet becomes `id` (a jump; a step of the Flow walk): the stack does not grow; one lower pops, as `opened`. */
export function swapped(b: Builder, id: string): Builder {
  const s = b.sheets ?? [];
  if (s.at(-1) === id) return b;
  return s.includes(id) ? popped(b, id) : opened({ ...b, sheets: s.slice(0, -1) }, id);
}
/** Close: every sheet closes, back to the page. */
export const cleared = ({ sheets: _, ...b }: Builder): Builder => kept(b);
/** Back: the top sheet (or sheet `id`) closes, the one under it shows again where it was left. */
export function closed({ sheets, ...b }: Builder, id?: string): Builder {
  const rest = (id ? sheets?.filter((x) => x !== id) : sheets?.slice(0, -1)) ?? [];
  return kept(rest.length ? { ...b, sheets: rest } : b);
}

/** A replay step in words (audit F12.3): `go to <room>`, `talk to <name>` (an action that is a
 * dialogue, per `talks`), else the action's words and its targets, each ref by `name`. */
export function said(
  step: Step | undefined,
  name: (ref: string) => string,
  talks: (key: string) => boolean,
) {
  const intent = step && 'intent' in step ? step.intent : undefined;
  if (!intent?.input || !Array.isArray(intent.target_ids)) return named(step);
  const { action_key: key, target_ids: ids, input } = intent;
  // a go-to-room cheat's room is place.ts cheatIntent's DefinitionRef, not a ref string
  const room = input.room as { cartridge_id: string; cartridge_version: string; key: string };
  if (key === 'dev_go_to_room' && room?.key)
    return `go to ${name(`${room.cartridge_id}@${room.cartridge_version}:room/${room.key}`)}`;
  if (talks(key) && ids.length) return `talk to ${ids.map(name).join(', ')}`;
  return [
    key.replaceAll('_', ' '),
    ...ids.map(name),
    ...(input.direction ? [input.direction] : []),
  ].join(' ');
}
/** The strip's notice for a replay refused at step index `at`, the step in `say`'s words. */
export const refusal = (steps: Step[], at: number, say = named) =>
  `Couldn't keep your place: step ${at + 1}${say(steps[at]) ? `, ${say(steps[at])},` : ''} was refused.`;

type Diagnostic = {
  rel?: string | null;
  path?: string;
  words?: string;
  value?: string;
  severity?: string;
}; // card.ts
/** A Checks row: what it says, and the line it goes to (a text key, else a source file). */
export type Check = {
  label: string;
  key?: string;
  file?: string;
  at?: (string | number)[];
  unwritten?: true;
}; // at: the field in file
/** A refusal in builder words (audit F12.1, F8.2): never a schema path, a cartridge-qualified ref or a
 * `.json` name. ponytail: the compiler's words are cleaned here, `mix loka.compile` keeps them whole. */
const plain = (words = '') =>
  words
    .replace(/\s*[^.]*\bschemas\/\S*/g, '')
    .replace(/\b[\w-]+@[\d.]+:/g, '')
    .replace(/\.json\b/g, '');
/** The field at fault as the sheets' breadcrumb (`offers › 1 › items`), counting from 1, and the key
 * it holds; a cartridge-wide refusal keeps its path as the compiler gives it. */
const field = (d: Diagnostic) =>
  !d.rel
    ? d.path
    : [
        steps(d.path ?? '', d.rel)
          ?.map((s) => (typeof s === 'number' ? s + 1 : s))
          .join(' › ') ?? d.path,
        d.value && `\`${d.value}\``,
      ]
        .filter(Boolean)
        .join(' ');
/** The Checks tab's rows from the pushed message: the compile's refusals, then the lines it did not
 * take (unconfirmed), then the unwritten ones; `thing` and `line` name a file and a text key. Ruling 9: an unwritten line is never shown as `~`. */
export function checks(
  m: Pick<Message, 'diagnostics' | 'unconfirmed' | 'placeholders'>,
  thing = (file: string) => file.replace(/\.json$/, ''),
  line = (key: string) => key,
): Check[] {
  return [
    ...((m.diagnostics ?? []) as Diagnostic[]).map((d) => {
      const at = d.rel ? steps(d.path ?? '', d.rel) : undefined; // none: not a field under the file
      return {
        label: [d.rel ? thing(d.rel) : 'world', field(d), plain(d.words)]
          .filter(Boolean)
          .join(': '),
        ...(d.rel && { file: d.rel }),
        ...(at?.length && { at }),
      };
    }),
    ...(m.unconfirmed ?? []).map(({ key }) => ({ label: `${line(key)}: not confirmed`, key })),
    ...Object.keys(m.placeholders ?? {}).map((key) => ({
      label: `${line(key)}: unwritten`,
      key,
      unwritten: true as const,
    })),
  ];
}
/** An error stands (a warning compiles; the badge counts both): play keeps the last good build. */
export const standing = (m: Pick<Message, 'diagnostics'>) =>
  !!(m.diagnostics as Diagnostic[] | undefined)?.some((d) => d.severity !== 'warning'); // a warning compiles
/** How many errors, or `warns`, the compile told of. */
const ofKind = (m: Pick<Message, 'diagnostics'>, warns: boolean) =>
  ((m.diagnostics ?? []) as Diagnostic[]).filter((d) => (d.severity === 'warning') === warns)
    .length;
/** The strip says play keeps the last good build only when one exists. */
export const playsLastGood = (m: Pick<Message, 'diagnostics' | 'kept'>) => standing(m) && !!m.kept;
/** The strip's badge: each kind's count, as ruling 9 counts (`12 unwritten`, never `~ 12`), then
 * `M here`, the unwritten keys among the page's `drawn` ones (loka-hcnlh.147); first the `unsaved` lines. */
export function badge(
  m: Pick<Message, 'diagnostics' | 'unconfirmed' | 'placeholders'>,
  drawn = new Set<string>(),
  unsaved = 0,
  mends = 0, // what the reports find worth a look (checks.tsx)
) {
  const unwritten = Object.keys(m.placeholders ?? {});
  const told = m.diagnostics ?? [];
  const mild = (told as Diagnostic[]).filter((d) => d.severity === 'warning').length;
  const counts: [number, string][] = [
    [unsaved, 'not saved'],
    [told.length - mild, 'refused'],
    [mild + mends, 'to look at'],
    [m.unconfirmed?.length ?? 0, 'not confirmed'],
    [unwritten.length, 'unwritten'],
    [unwritten.filter((k) => drawn.has(k)).length, 'here'],
  ];
  return ['Checks', ...counts.filter(([n]) => n > 0).map(([n, w]) => `${n} ${w}`)].join(' · ');
}
/** The strip's Checks chip (audit F2.4): one count, not saved, refused, worth a look, not confirmed and unwritten together
 * (`here` is among the unwritten); the kinds are the Checks sheet's title, `badge`. */
export function count(
  m: Pick<Message, 'diagnostics' | 'unconfirmed' | 'placeholders'>,
  unsaved = 0,
  mends = 0,
) {
  const n =
    unsaved +
    mends +
    (m.diagnostics?.length ?? 0) +
    (m.unconfirmed?.length ?? 0) +
    Object.keys(m.placeholders ?? {}).length;
  return n ? `Checks ${n}` : 'Checks';
}

/** Ruling 7: a box holds compiles from its first typed letter until it is left (hold.ts calls `focus` and `commit`), through
 * the server's Hold (POST /__author/hold). It releases only a Hold it took: another page's stays. A
 * commit releases on `later`, so one typed in by then keeps the Hold. */
// size: allow 55, one closure over the Hold's state: who took it and who still needs it
export function autoHold(
  post: (on: boolean) => unknown,
  beacon: () => void,
  later: (f: () => void) => void,
) {
  let held = false; // as the stream last said
  let mine = false;
  let focused = false;
  let writing = false; // a gesture's writes: a compile between two reloads the page and cuts the rest
  let pinned = false; // the palette's Hold
  const take = () => ((mine = true), post(true));
  let owed = 0; // releases asked, not yet answered
  const drop = () => {
    if (!mine || focused || writing || pinned) return;
    mine = false;
    owed++;
    void Promise.resolve(post(false)).then(() => owed--);
  };
  return {
    heard(now?: boolean) {
      if (held && !now) mine = pinned = false; // released, by anyone; a message before ours lands keeps `mine`
      held = !!now;
      if (!held && (focused || writing) && !mine) take(); // another page let go while a field is still open
    },
    focus() {
      focused = true;
      if (!held && !mine) take();
    },
    commit() {
      focused = false;
      later(drop); // a pinned Hold outlives the field
    },
    /** One gesture's writes, from before the first to after the last. */
    write(on: boolean) {
      writing = on;
      if (!on) later(drop);
      else if (!held && !mine) take();
    },
    /** The palette's Hold: takes a free Hold, keeps a field's past its commit, never drops another page's. */
    toggle() {
      pinned = !pinned;
      if (pinned && !held && !mine) take();
      else if (!pinned) drop();
    },
    /** Leaving this page's box brings no update: the palette's Hold, or another page's (not while our own release is on its way). */
    paused: () => pinned || (held && !mine && !owed),
    /** No compile comes: asked for, or as the stream last said. */
    on: () => held || mine,
    /** pagehide: a request in flight or queued is cut off, so the release goes as a beacon: a Hold no page
     * releases parks every later compile */
    leave() {
      if (mine || owed) beacon();
    },
  };
}
