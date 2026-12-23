// The next day in the player's room if they only wait there (docs/design/build-open-page.md, Day forecast; slice 16):
// the engine plays it on worlds of its own, an hour at a time, so chance, rules and doors fall as they would, and what the
// player would see is compared from one hour to the next. The game is not touched: a step returns a new world.
import { fillSlots } from '../../../mobile/packages/game-view/line_words.ts';
import type { Command, GameView, Text } from '../src/contracts.gen.ts';
import { elapsedCommandId, id } from '../src/foundation/id_source.ts';
import { units } from '../src/mechanics/calendar.ts';
import type { World } from '../src/runtime/decision.ts';
import { gameView, step, stepElapsed } from '../src/runtime/world.ts';
import { spoken } from './spoken.ts';
import { say } from './text.ts';

/** What changes. `ref` is whose it is, `text` a text key of the words, `room` the ref of the room they left for; one who
 * `hides` is still there and no longer seen (it got dark, say), one who `shows` was there before. */
export type Change =
  | {
      kind: 'comes' | 'goes' | 'hides' | 'shows';
      ref?: string;
      text: string;
      count: number;
      room?: string;
    }
  | { kind: 'reads' | 'told'; words: string }
  | { kind: 'cue'; sense: string; words: string }
  | { kind: 'exit'; direction: string; now: string }
  | { kind: 'sky'; words: string[] };
export type Hour = { hour: number; until: number; changes: Change[] }; // `until`: the clock then
/** Why it ends before the day does: a fight, the player moved, or the game would not let them wait. */
export type Forecast = {
  hours: Hour[];
  ends?: { hour: number; why: 'fight' | 'moved' | 'refused' };
};

/** The minutes from now to the next hour, or to `until` if that is sooner: a day is played, and advanced, hour by hour,
 * as rules on the hour run once in whatever is passed at a time. 0 once there. */
export function minutesOn(w: World, until: number) {
  const { hour } = units(w.cartridge);
  const next = (Math.floor(w.state.clock / hour) + 1) * hour;
  return Math.max(0, Math.ceil((Math.min(next, until) - w.state.clock) / 60));
}

const RUN = id('loka-day', 'run', 0);
/** `w` with time passed to `until`, or a wait where the world has no clock of its own. ponytail: the host stops at each job
 * on the way; one step said the same in every room of every sample world, but for the
 * order of two lines told in one hour. Stop too if an hour's jobs outgrow a step. */
function passed(w: World, until: number) {
  const [world_context_id, actor_id, from] = [w.context, w.character, w.state.clock];
  if (!w.cartridge.manifest.time_policy) {
    const payload = { type: 'wait', actor_id, until };
    return step(
      w,
      { id: id('loka-day', 'wait', from), world_context_id, payload } as Command,
      from,
    );
  }
  const payload = { type: 'elapsed', actor_id, run_id: RUN, from, until };
  const cid = elapsedCommandId(RUN, w.context, from, until);
  return stepElapsed(w, { id: cid, world_context_id, payload } as Command, from);
}
/** A line in the words the player reads. */
const worded = (w: World, t: Text) =>
  fillSlots(spoken(w.cartridge, t, w), t.bindings, (v) => say(w.cartridge, String(v)));

const refAt = (ids: Readonly<Record<string, string>>, of: string | undefined) =>
  Object.keys(ids).find((r) => ids[r] === of);
/** The ref of whoever `entity` is; one of a spawn is born in play, so is its person's by the kind and key it was copied from. */
function refOf(w: World, entity: string) {
  const e = w.entities[entity];
  const own = refAt(w.entityIds, entity);
  if (own || !e) return own;
  const all = (e.kind === 'npc' ? w.cartridge.npcs : w.cartridge.items) ?? {};
  return Object.keys(all).find((r) => r.endsWith(`:${e.kind}/${e.key}`));
}
type Seen = GameView['entities'][number];
/** Those of `some` that `others` lack, those with the same words and still, or already, in the room or not, together. */
function lacking(some: readonly Seen[], others: readonly Seen[], w: World, place: string) {
  const by = new Map<string, { here: boolean; es: Seen[] }>();
  for (const e of some.filter((x) => !others.some((o) => o.id === x.id))) {
    const here = w.state.containers[e.id] === place;
    const key = `${here} ${e.name}`;
    by.set(key, { here, es: [...(by.get(key)?.es ?? []), e] });
  }
  return [...by.values()];
}
const plain = (s: string) => s.replaceAll('_', ' ');
const sky = (v: GameView) => {
  const s = v.calendar_status;
  const named = [s?.solar, s?.weather, s?.season, s?.lunar && `${s.lunar} moon`, s?.tide && `${s.tide} tide`]; // prettier-ignore
  return named.flatMap((x) => (x ? [plain(x)] : []));
};
const exits = (v: GameView) =>
  new Map(
    v.exits.map((e) => [
      e.direction as string,
      e.door?.state ?? (e.available ? 'open' : 'blocked'),
    ]),
  );

type At = { w: World; view: GameView };
/** Who came, went, or is there and seen or not as before. */
function people(a: At, b: At): Change[] {
  const place = b.view.place.id;
  const change = (
    kind: 'comes' | 'goes' | 'hides' | 'shows',
    es: Seen[],
    room?: string,
  ): Change => ({
    kind,
    ref: refOf(b.w, es[0]!.id),
    text: es[0]!.name,
    count: es.length,
    ...(room && { room }),
  });
  const went = lacking(a.view.entities, b.view.entities, b.w, place).map(({ here, es }) => {
    const rooms = new Set(es.map((e) => refAt(b.w.roomIds, b.w.state.containers[e.id])));
    const room = rooms.size === 1 ? [...rooms][0] : undefined; // not when they part, or are held or dead
    return here ? change('hides', es) : change('goes', es, room);
  });
  const came = lacking(b.view.entities, a.view.entities, a.w, place).map(({ here, es }) =>
    change(here ? 'shows' : 'comes', es),
  );
  return [...went, ...came];
}
function changes(a: At, b: At, told: readonly string[]): Change[] {
  const [was, is] = [a.view, b.view];
  const words = sky(is).filter((s) => !sky(was).includes(s));
  const [ways, now] = [exits(was), exits(is)];
  const { key } = is.place.description;
  const saying = (k: string) => say(b.w.cartridge, k);
  return [
    ...(words.length ? [{ kind: 'sky', words } as const] : []),
    ...people(a, b),
    ...[...new Set([...ways.keys(), ...now.keys()])].flatMap((direction) =>
      ways.get(direction) === now.get(direction)
        ? []
        : [{ kind: 'exit', direction, now: now.get(direction) ?? 'gone' } as const],
    ),
    ...(key !== was.place.description.key ? [{ kind: 'reads', words: saying(key) } as const] : []),
    ...(is.cues ?? [])
      .filter((c) => !was.cues?.some((o) => o.text === c.text))
      .map((c) => ({ kind: 'cue', sense: c.sense, words: saying(c.text) }) as const),
    ...[...new Set(told)].map((said) => ({ kind: 'told', words: said }) as const),
  ];
}

/** The hours of the next day of `world` when something the player sees or hears in their room changes. */
export function forecast(world: World): Forecast {
  const { hour, hours } = units(world.cartridge);
  const first = Math.floor(world.state.clock / hour) + 1;
  const out: Hour[] = [];
  let was: At = { w: world, view: gameView(world) };
  // what comes of a fight is the player's to say
  if (was.view.combat) return { hours: out, ends: { hour: first % hours, why: 'fight' } };
  for (let h = first; h < first + hours; h++) {
    const { decision, world: w } = passed(was.w, h * hour);
    const now = { w, view: gameView(w) };
    const moved = now.view.place.id !== was.view.place.id;
    if (decision.kind !== 'accepted' || moved)
      return { hours: out, ends: { hour: h % hours, why: moved ? 'moved' : 'refused' } };
    const told = (decision.narration ?? []).map((t) => worded(w, t));
    // a fight bars every exit: that is the fight's to say
    const found = changes(was, now, told).filter((c) => c.kind !== 'exit' || !now.view.combat);
    if (found.length) out.push({ hour: h % hours, until: h * hour, changes: found });
    if (now.view.combat) return { hours: out, ends: { hour: h % hours, why: 'fight' } };
    was = now;
  }
  return { hours: out };
}
