// The story model's counts (kernel/ts/play/story.ts): Pacing's words by node and Knowledge's
// choices by dialogue (docs/design/editor-map-and-story-rulings.md S2); the story cards' gates' facts;
// the short refs outline.json's beats may name; the editor map's rooms.
import { say, told } from './say.ts';
import { isObj, type Obj } from '../src/content/cartridge_refs.ts';
import { refString } from '../src/runtime/decision.ts';
import { placed } from './guard.ts';

// Every string in a definition: among them, the text keys it names.
export const keysIn = (v: unknown): string[] =>
  typeof v === 'string'
    ? [v]
    : isObj(v) || Array.isArray(v)
      ? Object.values(v).flatMap(keysIn)
      : [];

/** Pacing's mass: the words written (no `~`) in the text keys each definition names, inline and
 * scene prose included (both compile to text keys); a node with none is absent. */
export function wordsByNode(defs: Map<string, unknown>, text: Record<string, unknown>) {
  const out: Record<string, number> = {};
  for (const [ref, def] of defs) {
    // ponytail: a key two nodes name counts in each, and a scene's nested sets are their own nodes; dedupe by key if a part's sum misleads
    const n = [...new Set(keysIn(def))]
      .flatMap((k) => (typeof text[k] === 'string' ? text[k].split('\n') : []))
      .filter((l) => l.trim() !== '~')
      .reduce((a, l) => a + l.split(/\s+/).filter(Boolean).length, 0);
    if (n) out[ref] = n;
  }
  return out;
}

// each dialogue's choice count: Knowledge tells "every choice sets it" from "one of several"
export const choiceCounts = (c: Obj) =>
  Object.fromEntries(
    Object.entries((c.dialogues ?? {}) as Record<string, Obj>).map(([r, d]) => [
      r,
      Object.keys(d.choices ?? {}).length,
    ]),
  );

// ponytail: by key, as a source names them; two areas' same-key skills or dialogues merge (upgrade: refs)
const short = (r: string) => r.slice(r.lastIndexOf('/') + 1);
/** The hidden skills' keys (skills.ex hidden/2), as a choice's `skill.acquire` step names them. */
export const hiddenSkills = (c: Obj) =>
  Object.entries((c.skills ?? {}) as Record<string, Obj>)
    .filter(([, s]) => s.hidden === true)
    .map(([r]) => short(r));
/** Each dialogue a then cannot enter, by key, with the part that refuses it (dialogue_links.ex:388). */
export const unlinkable = (c: Obj) =>
  Object.fromEntries(
    Object.entries((c.dialogues ?? {}) as Record<string, Obj>).flatMap(([r, d]) => {
      const part = ['keyword', 'quest', 'riddle'].find((f) => d[f] !== undefined);
      return part ? [[short(r), part]] : [];
    }),
  );

// A compiled dialogue always has choices (none is SCHEMA_VIOLATION too_few_items).
const choicesOf = (d: unknown) => Object.keys((d as Obj | undefined)?.choices ?? {});

// A short ref's node: a dialogue choice `dialogues/<d>/<c>` is its dialogue's, when it has that choice.
export function resolve(short: string, refs: Map<string, string>, defs: Map<string, unknown>) {
  const [dir, key, choice] = short.split('/');
  const ref = refs.get(`${dir}/${key}`);
  if (choice === undefined || !ref) return ref;
  return dir === 'dialogues' && choicesOf(defs.get(ref)).includes(choice) ? ref : undefined;
}

// Every short ref resolve() takes: what Bind may write.
export const shorts = (refs: Map<string, string>, defs: Map<string, unknown>) =>
  [...refs].flatMap(([s, ref]) => [
    s,
    ...(s.startsWith('dialogues/') ? choicesOf(defs.get(ref)).map((c) => `${s}/${c}`) : []),
  ]);

/** Each node's written name, as the map's room title reads it, a rule's its *when*; none for no name or a `~` one. */
export function names(defs: Map<string, unknown>, text: Obj) {
  const out: Record<string, string> = {};
  for (const [ref, def] of defs) {
    const k = (def as Obj).name;
    const name = typeof k === 'string' ? text[k] : undefined; // a rejected text.json: none
    if (typeof name === 'string' && name.trim() !== '~') out[ref] = name;
  }
  // a rule has no name: its *when* is it, in the sentence's words (say.ts)
  const all = Object.fromEntries(
    Object.entries(out).map(([r, n]) => [r.slice(r.indexOf(':') + 1), n]),
  );
  for (const [ref, def] of defs)
    if (isObj((def as Obj).on) && ref.includes(':reaction/'))
      out[ref] = `When ${told(say((def as Obj).on as Obj, (kind, key) => all[`${kind}/${key}`]))}`;
  return out;
}

/** The editor map's rooms (docs/design/editor-map-and-story-rulings.md E3a): each with its source
 * file, its area (the folder, or an `areas/<name>.json` bundle; null at the root), its title's
 * words, its exits and its layout.json cell (`at`, absent when unplaced). */
export function rooms(c: Obj, own: Record<string, string>, inBundle: Record<string, string>) {
  const file = new Map<string, [string, string | null]>();
  for (const [ref, rel] of Object.entries(own)) file.set(ref, [rel, placed(rel)!.area]);
  for (const [ref, rel] of Object.entries(inBundle)) file.set(ref, [rel, rel.slice(6, -5)]); // areas/<a>.json
  const at = new Map(
    ((c.layout ?? []) as Obj[]).map(({ room, x, y, z }) => [refString(room as never), { x, y, z }]),
  );
  return Object.entries((c.rooms ?? {}) as Record<string, Obj>).map(([ref, r]) => ({
    ref,
    key: r.key as string,
    file: file.get(ref)?.[0],
    area: file.get(ref)?.[1] ?? null,
    title: ((c.text ?? {}) as Obj)[r.name] ?? r.name,
    exits: Object.entries(r.exits as Record<string, Obj>).map(([dir, e]) => ({
      dir,
      to: e.to.key as string,
      ...(e.barrier && { barrier: e.barrier.key as string }),
      ...(e.hidden_until && { hidden: true }),
    })),
    at: at.get(ref),
  }));
}
