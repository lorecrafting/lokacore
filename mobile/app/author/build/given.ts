// The game Build reads, handed in per game (seeas.tsx's seeWith): seeas.tsx's ghosts and Preview as, and
// field.tsx's room lines. Apart from seeas.tsx so field.tsx reads it without the sheets seeas.tsx draws.
import type { GameView } from '../../../packages/game-view/session.ts';
import type { Cartridge } from '../../../../kernel/ts/play/ghosts.ts';
import { refString, type DefinitionRef, type World } from '../../../../kernel/ts/play/now.ts';
import REGISTRY from '../../../../protocol/capability_registry.json' with { type: 'json' };
import type { Cheat } from '../cheat.ts';
import type { Obj } from './formwrite.ts';
import { overlay } from '../live.ts';
import { unwritten } from '../prose_rules.ts';

/** The game and compiled cartridge a ghost reads; panel.tsx hands them in per game. */
export type Game = {
  game: {
    view: () => { view: GameView };
    text: (key: string) => string | undefined;
    entityIds: () => Readonly<Record<string, string>>;
    world?: () => World; // none for a test's
  };
  canon: () => Cartridge;
  here: () => string | undefined; // the Book's room key
  cheat?: (cheat: Cheat) => string; // why it was refused, '' when it was not
  advance?: (minutes: number) => string; // as `cheat`
};
export let given: Game | undefined;
export const give = (game: Game) => void (given = game);
/** The fact that says spell `ref` is learned; none for any other thing. */
export const learnedBy = (ref: string) => {
  const c = given?.canon?.() as { scripted_actions?: Record<string, Obj> } | undefined;
  return (c?.scripted_actions?.[ref]?.target as { learned?: DefinitionRef } | undefined)?.learned;
};
/** A key's words as the Book draws them: a live edit's, else the game's. */
export const said = (key: string) => overlay[key] ?? given?.game.text(key) ?? key;

/** The reference of what entity `id` is made from, a spawned one's too; '' for what no file defines. */
export function madeOf(id: string) {
  const made = given?.game.world?.().state.created?.[id]?.definition;
  if (made) return refString(made);
  return Object.entries(given?.game.entityIds() ?? {}).find(([, of]) => of === id)?.[0] ?? '';
}
type Line = {
  room?: { key: string }; // where a person starts
  room_line?: string;
  room_line_variants?: { room?: { key: string }; when?: unknown; description: string }[];
};
const lineOf = (id: string): Line | undefined => {
  const c = given?.canon() as { [k in 'npcs' | 'items']?: Record<string, Line> } | undefined;
  return c?.npcs?.[madeOf(id)] ?? c?.items?.[madeOf(id)];
};
/** Whether entity `id` is a person away from where they start, by a schedule or a rule; a spawned one starts anywhere. */
const away = (id: string) =>
  !!lineOf(id)?.room &&
  lineOf(id)!.room!.key !== given!.here() &&
  !given!.game.world?.().state.created?.[id];
/** Whether entity `id` has lines for a room or a condition, its template's too. */
export const hasLines = (id: string) => !!lineOf(id)?.room_line_variants?.length;
/** The line of its own entity `id` has in the room here, its key and words: the one the page shows, else the one written for
 * this room, else, where it starts, its plain one; none for a person who has none here yet, or for one the files give none. */
export function roomLine(id: string) {
  const e = given?.game.view().view?.entities?.find((o) => o.id === id);
  const d = lineOf(id);
  const here = d?.room_line_variants?.find((v) => v.room?.key === given!.here() && !v.when);
  const key = e?.room_line ?? here?.description ?? (away(id) ? undefined : d?.room_line);
  return key ? { key, words: said(key) } : undefined;
}

/** What is heard but for the blank lines a room does without: `~` there means it only says who is here (loka-a3juf). */
export function needed<M extends { placeholders?: Record<string, string> }>(m: M): M {
  const { npcs, items } = (given?.canon?.() ?? {}) as Record<string, Record<string, Line>>;
  const free = new Set(
    Object.values({ ...npcs, ...items }).flatMap((e) => [
      e.room_line,
      ...(e.room_line_variants ?? []).map((v) => v.description),
    ]),
  );
  const left = Object.entries(m.placeholders ?? {}).filter(
    ([key]) => !free.has(key) || !unwritten(said(key)), // one with some of its words written is still to write
  );
  return { ...m, placeholders: Object.fromEntries(left) };
}

type Built = {
  quests?: Record<string, { exchange?: Obj; patrol?: Obj }>;
  npcs?: Record<string, { resource_starts?: Obj; attack?: unknown; room?: unknown }>;
  items?: Record<string, { location?: { npc?: unknown }; fuel?: Obj }>;
  resources?: Record<string, { gain?: number; regen?: unknown }>;
  actions?: Obj; // those a command runs; the others are its scripted_actions
};
/** The key of a thing named by its key, its whole reference, or a reference object (the build's own). */
export const refKey = (of: unknown) =>
  typeof of === 'string'
    ? of.slice(of.lastIndexOf('/') + 1)
    : (of as { key?: string } | undefined)?.key;
const short = new WeakMap<object, Built>();
/** The last build's people, items, quests, pools and commands, each by its key: the build itself has them by their whole reference. */
export function world(): Built {
  const c = given?.canon?.() as Built | undefined;
  if (!c) return {};
  const keyed = (all: object = {}) => Object.fromEntries(Object.entries(all).map(([k, v]) => [refKey(k)!, v])); // prettier-ignore
  if (!short.has(c))
    short.set(c, { npcs: keyed(c.npcs), items: keyed(c.items), quests: keyed(c.quests), resources: keyed(c.resources), actions: keyed(c.actions) }); // prettier-ignore
  return short.get(c)!;
}
type Clock = {
  manifest: { time_policy?: unknown };
  lock: { capabilities?: object };
  actions?: Record<string, { command?: string }>;
  scripted_actions?: Record<string, { duration?: number }>;
};
const clock = () => given?.canon?.() as Clock | undefined;
/** Whether the game has built-in action `command`: a module of its own that is on. */
export const hasCommand = (command: string, c = clock()) =>
  !c || REGISTRY.some((r) => (r.commands as string[] | undefined)?.includes(command) && Object.hasOwn(c.lock.capabilities ?? {}, r.key)); // prettier-ignore
/** Whether an action takes time of its own or is the game's wait, which the compiler refuses beside a clock. */
export const timed = (c = clock()) =>
  Object.values(c?.scripted_actions ?? {}).some((a) => a.duration !== undefined) ||
  Object.values(c?.actions ?? {}).some((a) => a.command === 'wait');
/** What fights and a spawn change where the player can wait (kernel actions.ts): they start the world's clock (starters.ex). */
export const waitGoes = (c = clock()) =>
  c && !c.manifest.time_policy && Object.hasOwn(c.lock.capabilities ?? {}, 'schedule') && !timed(c)
    ? 'Time then passes by itself, and the player can no longer wait.'
    : undefined;
/** The quests that have someone patrol. */
export const patrols = () => Object.entries(world().quests ?? {}).filter(([, q]) => q.patrol);
/** The pools person `npc` has: what a lesson may be paid in (skills.ex `funded?`). */
export const pays = (npc: unknown) => Object.keys(world().npcs?.[refKey(npc) ?? '']?.resource_starts ?? {}); // prettier-ignore
/** Those that do not refill: what a way to travel or a service may be (transports.ex `funded?`, services.ex `finite?`). */
export const fared = (npc: unknown) =>
  pays(npc).filter((k) => !world().resources?.[k]?.gain && !world().resources?.[k]?.regen);
/** Detail `key` of `room` in the words the player has for it, no `the` before them: its title, else its link in the room's
 * description. */
export function detailSaid({ room, key }: { room?: string; key?: string }) {
  type Told = { title?: string; transport?: { title?: string } };
  type Rooms = Record<string, { description?: string; details?: Record<string, Told> }>;
  const rooms = (given?.canon() as { rooms?: Rooms } | undefined)?.rooms ?? {};
  const r = Object.entries(rooms).find(([ref]) => ref.endsWith(`/${room}`))?.[1];
  const d = r?.details?.[String(key)];
  const read = (k?: string) => (k ? said(k) : '~');
  const title = read(d?.title ?? d?.transport?.title);
  const links = [...read(r?.description).matchAll(/\[([^\]]+)\]\(([^)]*)\)/g)];
  const words = unwritten(title) ? links.find((m) => m[2] === key)?.[1] : title;
  return (words ?? String(key ?? '…').replaceAll('_', ' ')).replace(/^(the|an?) /i, '');
}
