// Where each thing lives (docs/design/build-open-page.md#where-each-thing-lives): one home per rule, action, spawns,
// restock, transport and service, so there is one place to change it. Read from the compiled game; which file a
// rule the compiler copied is written in, from the source.
import type { Obj } from '../src/content/cartridge_refs.ts';
import { refString } from '../src/runtime/decision.ts';
import { sourceDefs, takes as takesOne } from './find.ts';
import { placed } from './guard.ts';
import type { Home } from './storylist.ts';
import { files } from './todo.ts';

type Defs = Record<string, Obj>;
type Made = Record<string, Obj>; // a section: ref => definition

type Ref = Parameters<typeof refString>[0];
const isRef = (v: unknown): v is Ref => !!v && typeof v === 'object' && 'cartridge_id' in v;
const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);
// a rule that names several lives with the first of these
const FIRST = ['room', 'npc', 'item', 'quest', 'scene', 'barrier', 'status', 'fact'];
const rank = (r: Ref) => (FIRST.includes(r.kind) ? FIRST.indexOf(r.kind) : FIRST.length);

/** Where an `{in: 'room', room}` place is; '' for a template's. */
const placeOf = (to: Obj | undefined) => {
  const held = to?.[to.in as string];
  return isRef(held) ? refString(held) : '';
};

/** The one home of each action of compiled game `c`: the room of its detail or that lists it. */
function actions(c: Obj) {
  const out: Record<string, string> = {};
  const lists = Object.entries((c.rooms ?? {}) as Made);
  for (const ref of [...Object.keys(c.scripted_actions ?? {}), ...Object.keys(c.actions ?? {})]) {
    const t = ((c.scripted_actions as Made)?.[ref]?.target ?? {}) as Obj;
    const by = lists.find(([, r]) => ((r.actions ?? []) as unknown[]).includes(keyOf(ref)));
    out[ref] = isRef(t.room) ? refString(t.room) : (by?.[0] ?? '');
  }
  return out;
}

/** The home of what holds check `key`: an action, or the speaker of an answer. */
function checked(c: Obj, key: unknown, acts: Record<string, string>) {
  const is = (x: Obj) => (x.check as Obj | undefined)?.key === key;
  const act = Object.entries((c.scripted_actions ?? {}) as Made).find(([, a]) => is(a));
  return act ? acts[act[0]] : speaker(c, (choices) => Object.values(choices).some(is));
}
/** The speaker of the first conversation whose answers pass `has`. */
function speaker(c: Obj, has: (choices: Defs) => boolean) {
  const d = Object.values((c.dialogues ?? {}) as Made).find((d) => has((d.choices ?? {}) as Defs));
  return isRef(d?.npc) ? refString(d.npc) : undefined;
}

/** What rule event `on` names: a definition, else the home of the action, check or answer it names, else its witness. */
function subject(c: Obj, on: Obj, acts: Record<string, string>): string | undefined {
  const refs = Object.entries(on).flatMap(([k, v]) => (k !== 'witness' && isRef(v) ? [v] : []));
  const first = refs.sort((a, b) => rank(a) - rank(b))[0];
  if (first) return refString(first);
  const act = on.action && Object.keys(acts).find((r) => keyOf(r) === on.action);
  if (act) return acts[act];
  if (on.check) return checked(c, on.check, acts);
  if (on.choice) return speaker(c, (choices) => Object.hasOwn(choices, on.choice as string));
  return isRef(on.witness) ? refString(on.witness) : undefined;
}

type Source = ReturnType<typeof sourceDefs>;
const rel = (at: string) => at.replace(/:\d+$/, '');
/** The rule a copy was made from (zones.ex, behaviours.ex: `<rule>_<room>`, `<rule>_<holder>`): the file it is written in,
 * its name there, and the behaviour that holds it. */
function original(key: string, on: Obj, c: Obj, source: Source): Home | undefined {
  const room = isRef(on.room) ? on.room : undefined;
  const bare = room && key.endsWith(`_${room.key}`) ? key.slice(0, -room.key.length - 1) : key;
  const own = source.find((s) => s.dir === 'reactions' && s.by.endsWith(`/${bare}`));
  if (room && bare !== key && own)
    return {
      at: `area:${from('zone', own, source)}`,
      from: rel(own.at),
      room: refString(room),
      rule: bare,
    };
  const holders = Object.keys({ ...(c.npcs as Obj), ...(c.items as Obj) });
  // two behaviours may name a rule alike: the holder's own is the one it takes
  const takes = (holder: string, behaviour: string) => {
    const dir = holder.includes(':npc/') ? 'npcs' : 'items';
    const d = source.find((s) => s.dir === dir && s.by.endsWith(`/${keyOf(holder)}`));
    return !!d && takesOne(from('behaviours', d, source), behaviour);
  };
  for (const b of source.filter((s) => s.dir === 'behaviours'))
    for (const rule of Object.keys((b.def.reactions ?? {}) as Defs))
      for (const k of [key, bare]) {
        const by = keyOf(b.by);
        const at = holders.find((h) => k === `${rule}_${keyOf(h)}` && takes(h, by));
        if (at) return { at, from: rel(b.at), rule, by };
      }
  return undefined;
}
/** `field` of a definition as written, its own or its pattern's. */
function from(field: string, { dir, def }: Source[number], source: Source): unknown {
  if (def[field] !== undefined || typeof def.extends !== 'string') return def[field];
  const up = source.find((s) => s.dir === dir && s.by.endsWith(`/${def.extends}`));
  return up && from(field, up, source);
}

/** Every home in compiled game `c`; `own`: each ref's file, its own or the area bundle that holds it. */
export function homes(c: Obj, root: string, own: Record<string, string>): Record<string, Home> {
  const acts = actions(c);
  const out: Record<string, Home> = {};
  for (const [ref, at] of Object.entries(acts)) out[ref] = { at };
  const put = (section: string, at: (d: Obj) => unknown) => {
    for (const [ref, d] of Object.entries((c[section] ?? {}) as Made)) {
      const to = at(d);
      out[ref] = { at: isRef(to) ? refString(to) : String(to ?? '') };
    }
  };
  put('populations', (d) => d.home);
  put('transports', (d) => d.room);
  put('services', (d) => d.provider);
  put('replenish', (d) => placeOf(d.to as Obj));
  let source: Source | undefined; // read only when a rule is a copy
  for (const [ref, r] of Object.entries((c.reactions ?? {}) as Made)) {
    const key = keyOf(ref);
    const parted = /^(.+)_wait_\d+$/.exec(key)?.[1]; // a stretch after a wait: its rule is listed
    if (!own[ref] && parted && `${ref.slice(0, -key.length)}${parted}` in (c.reactions as Made))
      continue;
    const area = own[ref] && (placed(own[ref])?.area ?? /^areas\/(\w+)\.json$/.exec(own[ref])?.[1]);
    const copy = own[ref]
      ? undefined
      : original(key, r.on as Obj, c, (source ??= sourceDefs(root, files(root))));
    out[ref] = copy ?? { at: subject(c, r.on as Obj, acts) || (area ? `area:${area}` : '') };
  }
  return out;
}
