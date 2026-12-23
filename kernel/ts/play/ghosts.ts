// Build mode's ghost lines (docs/rnd/in-game-builder-mode-2026-11-19.md §4.5): what the compiled
// cartridge places in this room that the view does not draw, each with why. Pure; dev only. The
// reasons are builder chrome, placeholder words the owner replaces.
import type { DefinitionRef, GameView, Policy } from '../src/contracts.gen.ts';
import { dark as darkFor } from '../src/mechanics/light/shared.ts';
import { refString, type World } from '../src/runtime/decision.ts';
import { verdict, whereIs } from './now.ts';
import { lines, told, type Names } from './say.ts';

type Ref = { cartridge_id: string; cartridge_version: string; kind: string; key: string };
type Def = { key: string; name?: string; policy?: Policy };
/** The compiled cartridge's records a ghost reads, each keyed by its ref string. */
export type Cartridge = {
  npcs?: Record<string, Def & { room?: Ref; perception?: { discovered: Ref } }>;
  items?: Record<string, Def & { location: { in: string; room?: Ref } }>;
  rooms?: Record<string, { key: string; variants?: { when: Policy; description: string }[] }>;
  scripted_actions?: Record<string, Def & { target?: { kind: string; room?: Ref } }>;
  dialogues?: Record<string, Dialogue>;
};
type Dialogue = Def & {
  npc: Ref;
  prompt?: string;
  entry?: boolean;
  keyword?: string;
  choices?: Record<string, Next>;
};
type Next = { then?: string; then_failed?: string };
export type Ghost = {
  kind: 'npc' | 'item' | 'variant' | 'action' | 'dialogue';
  key: string; // the definition's key; a variant's is the room's
  ref: string; // the definition's ref string (a variant's, the room's)
  words: string; // the text key the line draws
  reason: string;
  when?: Policy; // what must hold for it to show (whynot.tsx judges it)
  about?: string; // the ref `when` is asked at: a dialogue's speaker
};
export const NOT_HERE = 'not here now';
export const DARK = 'too dark to see';
export const UNSEEN = 'here, but not seen';
export const NOT_OFFERED = 'not offered now';
const HEAD = { all: ['all of these', 'not all of these'], any: ['one of these', 'none of these'] };
/** A condition on one line, in the sentence's words (say.ts). */
export const inLine = (policy: Policy, names: Names) =>
  lines(policy, names)
    .map((l) => (l.pieces ? told(l.pieces) : HEAD[l.group!][l.not ? 1 : 0]))
    .join('; ');
const when = (names: Names, policy?: Policy, otherwise = NOT_HERE) =>
  policy ? `only when: ${inLine(policy, names)}` : otherwise;

type Seen = {
  seen: (ref: string) => boolean;
  offered: (key: string) => boolean;
  names: Names;
  near: (ref: string) => boolean; // in this room as the game stands, seen or not
  met: (p?: Policy) => boolean; // no condition, or one that holds now
  dark: boolean;
};
const list = <T>(r?: Record<string, T>) => Object.entries(r ?? {});

/** The ghost lines of room `here` (its key): people and items placed here the view lacks, the room's
 * variants not in force, the detail actions here the view does not offer, and the ways into talk
 * with someone drawn who offers none. `ids` is the game's entity id per ref string, `names` a definition's written name,
 * `world` the game as it stands: without it, who is here but unseen reads as not here. */
export function ghosts(
  view: GameView,
  cartridge: Cartridge,
  here: string,
  ids: Readonly<Record<string, string>>,
  names: Names = () => undefined,
  world?: World,
): Ghost[] {
  // A talk is offered on its person, a detail action on its notice, the rest on the place.
  const notices = [
    ...(view.notices ?? []),
    ...(view.notice_boards ?? []).flatMap((b) => b.notices),
  ];
  const keys = new Set<string>(
    [view.actions, ...[...view.entities, ...notices].map((o) => o.actions ?? [])]
      .flat()
      .map((a) => a.action_key),
  );
  const at: Seen = {
    seen: (ref) => view.entities.some((e) => e.id === ids[ref]),
    offered: (key) => keys.has(key),
    names,
    near: (ref) => {
      const is = world && whereIs(world, ref);
      return typeof is === 'object' && 'room' in is && is.room.endsWith(`/${here}`);
    },
    met: (p) => !p || (!!world && verdict(world, p) === true),
    dark: !!world && darkFor(world, world.character),
  };
  const shown = view.place.description.key;
  return [
    ...placed(cartridge, here, at),
    ...variants(cartridge, here, shown, names),
    ...unoffered(cartridge, here, at),
  ];
}

function placed(c: Cartridge, here: string, { seen, names, near, met, dark }: Seen): Ghost[] {
  const missing = (ref: string) => {
    if (!near(ref)) return { reason: NOT_HERE };
    return { reason: dark ? DARK : UNSEEN };
  };
  const people = list(c.npcs)
    .filter(([ref, n]) => n.room?.key === here && !seen(ref))
    .map(([ref, n]): Ghost => {
      const fact = n.perception?.discovered as DefinitionRef | undefined;
      const gate: Policy | undefined = fact && { op: 'fact_compare', fact, equals: true };
      const why =
        gate && !met(gate)
          ? { reason: `hidden until ${inLine(gate, names)}`, when: gate }
          : missing(ref);
      return { kind: 'npc', key: n.key, ref, words: n.name ?? n.key, ...why };
    });
  const things = list(c.items)
    .filter(([ref, i]) => i.location.in === 'room' && i.location.room?.key === here && !seen(ref))
    .map(([ref, i]): Ghost => ({
      kind: 'item',
      key: i.key,
      ref,
      words: i.name ?? i.key,
      ...missing(ref),
    }));
  return [...people, ...things];
}

/** The room's variants whose words are not the ones drawn: none of them is in force. */
const variants = (c: Cartridge, here: string, shown: string, names: Names) =>
  list(c.rooms)
    .filter(([, r]) => r.key === here)
    .flatMap(([ref, r]) =>
      (r.variants ?? [])
        .filter((v) => v.description !== shown)
        .map((v): Ghost => ({
          kind: 'variant',
          key: here,
          ref,
          words: v.description,
          reason: when(names, v.when),
          when: v.when,
        })),
    );

function unoffered(c: Cartridge, here: string, { seen, offered, names, met, dark }: Seen): Ghost[] {
  const actions = list(c.scripted_actions)
    .filter(
      ([, a]) => a.target?.kind === 'detail' && a.target.room?.key === here && !offered(a.key),
    )
    .map(([ref, a]): Ghost => ({
      kind: 'action',
      key: a.key,
      ref,
      words: a.name ?? a.key,
      ...(dark && met(a.policy)
        ? { reason: DARK }
        : { reason: when(names, a.policy, NOT_OFFERED), ...(a.policy && { when: a.policy }) }),
    }));
  // A drawn speaker offers one talk, and only a way in, as the kernel's `entries` and `talks` (selection.ts):
  // never a keyword one (G9) or `entry: false`; an `entry: true` one, else one no answer leads to.
  // ponytail: the kernel's hub fallback (a speaker whose dialogues all lead to each other) is not mirrored.
  const all = list(c.dialogues);
  const named = new Set(
    all.flatMap(([, d]) => Object.values(d.choices ?? {}).flatMap((x) => [x.then, x.then_failed])),
  );
  const speaker = (d: Dialogue) => refString(d.npc as DefinitionRef);
  const talking = new Set(all.filter(([, d]) => offered(d.key)).map(([, d]) => speaker(d)));
  const marked = new Set(all.filter(([, d]) => d.entry).map(([, d]) => speaker(d)));
  const way = (d: Dialogue) =>
    !d.keyword && d.entry !== false && (d.entry || (!marked.has(speaker(d)) && !named.has(d.key)));
  const talks = all
    .filter(([, d]) => seen(speaker(d)) && !talking.has(speaker(d)) && way(d))
    .map(([ref, d]): Ghost => ({
      kind: 'dialogue',
      key: d.key,
      ref,
      words: d.name ?? d.prompt ?? d.key,
      reason: when(names, d.policy, NOT_OFFERED),
      ...(d.policy && { when: d.policy }),
      about: speaker(d),
    }));
  return [...actions, ...talks];
}
