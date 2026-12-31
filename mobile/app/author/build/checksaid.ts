// What Checks says (checks.tsx; docs/system/book-ui.md#author-mode): whose a refusal or a missing line is, by name, and its
// place there in words. The words are the compiler's (lib/loka/content/explain.ex), told by build.ts `checks`.
import { steps } from '../../../../kernel/ts/play/card.ts';
import { KINDS } from '../../../../kernel/ts/play/kinds.ts';
import { THEN } from '../../../../kernel/ts/play/say_words.ts';
import type { Message } from '../live.ts';
import { ownCaption } from './captions.ts';
import type { Step } from './formwrite.ts';
import { given } from './given.ts';
import { known } from './known.ts';
import { unmarked } from './lengths.ts';
import { unlinked, type Unlinked } from './linkword.tsx';
import { pathOf, sheetOf, type Todo } from './onward.tsx';
import { caption } from './order.ts';
import { stem } from './refs.ts';
import { fileSaid, plain, thingIn, thingOf, things, whose } from './things.ts';

const spaced = (key: string) => key.replaceAll('_', ' ');
/** In mid-sentence: `Description` is `description`; a name keeps its capital. */
export const low = (said: string) => said.charAt(0).toLowerCase() + said.slice(1);

/** A part of a sentence (sentence.tsx), which has no name of its own on the page: a step's words, a service's. */
function inSentence(own: Step[], i: number) {
  if (own[i] === 'steps') return 'Then';
  return own[i] === 'text' && ['steps', 'benefit'].some((k) => own.includes(k))
    ? 'Words'
    : undefined;
}
/** The field at `own` of a `kind`, with its place in a list; `whole` says each part of the thing it is in. */
function fieldIn(kind: string, own: Step[], whole = false) {
  const places = own.filter((s) => typeof s === 'number').map((n) => n + 1);
  const name = ownCaption(kind, own) ?? (own.length === 1 ? caption(own) : undefined);
  // under a key of the author's, or an exit's way: the line says whose it is
  const theirs = own.some((s, i) => own[0] === 'exits' || (typeof s === 'string' && !ownCaption(kind, own.slice(0, i + 1)))); // prettier-ignore
  const part = (s: Step, i: number) =>
    typeof s === 'number'
      ? s + 1
      : unmarked(ownCaption(kind, own.slice(0, i + 1)) ?? inSentence(own, i) ?? spaced(s));
  const from = own[0] === 'world' ? 1 : 0; // `world` is the page itself
  return name && !whole && !theirs ? [name, ...places].join(' ') : own.map(part).slice(from).join(' › '); // prettier-ignore
}
/** A thing a check is about, and the kind and path of the field there: in an area's one file, the thing in it. */
function placeOf(file: string, path: Step[]) {
  if (!/^areas\/\w+\.json$/.test(file) || path.length < 2) {
    const page = sheetOf(file).slice('def:'.length);
    const kind = file.split('/').at(-2) ?? stem(file);
    return { ref: thingIn(page)?.ref ?? page, name: fileSaid(page), kind, own: path };
  }
  const [kind, key] = [String(path[0]), String(path[1])];
  const node = KINDS.find((k) => k.dir === kind)?.node;
  const inside = things().find((t) => t.ref.endsWith(`:${node}/${key}`));
  const ref = inside?.ref ?? `${kind}/${key}`;
  return { ref, name: inside?.name ?? spaced(key), kind, own: path.slice(2) };
}

type Line = { key: string; field: string; at?: string; file?: string };
export type Missing = { ref: string; name: string; lines: Line[] };
/** The missing lines of `files`, then those of text keys `keys`, by the thing each is in. */
export function byThing(files: Todo[], keys: string[]): Missing[] {
  const all = new Map<string, Missing>();
  const add = (of: { ref: string; name: string }, line: Line) => {
    const one = all.get(of.ref) ?? { ref: of.ref, name: of.name, lines: [] };
    one.lines.push(line);
    all.set(of.ref, one);
  };
  const text = (key: string, more: object) => {
    const of = keyOf(key);
    add(of, { key, field: of.field, ...more });
  };
  for (const { file, placeholders } of files) {
    const at = (path: string) => ({ file, at: path });
    if (file === 'text.json') for (const p of placeholders) text(p, at(p));
    else if (!file.endsWith('.json'))
      for (const p of placeholders) add(placeOf(file, []), { key: p, field: p, ...at(p) }); // `line 3`
    else {
      const places = placeholders.map((p) => placeOf(file, pathOf(file, p)));
      const short = places.map((p) => `${p.name} ${fieldIn(p.kind, p.own)}`);
      places.forEach((p, i) => {
        const alike = short.indexOf(short[i]!) !== short.lastIndexOf(short[i]!);
        const key = `${file} ${placeholders[i]!}`;
        add(p, { key, field: low(fieldIn(p.kind, p.own, alike)), ...at(placeholders[i]!) });
      });
    }
  }
  for (const key of keys) text(key, {});
  return [...all.values()];
}
/** Text key `key`: the thing it is of, and its field, `words` where it names none (`combat.npc_hit`). */
export function keyOf(key: string) {
  const { thing, field, words } = whose(key);
  const own = field ? words.slice(0, -` › ${field}`.length) : words;
  const c = given?.canon?.() as { world?: { ending?: { afterword: string[] } } } | undefined;
  const at = c?.world?.ending?.afterword.indexOf(key) ?? -1; // its place there, not its key's number
  const line = at < 0 ? '' : `line ${at + 1}`;
  const said = key.startsWith('ending.afterword.') ? line : low(field);
  return { ref: thing?.ref ?? own, name: thing?.name ?? own, field: said || 'words' };
}

/** The field at `path` of `file`: the thing it is of, and what it is called there. */
export function fieldOf(file: string, path: Step[]) {
  if (file === 'text.json' && path.length === 1) return keyOf(String(path[0]));
  const hour = path.at(-1) === '#'; // an hour's own number (schedule.tsx): told of as the hour
  const { ref, name, kind, own } = placeOf(file, hour ? path.slice(0, -1) : path);
  return { ref, name, field: low(fieldIn(kind, own, true)) };
}

/** What each of the things in `all` is called there: its name; where two would read alike, its room with it, or things.ts's
 * number where they share that or have none, or both, or its kind. */
export function tellApart(all: { ref?: string; name?: string }[]) {
  const bare = (name: string) => name.replace(/ \(\d+ of \d+\)$/, ''); // without things.ts's number for a twin
  const roomed = (ref: string, name: string) => {
    const where = thingOf(ref)?.where;
    const room = where && known.rooms.some((r) => plain(r.ref) === where);
    return room ? `${bare(name)} in ${where}` : undefined;
  };
  // a thing of no page has its key as words for a name
  const named = new Map(all.flatMap(({ ref, name }) => (ref && name && thingOf(ref) ? [[ref, name] as const] : []))); // prettier-ignore
  const alone = (
    of: (ref: string, name: string) => string | undefined,
    ref: string,
    name: string,
  ) => [...named].filter(([r, n]) => of(r, n) === of(ref, name)).length < 2;
  return (ref: string, name: string) => {
    if (!named.has(ref) || alone((_, n) => bare(n), ref, name)) return name;
    const both = (r: string, n: string) => `${roomed(r, n) ?? bare(n)}${n.slice(bare(n).length)}`;
    const ways = [roomed, (_: string, n: string) => n, both];
    const way = ways.find((w) => w(ref, name) && alone(w, ref, name));
    return way?.(ref, name) ?? `${bare(name)} (${thingOf(ref)!.kind.one})`;
  };
}

/** The compiler's words with each thing it names by its name, and no schema path, file ending, or advice on folders and
 * commands, which Build has none of. */
export function tidy(words: string) {
  const named = (key: string) => {
    const bare = key.replace(/^[\w-]+@[\d.]+:/, '').replace(/\.json$/, '');
    if (isText(bare)) return `“${whose(bare).words}”`;
    const of = things().filter((t) => t.key === bare || t.ref.endsWith(`:${bare}`) || `/${known.files[t.ref]}`.endsWith(`/${bare}.json`)); // prettier-ignore
    return `“${of.length === 1 ? of[0]!.name : spaced(bare)}”`;
  };
  return words
    .replace(/\s*[^.]*\bschemas\/\S*/g, '')
    .replace(/[^.]*(`bin\/|\bareas\/)[^.]*\./g, '')
    .replace(/`([^`]+)`/g, (_, key: string) => named(key))
    .replace(/\b[\w-]+@[\d.]+:/g, '')
    .replace(/\.json\b/g, '')
    .trim();
}
type Diagnostic = {
  rel?: string;
  path?: string;
  words?: string;
  value?: string;
  severity?: string;
  code?: string;
};
export type Refused = {
  ref?: string;
  name?: string;
  said: string;
  warns: boolean;
  link?: Unlinked;
  unshown?: boolean; // Build has no page that shows its file
};
/** Whether Build has no page for a check's file: one it cannot read, one of no kind, which the compile refuses whole, or the
 * map's layout. */
const unshown = ({ rel, code = '' }: Diagnostic, path: Step[] | null) =>
  rel === 'layout.json' || (!path?.length && ['INVALID_JSON', 'UNKNOWN_FIELD'].includes(code));
const unlinkedSaid = (at: string, name: string) =>
  `No word of its ${at} leads to ${name}, so the player cannot press it.`;
/** A text's key (`npc.nell.idle.0`): the compiler's name for words, which no page shows. */
const TEXT = /^(?!(disposition|on|on_end|world)\.)[a-z]\w*(\.\w+)+$/;
/** Not the name of a step (`status.apply`), nor of a field in a thing (`on.room`). */
const isText = (said: string) => TEXT.test(said) && !Object.hasOwn(THEN, said);
/** What the compile refused or warns of, in the order of build.ts `checks`; one of no file is the whole world's. */
export const refused = (m: Pick<Message, 'diagnostics'>): Refused[] =>
  ((m.diagnostics ?? []) as Diagnostic[]).map((d) => {
    const path = steps(d.path ?? '', d.rel ?? '');
    const of = d.rel ? placeOf(d.rel, path ?? []) : undefined;
    const at = path && of ? of.own.length && low(fieldIn(of.kind, of.own, true)) : d.path;
    // `mass_grams` is not valid here: the line has named the field already
    const words = (d.words ?? '').replace(/^`(\w+)`/, (all, f) => (at && f === path?.at(-1) ? 'this' : all)); // prettier-ignore
    const missing = of?.ref ? unlinked(d.code, of.kind, of.ref, of.own, words) : undefined;
    const link = missing && { ...missing, name: tidy(`\`${missing.to}\``) };
    const said = tidy(words);
    const value = d.value && !isText(d.value) && tidy(`\`${d.value}\``);
    const its = link && of!.ref.endsWith(`/${link.to}`); // the thing the line begins with
    return {
      ...(of && { ref: of.ref, name: of.name }),
      said: link
        ? unlinkedSaid(at as string, its ? 'it' : link.name)
        : [at, value && !said.includes(value) && value, said].filter(Boolean).join(': '),
      warns: d.severity === 'warning',
      ...(link && { link }),
      ...(d.rel && unshown(d, path) && { unshown: true }),
    };
  });
