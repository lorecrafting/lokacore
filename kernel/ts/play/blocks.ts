// The NPC and Item cards' Combat and Schedule blocks (docs/rnd/gui-editor-design-2026-11-04.md §4.2,
// §4.3): what they write and read; the blocks draw only (mobile/app/author/build/combat.tsx, schedule.tsx).
import type { FightsReport, Section, Target } from './numbers.ts';

type Schedule = Record<string, unknown>;

/**
 * `schedule` with hour `from` moved to `to`, or why not: an hour is a whole number below the
 * calendar's `hours_per_day` (calendar.ex schedules/3; 24 when the cartridge sets none, calendar.ex
 * hours_per_day) and not one the schedule has. Integer keys read in the order of the day.
 */
export function rehour(schedule: Schedule, from: string, to: string, perDay = 24) {
  if (!/^(0|[1-9][0-9]*)$/.test(to)) return 'an hour is a whole number';
  if (Number(to) >= perDay) return `an hour is below ${perDay}`;
  if (to !== from && Object.hasOwn(schedule, to)) return `already ${to}`;
  return Object.fromEntries(Object.entries(schedule).map(([h, v]) => [h === from ? to : h, v]));
}

/** `schedule` with its first free hour sending the NPC to `room` (its own); undefined when none is free. */
export function addHour(schedule: Schedule, room: unknown, perDay = 24) {
  if (typeof room !== 'string' || !room) return undefined; // nothing invented: the author places it first
  for (let h = 0; h < perDay; h++)
    if (!Object.hasOwn(schedule, String(h))) return { ...schedule, [String(h)]: room };
}

/** An hour's `cases` with one more to fill in: before the last, which is for when none before it holds, and at its room.
 * With no last one yet, or one that depends itself, the new one is that last. */
export function addCase(cases: unknown[]): unknown[] {
  const last = cases.at(-1);
  const { room = last, when } = (last && typeof last === 'object' ? last : {}) as Schedule;
  if (!last || when) return [...cases, room ?? ''];
  return [...cases.slice(0, -1), { room, when: { op: 'all', items: [] } }, last];
}

export const NOT_TARGET = 'It has no attack, or no life at the start, and no spawn makes it.';
export const NO_TARGETS = 'Nobody in this world can be fought.';
export const NO_HOUR = 'place the NPC in a room first, or the day is full';

/** What a Combat block shows from GET /fights: why it did not run, else the targets it answered: for a weapon (`wield`)
 * everyone, its hand in each fight; for an NPC itself and the spawns that make it. */
export function fightsShown(fights: Section<FightsReport>, wield: boolean): string | Target[] {
  if ('why' in fights) return fights.why;
  const { targets } = fights.report;
  return targets.length ? targets : wield ? NO_TARGETS : NOT_TARGET;
}
