// What a spawn (a population plan) may be, as lib/loka/content/population.ex checks it, said before the write: the rooms
// its members may walk between, who may be spawned, and its numbers. Drawn by mobile/app/author/build/spawn.tsx.
import type { MapRoom } from './map.ts';
import { BACK } from './mapedit.ts';

type Obj = Record<string, unknown>;
/** A room next to another: `why` its spawn may not walk there, a door between or no way straight back; none when it may. */
export type Beside = { key: string; why?: 'door' | 'way' };

/** The rooms an exit of `key` leads to (population.ex `reciprocal?`): one with a way that serves is open, whatever else joins them. */
export function beside(rooms: MapRoom[], key: string): Beside[] {
  const from = rooms.find((r) => r.key === key);
  const found = new Map<string, Beside['why']>();
  for (const e of from?.exits ?? []) {
    const to = rooms.find((r) => r.key === e.to);
    if (!to || to === from || (found.has(e.to) && !found.get(e.to))) continue;
    const back = to.exits.find((x) => x.dir === BACK[e.dir] && x.to === key);
    found.set(e.to, !back ? 'way' : e.barrier || back.barrier ? 'door' : undefined);
  }
  return [...found].map(([k, why]) => (why ? { key: k, why } : { key: k }));
}
/** The rooms a spawn at home in `key` may walk to. */
export const open = (rooms: MapRoom[], key: string) =>
  beside(rooms, key).flatMap((b) => (b.why ? [] : [b.key]));

/** Whether compiled person `npc` may be spawned (population.ex `members_valid?`). */
export const spawnable = (npc: Obj | undefined) => !!(npc?.spawn_template && npc.hp && npc.attack);

/** Where compiled item `i` starts: `template`, in no place, copied for each; else `room`, `npc` or `item`. */
export const startsIn = (i: Obj | undefined) => (i?.location as Obj | undefined)?.in;
const free = (i: Obj) => ['template', 'room'].includes(String(startsIn(i)));
/** Whether item `i` may be a template: not worn, locked, lit or filled, nor of a set size. */
const plain = (i: Obj) =>
  free(i) && [i.capacity, i.slot, i.barrier, i.vessel, i.fuel].every((v) => v == null);
/** Whether each of a spawn may carry item `i`, once a template: one that holds nothing. */
export const carried = (i: Obj) => plain(i) && i.container == null;
/** Whether it may leave item `i` behind, once a template: one that holds whatever it carried. */
export const remains = (i: Obj) => plain(i) && i.container === true;

/** The words plan `p` lacks for fleeing between `pair`, its rooms (population.ex `area_directions`), each unwritten: a pack
 * and one that flees at sight have words for every way between the two. */
export function fleeing(rooms: MapRoom[], p: Obj, pair: string[]) {
  const ways = pair.flatMap((key) =>
    (rooms.find((r) => r.key === key)?.exits ?? []).flatMap((e) =>
      pair.includes(e.to) ? [e.dir] : [],
    ),
  );
  const pack = (p.pack as Obj | undefined)?.narration as Obj | undefined;
  const told: [path: string[], words: unknown][] = [
    [['pack', 'narration', 'enemy_fled'], pack?.enemy_fled],
    [['sight', 'narration'], (p.sight as Obj | undefined)?.narration],
  ];
  return told.flatMap(([path, words]) =>
    words
      ? [...new Set(ways)]
          .filter((d) => !Object.hasOwn(words, d))
          .map((d) => ({ path: [...path, d], value: { prose: '~' } }))
      : [],
  );
}

type Clock = { units_per_hour?: number; hours_per_day?: number } | undefined;
/** Each rule of a plan's own fields, and whether plan `p` breaks it; a number not there breaks none. */
const RULES: [why: string, broken: (p: Record<string, number>, c: Clock) => boolean][] = [
  ['Always kept alive does not go with a chance: remove one first', (p) => p.floor !== undefined && p.chance !== undefined], // prettier-ignore
  ['One that picks things up carries nothing else', (p) => p.item !== undefined && p.scavenge !== undefined], // prettier-ignore
  ['Alive by night is at most the most alive', (p) => p.night_target! > p.cap!],
  ['Alive by day is at most alive by night', (p) => p.day_target! > p.night_target!],
  ['Always kept alive is at most alive by day', (p) => p.floor! > p.day_target!],
  ['Night ends at an earlier hour than it begins', (p) => p.night_end! >= p.night_start!],
  ['Night begins within the day', (p, c) => p.night_start! >= (c?.hours_per_day ?? Infinity)],
  ['They move once every whole number of hours', (p, c) => p.wander_interval! % (c?.units_per_hour ?? 1) > 0], // prettier-ignore
  ['Respawn time is at least the time between moves', (p) => p.wander_interval! > p.replacement_delay!], // prettier-ignore
];
/** Why the plan `after` a write would not compile by those; undefined when it would, when the write did not break it, or for
 * a template, which is never checked. */
export function refusePlan(was: Obj, after: Obj, c: Clock): string | undefined {
  if (after.abstract === true) return undefined;
  const broken = (p: Obj) => RULES.filter(([, is]) => is(p as Record<string, number>, c));
  const before = broken(was);
  return broken(after).find((r) => !before.includes(r))?.[0];
}
