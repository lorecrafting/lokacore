// The next day in the player's room if they only wait there (docs/design/build-open-page.md, Day forecast; slice 16):
// the engine plays it an hour at a time on worlds of its own, so chance, rules and doors fall as they would, and what the
// player would see is compared from one hour to the next. The game is not touched: a step returns a new world.
import type { Command, GameView } from '../src/contracts.gen.ts';
import { elapsedCommandId, id } from '../src/foundation/id_source.ts';
import { units } from '../src/mechanics/calendar.ts';
import type { World } from '../src/runtime/decision.ts';
import { gameView, step, stepElapsed } from '../src/runtime/world.ts';

/** What changes. `ref` is whose it is, `text` a text key of the words, `room` the ref of the room they left for. */
export type Change =
  | { kind: 'comes' | 'goes'; ref?: string; text: string; count: number; room?: string }
  | { kind: 'reads' | 'told'; text: string }
  | { kind: 'sky'; words: string[] };
export type Hour = { hour: number; minutes: number; changes: Change[] }; // `minutes` from now
/** Why it ends before the day does: a fight, the player moved, or the game would not let them wait. */
export type Forecast = {
  hours: Hour[];
  ends?: { hour: number; why: 'fight' | 'moved' | 'refused' };
};

const RUN = id('loka-day', 'run', 0);
/** `w` with time passed to `until`, as the host delivers it, or as a wait where the world has no clock of its own. */
function passed(w: World, until: number, n: number) {
  const [world_context_id, actor_id, from] = [w.context, w.character, w.state.clock];
  if (!w.cartridge.manifest.time_policy) {
    const payload = { type: 'wait', actor_id, until };
    return step(w, { id: id('loka-day', 'wait', n), world_context_id, payload } as Command, n);
  }
  const payload = { type: 'elapsed', actor_id, run_id: RUN, from, until };
  const cid = elapsedCommandId(RUN, w.context, from, until);
  return stepElapsed(w, { id: cid, world_context_id, payload } as Command, n);
}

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
/** Those of `some` that `others` lack, the same words counted together. */
function gone(some: readonly Seen[], others: readonly Seen[]) {
  const by = new Map<string, Seen[]>();
  for (const e of some)
    if (!others.some((o) => o.id === e.id)) by.set(e.name, [...(by.get(e.name) ?? []), e]);
  return [...by];
}
const sky = (v: GameView) => {
  const s = v.calendar_status;
  return [s?.solar, s?.weather, s?.tide && `${s.tide} tide`].flatMap((x) => (x ? [String(x)] : []));
};

function changes(w: World, a: GameView, b: GameView, told: readonly string[]): Change[] {
  const came = gone(b.entities, a.entities).map(([text, es]): Change => ({
    kind: 'comes',
    ref: refOf(w, es[0]!.id),
    text,
    count: es.length,
  }));
  const went = gone(a.entities, b.entities).map(([text, es]): Change => {
    const rooms = new Set(es.map((e) => refAt(w.roomIds, w.state.containers[e.id])));
    const room = rooms.size === 1 ? [...rooms][0] : undefined; // not when they part, or are held or dead
    return {
      kind: 'goes',
      ref: refOf(w, es[0]!.id),
      text,
      count: es.length,
      ...(room && { room }),
    };
  });
  const [was, is] = [sky(a), sky(b)];
  const words = is.filter((s) => !was.includes(s));
  const { description } = b.place;
  return [
    ...(words.length ? [{ kind: 'sky', words } as const] : []),
    ...went,
    ...came,
    ...(description.key !== a.place.description.key
      ? [{ kind: 'reads', text: description.key } as const]
      : []),
    ...told.map((text) => ({ kind: 'told', text }) as const),
  ];
}

/** The hours of the next day of `world` when something the player sees or hears in their room changes. */
export function forecast(world: World): Forecast {
  const { hour, hours } = units(world.cartridge);
  const start = world.state.clock;
  const out: Hour[] = [];
  let [w, view] = [world, gameView(world)];
  for (let n = 1; n <= hours; n++) {
    const until = (Math.floor(start / hour) + n) * hour;
    const at = Math.floor(until / hour) % hours;
    if (view.combat) return { hours: out, ends: { hour: at, why: 'fight' } }; // what comes of it is the player's to say
    const { decision, world: next } = passed(w, until, n);
    if (decision.kind !== 'accepted') return { hours: out, ends: { hour: at, why: 'refused' } };
    const now = gameView(next);
    if (now.place.id !== view.place.id) return { hours: out, ends: { hour: at, why: 'moved' } };
    const told = (decision.narration ?? []).map((t) => t.key);
    const found = changes(next, view, now, told);
    if (found.length)
      out.push({ hour: at, minutes: Math.ceil((until - start) / 60), changes: found });
    [w, view] = [next, now];
  }
  return { hours: out };
}
