// Every thing of the world by its name, for the Project panel (contents.tsx) and its search (search.tsx): what it is,
// where it is, and the page it opens. Read from the last /story; a kind is kernel/ts/play/kinds.ts's.
import { KINDS, type Kind } from '../../../../kernel/ts/play/kinds.ts';
import { firstWords } from '../../../../kernel/ts/play/script.ts';
import { unwritten } from '../prose_rules.ts';
import { textOf } from './begun.ts';
import { stores } from './build.ts';
import { toLine } from './conversation.tsx';
import { load } from './generic.tsx';
import { given, learnedBy, said } from './given.ts';
import { areaName, brings, ruleRows } from './homes.tsx';
import { pool, stat } from './itemsaid.ts';
import { known } from './known.ts';
import { doorSaid } from './leads.ts';
import type { Value } from './quiet.tsx';
import { fileName, nameOf, PLACED, placeOf, refOf, sheetFor, stem } from './refs.ts';
import { whenPlays } from './trigger.tsx';

const WORDS = {
  talk: (who: string) => `Talking to ${who}`,
  unwritten: (key: string) => `${key.replaceAll('_', ' ')}, nothing written yet`,
  twin: (name: string, n: number, all: number) => `${name} (${n} of ${all})`,
};

/** `name` with its number when another of its kind has the same and is in the same place; `where` the room, person or area it is with; `area` a
 * room's own, or that of the room it is in. */
export type Thing = {
  ref: string;
  key: string;
  kind: Kind;
  name: string;
  page: string;
  where?: string;
  area?: string;
};
const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);
const nodeOf = (ref: string) => ref.slice(ref.indexOf(':') + 1, ref.lastIndexOf('/'));
const NODE = new Map(KINDS.map((k) => [k.node, k]));
/** Its name; one with none, its key as words. */
const named = (ref: string) => {
  const name = nameOf(ref, known.story, known.rooms);
  return name === keyOf(ref) ? name.replaceAll('_', ' ') : name;
};
/** The first clause of what a fact means: what it is called. `fact`: its ref, or its key. The Facts page leaves out
 * those the engine writes (a service's own), so the build is read for them. */
export const meant = (fact: string) => {
  const built = (given?.canon?.() as { facts?: Record<string, { meaning?: string }> })?.facts ?? {};
  const words =
    known.story?.facts?.find((f) => f.ref === fact || f.key === fact)?.meaning ??
    Object.entries(built).find(([ref]) => ref === fact || keyOf(ref) === fact)?.[1].meaning;
  const said = words && !unwritten(words) ? words.split(/ \(|[;.]/)[0]!.trim() : '';
  return !said || /\w_\w/.test(said) ? undefined : said; // else, or where the engine's own says a key, its key as words
};
/** Conversation `ref` by who it is with; one of several with them, by its first words too (before it has any,
 * by its key as words: all there is to tell it by). */
function talk(ref: string, at: Map<string, string>) {
  const who = at.get(ref);
  if (known.story?.names?.[ref]) return named(ref);
  const c = given?.canon?.() as { dialogues?: Record<string, { prompt?: string }> } | undefined;
  const prompt = c?.dialogues?.[ref]?.prompt; // of the game, not the file: a file is read only once its page opens
  const line = prompt ? said(prompt) : '~';
  const begins = !unwritten(line) ? `“${firstWords(line)}”` : WORDS.unwritten(keyOf(ref));
  if (!who) return begins;
  const more = [...at].some(([r, n]) => r !== ref && n === who && nodeOf(r) === 'dialogue');
  const with_ = WORDS.talk(named(who));
  return more ? `${with_}: ${begins}` : with_;
}

const ROOT: Record<string, string> = { attribute: 'attributes.json', resource: 'resources.json' };
const READ = new Set(['condition', 'story_point']); // kept with others in one file: what sets and reads it
const TALK = 'talk:'; // a conversation: a line of its speaker's page, no page of its own
/** Opens page `id` of a thing. */
export function visit(id: string, ref?: string) {
  const before = stored();
  if (id.startsWith(TALK)) toLine(id.slice(TALK.length));
  else known.open(id);
  if (ref) keep([ref, ...before]); // the thing itself: its page may be its speaker's, or one it shares
}
/** Whether root file `file` holds `key`. */
const own = (file: string, key: string) => {
  const doc = load(file)?.doc as Record<string, Record<string, object>> | undefined;
  return Object.values(doc ?? {}).some((defs) => Object.hasOwn(Object(defs), key));
};
/** The page thing `ref` of `node` opens: its own, else its file's; what reads it, for one with neither. */
function pageOf(ref: string, node: string) {
  const file = known.story?.homes?.[ref]?.from ?? known.files[ref] ?? known.story?.bundled?.[ref];
  if (node === 'fact') return `facts:${ref}`;
  if (READ.has(node)) return `trace:${ref}`;
  if (node === 'dialogue') return file && `${TALK}${ref}`; // else choices written within another's line
  // one kept in its area's one file has no page, but a room: its fields there
  if (node === 'room' || (['npc', 'item'].includes(node) && known.files[ref]))
    return `${node}:${keyOf(ref)}`;
  if (file) return sheetFor(file, known.files);
  const root = ROOT[node];
  // one of the pools every world has, in no file: what changes it
  if (node === 'resource' && !own('resources.json', keyOf(ref))) return `trace:${ref}`;
  return root && `def:${root}`;
}
/** Each placed thing's room, by ref (story.tsx `roomOf`'s edges), and each conversation's speaker. */
function places() {
  const rooms = new Set(known.rooms.map((r) => r.ref));
  const at = new Map<string, string>();
  for (const e of known.story?.graph?.edges ?? []) {
    if (PLACED.has(e.path) && rooms.has(e.to)) at.set(e.from, e.to);
    if (e.path === '.npc') at.set(e.from, e.to);
  }
  return at;
}
/** What `ref` is called: a rule and a cutscene its *when*, spawns and a restock what they bring, a fact what it means, a
 * conversation who it is with, a door with no name where it is, any other its name. */
const called = (ref: string, node: string) =>
  (node === 'reaction' && rules.get(ref)) ||
  (['population', 'replenish'].includes(node) && brings(ref)) ||
  (node === 'scene' && whenPlays(ref)) ||
  (node === 'resource' && pool(named(ref))) ||
  (node === 'attribute' && stat(named(ref))) ||
  (node === 'fact' && meant(ref)) ||
  (node === 'dialogue' && talk(ref, placed)) ||
  (node === 'barrier' && doorSaid(ref)) ||
  named(ref);
const copies = new Map<string, string>(); // a rule in every room of an area, by each room's
let rules = new Map<string, string>();
let placed = new Map<string, string>();

/** The areas and the behaviours, which are no node of the graph. */
function noNode(): Thing[] {
  const areas = [...new Set(known.rooms.flatMap((r) => r.area ?? []))].map((key) => ({
    ref: `area:${key}`,
    key,
    kind: NODE.get('area')!,
    page: `area:${key}`,
    name: areaName(key),
  }));
  const behaviours = (known.story?.behaviours ?? []).map((file) => ({
    ref: file,
    key: stem(file),
    kind: NODE.get('behaviour')!,
    page: `def:${file}`,
    name: stem(file).replaceAll('_', ' '),
  }));
  return [...areas, ...behaviours];
}

/** Every node once: a rule written once for every room of an area is a rule in each, and one thing. */
function oneEach() {
  copies.clear();
  const once = new Map<string, string>();
  return [...new Set(known.nodes.map((n) => n.ref))].filter((ref) => {
    const { at: home, rule } = known.story?.homes?.[ref] ?? {};
    const written = `${home} ${rule}`;
    if (rule && once.has(written)) return void copies.set(ref, once.get(written)!);
    return once.set(written, ref);
  });
}
/** `all` by name; those alike in name, kind and place each say which they are. */
function apart(all: Thing[]) {
  const same = new Map<string, Thing[]>();
  for (const t of all) {
    const words = `${t.kind.node} ${t.name} ${t.where ?? ''}`;
    same.set(words, [...(same.get(words) ?? []), t]);
  }
  return [...same.values()]
    .flatMap((of) =>
      of.length < 2
        ? of
        : of
            .sort((a, b) => (a.ref < b.ref ? -1 : 1)) // as refs.ts numbers them
            .map((t, i) => ({ ...t, name: WORDS.twin(t.name, i + 1, of.length) })),
    )
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}
function read(): Thing[] {
  const at = (placed = places());
  const refs = oneEach();
  rules = new Map(
    ruleRows(refs.filter((r) => nodeOf(r) === 'reaction')).map((r) => [r.key, r.words]),
  );
  const areaOf = new Map(known.rooms.map((r) => [r.ref, r.area ?? undefined]));
  const areaAt = (ref: string, home = '') =>
    areaOf.get(ref) ??
    areaOf.get(at.get(ref) ?? '') ??
    (home.startsWith('area:') ? home.slice(5) : undefined);
  const made = refs.flatMap((ref): Thing[] => {
    const node = nodeOf(ref);
    const [kind, page] = [NODE.get(learnedBy(ref) ? 'spell' : node), pageOf(ref, node)];
    if (!kind || !page) return [];
    const home = known.story?.homes?.[ref]?.at;
    const where =
      placeOf(ref, known.story, known.rooms) ??
      (home?.startsWith('area:') ? areaName(home.slice(5)) : home || at.get(ref));
    return [
      {
        ...{ ref, key: keyOf(ref), kind, page, name: called(ref, kind.node) },
        // a rule's words say where it is, and a conversation's who with
        ...(where &&
          !['reaction', 'dialogue'].includes(node) && {
            where: where.includes('/') ? named(where) : where,
          }),
        ...(areaAt(ref, home) && { area: areaAt(ref, home) }),
      },
    ];
  });
  return apart([...made, ...noNode()]);
}
let kept: { of: unknown[]; all: Thing[]; by: Map<string, Thing> } | undefined;
/** Every thing, by name; read again when the world or the game drawn changes, not at each redraw. */
export function things() {
  const game = given?.canon?.();
  const of = [known.nodes, known.story, known.files, known.rooms, game, load('resources.json')];
  if (!kept || of.some((x, i) => x !== kept!.of[i])) {
    const all = read();
    kept = { of, all, by: new Map(all.map((t) => [t.ref, t])) };
  }
  return kept.all;
}
/** Thing `ref`; none for one with no page. */
export const thingOf = (ref: string) => (things(), kept!.by.get(copies.get(ref) ?? ref));
/** What `ref` is called, wherever Build names it. */
export const plain = (ref: string) => thingOf(ref)?.name ?? called(ref, nodeOf(ref));
/** The thing source file `file` holds, where it holds one. */
export const thingIn = (file: string) =>
  things().find(
    (t) =>
      [known.files[t.ref], t.ref].includes(file) ||
      `${t.ref}.json` === file.replace('areas/', 'area:'),
  );
/** What source file `file` is called: its thing's name, else what it holds; never a path or a key. */
export const fileSaid = (file: string) =>
  thingIn(file)?.name ?? fileName(file, known.files, known.story, known.rooms).replaceAll('_', ' ');
/** `text` in a sentence that is only read, as the way `run` opens. */
export const led = (text: string, key: string, run: () => void): Value => ({
  ...{ text, key, open: false, press: run, leads: run },
});
const WORLD = 'World settings'; // cartridge.json, by its page's name
/** What `f` (`npcs/bram.json:11`, or `npcs/bram` where the server knows no line) holds, by its name: a way to its page. */
function wayTo(f: string): string | Value {
  const at = f.replace(/:\d+$/, '');
  const world = /^(entry|world|cartridge\.json)$/.test(at); // before the files: a room may have the key `entry`
  const file = Object.values(known.files).find((v) => `/${v}`.endsWith(`/${at}.json`)) ?? at;
  const t = world ? { name: WORLD, page: 'def:cartridge.json', ref: undefined } : thingIn(file);
  if (!t) return fileSaid(file);
  return led(t.name, file, () => visit(t.page, t.ref));
}
/** A write's refusal `why` in the page's words: each file it names by its thing's name, once. */
export function inParts(why: string): (string | Value)[] {
  const users = /^.+ (?:is|are) still named by (.+): change those first$/.exec(why)?.[1];
  if (!users)
    return why.split(/([\w/-]+\.(?:json|cut|scene)\b(?::\d+)?)/).map((p, i) => (i % 2 ? wayTo(p) : p)); // prettier-ignore
  const named = users.split(', ').map(wayTo);
  const all = named.filter((p, i) => named.findIndex((o) => textOf(o) === textOf(p)) === i);
  const gap = (i: number) => (!i ? '' : i === all.length - 1 ? ' and ' : ', ');
  const change = `. Change ${all.length > 1 ? 'those' : 'that'} first.`;
  return ['Still used by ', ...all.flatMap((p, i) => [gap(i), p]), change];
}
/** The title of `file`'s page, which its Delete says too: its name alone, for the page says where it is; `fileSaid` for one with none. */
export const titled = (file: string) => {
  const ref = refOf(file, known.files);
  const name = ref && nameOf(ref, known.story, known.rooms);
  return !name || name === stem(file) ? fileSaid(file) : name;
};
known.titled = titled;
known.inParts = inParts;
/** Whose text key `key` (`npc.nell.idle.0`) is: the thing, and the name of its field. One of no kind (`reason.lux`) is the
 * only thing with that key, if one is. */
export function whose(key: string) {
  const [kind = '', own = '', ...part] = key.split('.');
  const all = things();
  const same = all.filter((t) => t.ref.endsWith(`/${own}`));
  const only = NODE.has(kind) || same.length > 1 ? undefined : same[0];
  const thing = all.find((t) => t.ref.endsWith(`:${kind}/${own}`)) ?? only;
  const said = part.join(' ').replaceAll('_', ' '); // the author's own key: no field's caption is meant by it
  return {
    thing,
    field: said,
    words: [thing?.name ?? own.replaceAll('_', ' '), said].filter(Boolean).join(' › '),
  };
}
/** What kind of thing `ref` is, in the author's word. */
export const kindOf = (ref: string) => (thingOf(ref)?.kind ?? NODE.get(nodeOf(ref)))?.one ?? '';
/** Opens thing `ref`; undefined, it has no page. */
export const leads = (ref: string) => {
  const t = thingOf(ref);
  return t && (() => visit(t.page, ref));
};
/** The name of thing `ref` in a sentence: a way to it, where it has a page. */
export const asName = (ref: string, go = leads(ref)): string | Value => {
  return go ? led(plain(ref), ref, go) : plain(ref);
};
const LATELY = 'loka-build-lately';
const stored = (): string[] => JSON.parse(globalThis.localStorage?.getItem(LATELY) ?? '[]');
const keep = (ids: string[]) => stores(LATELY, JSON.stringify([...new Set(ids)].slice(0, 20))); // mutate-skip: more than are shown, as some are no thing's
/** Remembers page `id` as the last opened; one that is no thing's, or several things', is never listed. */
export const visited = (id: string) => id.includes(':') && keep([id, ...stored()]);
/** The last `most` things opened, the latest first. */
export function lately(most = 5) {
  const by = new Map<string, Thing | undefined>();
  for (const t of things()) by.set(t.page, by.has(t.page) ? undefined : t).set(t.ref, t);
  return [...new Set(stored().flatMap((id) => by.get(id) ?? []))].slice(0, most);
}
