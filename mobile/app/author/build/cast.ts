// What a conversation needs said beside a write to it: its people and items stand in its cast, and what it gives once is
// taken once (docs/system/book-ui.md "Author mode").
import { added } from '../../../../kernel/ts/play/card.ts';
import { change } from '../../../../kernel/ts/play/edit_model.ts';
import type { Defs } from '../../../../kernel/ts/play/generic.ts';
import { patrols, pays, refKey } from './given.ts';
import type { Obj, Ops, Step } from './formwrite.ts';

type Named = { path: Step[]; value: unknown };
/** Another person speaks a conversation: they take the old speaker's place in its cast (dialogues.ex `roles`). */
const recast = (doc: Obj | undefined, o: Ops): Ops =>
  o.flatMap((x) => {
    if ('delete' in x || x.path.join() !== 'npc') return [];
    const cast = Object.entries((doc?.roles ?? {}) as Record<string, Obj>).filter(([, r]) => r.role === 'npc'); // prettier-ignore
    if (cast.some(([, r]) => r.npc === x.value)) return [];
    const [name] = cast.find(([, r]) => r.npc === doc?.npc) ?? [x.value as string];
    return [{ path: ['roles', name], value: { npc: x.value, role: 'npc' } }];
  });

const PARTS = ['hand_over', 'receive', 'payment', 'lesson_payment', 'patrol', 'escort'];
/** The kind of thing the field at `path` of a conversation names by its place in the cast: an answer's item, or its person. */
export const castKind = (path: Step[]) =>
  path.length === 4 && path[0] === 'choices' && PARTS.includes(String(path[2])) && ['item', 'npc', 'to', 'from'].includes(String(path[3])) // prettier-ignore
    ? path[3] === 'item' ? 'item' : 'npc' // prettier-ignore
    : undefined;
/** A patrol is its quest's: led by the one who patrols it, and its start accepts it (patrol.ex `choice`). */
const led = (o: Ops): Ops =>
  o.flatMap((x) => {
    const [at, k, part, f] = x.path;
    if (at !== 'choices' || part !== 'patrol' || 'delete' in x) return [];
    const quest = f === 'quest' ? x.value : f ? undefined : (x.value as Obj).quest;
    const its = patrols().find(([q]) => q === refKey(quest))?.[1].patrol;
    return !its
      ? []
      : [
          ...(f ? [{ path: [at, k!, part, 'npc'], value: refKey(its.npc) }] : []),
          { path: [at, k!, 'accept'], value: quest },
        ];
  });

/** An answer that gives what can be had only once, or reaches a story point, is taken once where its talk can come back to
 * it (hub.ex `gift_repeats`, dialogues.ex `story_point_repeats`). */
function onceOnly(doc: Obj | undefined, o: Ops): Ops {
  const after = structuredClone(doc ?? {}) as Obj & { choices?: Record<string, Obj> };
  change(after, o);
  const all = Object.entries(after.choices ?? {});
  if (after.quest || after.riddle) return [];
  const back = all.length > 1 || all.some(([, c]) => c.then ?? c.then_failed);
  const gives = (c: Obj) =>
    c.receive || (c.escort as Obj)?.transition === 'start' || ((c.steps ?? []) as Obj[]).some((s) => s?.op === 'topic.grant'); // prettier-ignore
  return all
    .filter(([, c]) => c.story_point || (back && gives(c) && !c.accept && !c.patrol))
    .filter(([, c]) => !c.once && !c.policy)
    .flatMap(([k, c]) => [
      // once, or once each sitting: never both (dialogues.ex)
      ...(c.sitting === undefined
        ? []
        : [{ path: ['choices', k, 'sitting'], delete: true as const }]),
      { path: ['choices', k, 'once'], value: true },
    ]);
}
/** Whoever or whatever an answer names stands in its conversation's cast: they keep their place there, or take one (dialogues.ex `roles`). */
export function cast(doc: Obj | undefined, o: Ops): Ops {
  const all = { ...(doc?.roles as Record<string, Obj>) };
  const joined: Ops = [];
  const place = (role: string, key: unknown, own: boolean) => {
    if (!own && all[String(key)]?.role === role) return key; // a whole answer written again: its places
    const now = Object.keys(all).find((k) => all[k]!.role === role && all[k]![role] === key);
    if (now) return now;
    let name = String(key);
    while (Object.hasOwn(all, name)) name += '_2';
    all[name] = { role, [role]: key };
    joined.push({ path: ['roles', name], value: all[name] });
    return name;
  };
  const named = (v: unknown, path: Step[], own = false): unknown => {
    const role = castKind(path);
    if (role) return place(role, v, own);
    return path[0] === 'choices' && v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, named(x, [...path, k])]))
      : v;
  };
  const sets = [...o, ...recast(doc, o), ...led(o)].map((x) => 'delete' in x ? x : { ...x, value: named(x.value, x.path as Step[], true) }); // prettier-ignore
  const own = [...sets, ...joined];
  const places = own.filter((x) => x.path.length === 2 && x.path[0] === 'roles') as Named[];
  // one that follows a pattern may have no cast of its own yet: these places are its first
  const every =
    doc?.roles || !places.length ? own : own.filter((x) => !places.includes(x as Named));
  if (every !== own)
    every.push({ path: ['roles'], value: Object.fromEntries(places.map((x) => [x.path[1], x.value])) }); // prettier-ignore
  return [...every, ...onceOnly(doc, every)];
}

/** The least part `f` of answer `c` that the compiler takes whole: a story point named by the answer that reaches it
 * (`own`), the patrol of a quest that has one, its teacher paid. One that asks who, or what, is held till said (held.ts). */
export const leastPart = (doc: Obj, own: string, c: Obj, f: string, defs: Defs) => {
  const [quest, q] = patrols()[0] ?? [];
  const whole: Obj = {
    story_point: own,
    patrol: { npc: refKey(q?.patrol?.npc), quest, transition: 'start' },
    lesson_payment: { to: doc.npc, resource: pays(doc.npc)[0], amount: 1 },
    accept: '',
  };
  return whole[f] ?? added(c, f, defs, 'DialogueChoice')?.[f] ?? {};
};
