// A modal scene's or a dream's trigger (loka-wfrgk.107, loka-hcnlh.153; cards hold no logic): what
// may start it, offered only as the compile accepts it (lib/loka/content/scenes.ex, dreams.ex), and the
// starter's quest a switch leaves.
import { validate } from '../src/foundation/validate.ts';
import { choices } from './world_card.ts';

type Obj = Record<string, unknown>;
type Nodes = { ref: string; kind: string }[];
export type On = Record<string, unknown>;
export type Kind =
  'start' | 'entered' | 'entered_area' | 'story_point' | 'quest' | 'action' | 'rest';
/** The story model's part (story.ts): what the compiled cartridge lets a trigger name. */
export type Triggers = {
  points: Record<string, string[]>; // story point key => its outcomes (scenes.ex:250-264; mutate-skip: a cite)
  actions: Record<string, { room: string; detail: string }>; // a detail's scripted action => its target (scenes.ex:185-192)
  taken: Record<string, string[]>; // scene key => what it starts on, as `ids` writes it (scenes.ex:280-299; mutate-skip: a cite)
  named: Record<string, string[]>; // quest key => the refs of the nodes naming it
  areas: Record<string, string[]>; // area => its room keys (story.ts `rooms`, Areas.area_of)
  beds: { room: string; detail: string; entitlement: string }[]; // what a dream may rest at (dreams.ex binding)
  assigns: Record<string, unknown[]>; // scene key => the facts its on_end.assign sets (a dream's memory)
};

const key = (v: unknown) => (v && typeof v === 'object' ? (v as Obj).key : v);
const tail = (ref: string) => ref.slice(ref.lastIndexOf(':') + 1);
/** One on's identity: scenes.ex:280-299 refuses two scenes sharing one. */
const same = (on: On) =>
  JSON.stringify(
    Object.keys(on)
      .sort()
      .map((k) => [k, key(on[k])]),
  );
/** What `on` starts on (Scenes.starts_on, scenes.ex:288-291): every start, whatever else it carries,
 * is one; a dream its bed; an area each of its rooms (the compiled `rooms`, else `areas`). */
const ids = (on: On, areas: Triggers['areas']): string[] => {
  if ('start' in on) return ['start'];
  const r = on.rest as Obj | undefined;
  if (r) return [JSON.stringify(['rest', key(r.room), r.detail])];
  const rooms = (on.rooms as unknown[] | undefined)?.map(key) ?? areas[on.entered_area as string];
  return 'entered_area' in on ? (rooms ?? []).map((room) => same({ entered: room })) : [same(on)];
};

/** The trigger's kind, in Scenes.trigger_kind's order (scenes.ex:140-149); a dream's is `rest`. */
export const kindOf = (on: On = {}): Kind =>
  'rest' in on
    ? 'rest'
    : 'action' in on
      ? 'action'
      : 'quest' in on
        ? 'quest'
        : 'start' in on
          ? 'start'
          : 'entered' in on
            ? 'entered'
            : 'entered_area' in on
              ? 'entered_area'
              : 'story_point';

/** dreams.ex binding: a bed's entitlement is a false-default boolean player fact a service gives. */
function bedsOf(of: (field: string) => Obj[]): Triggers['beds'] {
  const given = new Set(
    of('services')
      .map((s) => s.benefit as Obj | undefined)
      .filter((b) => b?.op === 'entitlement')
      .map((b) => key(b!.fact)),
  );
  const bool = (v: Obj = {}) =>
    v.type === 'bool' && v.default === false && Object.keys(v).length === 2;
  const flags = new Set(
    of('facts')
      .filter((f) => String(f.scopes) === 'player' && bool(f.value_type as Obj))
      .map((f) => f.key),
  );
  const beds: Triggers['beds'] = [];
  for (const r of of('rooms'))
    for (const [detail, d] of Object.entries((r.details ?? {}) as Record<string, Obj>)) {
      const entitlement = key((d.bed as Obj | undefined)?.entitlement) as string;
      if (given.has(entitlement) && flags.has(entitlement))
        beds.push({ room: r.key as string, detail, entitlement });
    }
  return beds;
}

/** The story map's rooms (story.ts `rooms`) grouped by area, as Areas.area_of places them. */
export function areasOf(map: { key: string; area: string | null }[]): Triggers['areas'] {
  const areas: Triggers['areas'] = {};
  for (const r of map) if (r.area) (areas[r.area] ??= []).push(r.key);
  return areas;
}

export function triggers(
  c: Obj,
  edges: { from: string; to: string }[],
  areas: Triggers['areas'] = {},
): Triggers {
  const of = (field: string) => Object.values((c[field] ?? {}) as Record<string, Obj>);
  const points = Object.fromEntries(
    of('story_points').map((p) => [key(p.key) ?? '', Object.keys((p.outcomes ?? {}) as Obj)]),
  );
  const details = new Map(of('rooms').map((r) => [r.key, (r.details ?? {}) as Obj]));
  const actions: Triggers['actions'] = {};
  for (const a of of('scripted_actions')) {
    const t = (a.target ?? {}) as Obj;
    const [room, detail] = [key(t.room) as string, t.detail as string];
    // scenes.ex:185-192: the target's room has the detail the on names
    if (t.kind === 'detail' && Object.hasOwn(details.get(room) ?? {}, detail))
      actions[a.key as string] = { room, detail };
  }
  const [taken, assigns]: [Triggers['taken'], Triggers['assigns']] = [{}, {}];
  for (const s of of('scenes')) {
    taken[s.key as string] = ids((s.on ?? {}) as On, areas);
    assigns[s.key as string] = (((s.on_end as Obj)?.assign ?? []) as Obj[]).map((a) => key(a.fact));
  }
  const named: Record<string, string[]> = {};
  for (const q of of('quests')) named[q.key as string] = [];
  for (const e of edges)
    if (tail(e.to).startsWith('quest/')) (named[tail(e.to).slice(6)] ??= []).push(tail(e.from));
  return { points, actions, taken, named, areas, beds: bedsOf(of), assigns };
}

/** Every on the compile would take for scene `scene` now starting on `on`, by kind, first the one a
 * switch writes; an on another scene has is not offered (scenes.ex:280-299), nor a key outside `nodes`
 * (area rules). A quest's outcome is free (scenes.ex never checks it): the starter's `completed` is
 * offered. A dream offers only beds, keeping the rest of its `rest` (dreams.ex binding); a modal scene
 * never a bed (a dream is presentation_only). */
export function offers(t: Triggers, scene: string, nodes: Nodes, on: On = {}): Record<Kind, On[]> {
  const free = (ons: On[]) => ons.filter((o) => !refused(t, scene, o));
  const has = (kind: string, keys: Record<string, unknown>) =>
    choices(kind, nodes).filter((k) => Object.hasOwn(keys, k));
  const none = { start: [], entered: [], entered_area: [], story_point: [], quest: [], action: [] };
  const r = on.rest as Obj | undefined;
  if (r)
    return {
      ...none,
      rest: free(
        t.beds
          // dreams.ex assignment: on_end.assign sets neither the credit nor the bed's entitlement
          .filter(
            (b) => b.entitlement !== key(r.credit) && !t.assigns[scene]?.includes(b.entitlement),
          )
          .map(({ room, detail, entitlement }) => ({ rest: { ...r, room, detail, entitlement } })),
      ),
    };
  return {
    rest: [],
    // scenes.ex:151-160: start takes no outcome; an action names its room and detail and succeeds
    start: free([{ start: true }]),
    entered: free(choices('room', nodes).map((r) => ({ entered: r }))), // loka-hcnlh.136
    entered_area: free(Object.keys(t.areas).map((a) => ({ entered_area: a }))), // loka-hcnlh.153
    story_point: free(
      has('story_point', t.points).flatMap((p) =>
        t.points[p].map((o) => ({ story_point: p, outcome: o })),
      ),
    ),
    quest: free(choices('quest', nodes).map((q) => ({ quest: q, outcome: 'completed' }))),
    action: free(
      has('action', t.actions).map((a) => ({ action: a, ...t.actions[a], outcome: 'success' })),
    ),
  };
}

/** Another scene already starts on something `on` starts on (scenes.ex:280-299). */
export function refused(t: Triggers, scene: string, on: On) {
  const mine = ids(on, t.areas);
  return Object.entries(t.taken).some(([k, s]) => k !== scene && s.some((i) => mine.includes(i)));
}

/** The outcomes `offered` (offers' story_point list) has for `on`'s point, none of another point's
 * (scenes.ex:250-264). */
export const outcomesOf = (offered: On[], on: On) =>
  offered.filter((o) => o.story_point === on.story_point).map((o) => o.outcome);

/** A typed quest outcome is not written when it is no Key (SceneDefinition's on) or another scene
 * starts on the quest with it (scenes.ex:280-299). */
export const outcomeRefused = (t: Triggers, scene: string, on: On, outcome: string) =>
  validate('Key', outcome).length > 0 || refused(t, scene, { quest: on.quest, outcome });

/** The starter's `<scene>_quest` (starters/templates.ex) when the scene no longer starts on it and
 * nothing else names it: the author may delete it (never deleted for them). */
export function leftover(t: Triggers, scene: string, on: On) {
  const q = `${scene}_quest`;
  const by = t.named[q];
  const starts = on.quest ?? key((on.rest as Obj | undefined)?.quest); // a dream's is its rest's
  return by && starts !== q && by.every((n) => n === `scene/${scene}`) ? q : undefined;
}
