// What lives where (docs/system/book-ui.md, Where each thing lives): on a room's page its rules, actions,
// details, spawns and restocks, one line each; on any other thing's, the rules that name it. Homes are the server's
// (kernel/ts/play/home.ts). A line opens the one place its thing is written.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { MapRoom } from '../../../../kernel/ts/play/map.ts';
import { freeKey } from '../../../../kernel/ts/play/mapedit.ts';
import { ruleSaid, say, told } from '../../../../kernel/ts/play/say.ts';
import { buildType, space } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { ink } from './build.ts';
import { aimAt, nameFirst, opened, set, toggle, type At, type Obj } from './formwrite.ts';
import { mute } from '../../../../kernel/ts/play/rules.ts';
import { note } from './note.tsx';
import { given, said } from './given.ts';
import { known } from './known.ts';
import { offeredBy } from './questways.ts'; // a cycle: read at render time only
import { bare, oneName } from './refs.ts';
import { ed, keptOpen, row, runNew } from './roomedit.tsx';
import { act, rare } from './sheet.tsx';
import { names } from './sentencepick.tsx';

const WORDS = {
  here: 'Rules and actions here',
  every: (what: string, area: string) => `${what} · in every room of ${area}`,
  then: (when: string, step: string) => `${when}: ${step}`,
  from: (what: string, behaviour: string) => `${what} · from ${behaviour}`,
  kinds: {
    action: 'Action',
    population: 'Spawns',
    replenish: 'Restock',
    transport: 'Transport',
    detail: 'Detail',
    quest: 'Quest',
  } as Record<string, string>,
  all: (n: number) => `All ${n}`,
  fewer: 'Show fewer',
  rule: 'Add rule',
  action: 'Add action',
  rules: 'Rules',
  mute: 'This rule changes the game and tells the player nothing.',
  quiet: 'Quiet',
};
const SHORT = 5; // a longer list folds after these. mutate-skip: uncalibrated design value
const NAMES = 12; // names beside each other take less room. mutate-skip: uncalibrated design value
/** A line of a list: its words, where it leads (nowhere: it is read), `dim` when not this thing's alone, what ends it. */
export type Row = { key: string; words: string; open?: () => void; dim?: boolean; end?: ReactNode };

const kindOf = (ref: string) => ref.slice(ref.indexOf(':') + 1, ref.lastIndexOf('/'));
const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);
/** An area's key in words. */
export const areaName = (key: string) => key[0]!.toUpperCase() + key.slice(1).replaceAll('_', ' ');
const nameOf = (ref: string) => oneName(ref, known.files, known.story, known.rooms);
const homes = () => Object.entries(known.story?.homes ?? {});
/** What lives with `at` (a ref or `area:<a>`), of `kinds`, in the engine's order. */
export const livesAt = (at: string, kinds = ['reaction']) =>
  homes().flatMap(([ref, h]) => (h.at === at && kinds.includes(kindOf(ref)) ? [ref] : []));

/** The file `ref` is written in: a copy's rule, its own, or its area's one file. */
export const fileOf = (ref: string) =>
  known.story?.homes?.[ref]?.from ?? known.files[ref] ?? known.story?.bundled?.[ref] ?? '';
export const opening = (ref: string) => () => known.open(`def:${fileOf(ref)}`);
type Rule = { on?: Obj; steps?: Obj[] };
const ruleOf = (ref: string) =>
  (given?.canon() as { reactions?: Record<string, Rule> } | undefined)?.reactions?.[ref];
/** Rule `ref`'s *when*, one of every room of an area naming no room. */
function whenOf(ref: string) {
  const { room: at, ...on } = ruleOf(ref)?.on ?? {};
  const every = at && known.story?.homes?.[ref]?.room;
  return every ? ruleSaid(on, names) : (known.story?.names?.[ref] ?? nameOf(ref));
}
/** Rules `refs` as lines: each its *when*; two with the same, what each first does too. */
export const ruleRows = (refs: string[]): Row[] =>
  refs.map((ref) => {
    const twin = refs.some((r) => r !== ref && whenOf(r) === whenOf(ref));
    const step = twin && ruleOf(ref)?.steps?.[0];
    const words = step ? WORDS.then(whenOf(ref), told(say(step, names))) : whenOf(ref);
    const by = known.story?.homes?.[ref]?.by;
    return { key: ref, words: by ? WORDS.from(words, by) : words, open: opening(ref), dim: !!by };
  });
/** Area `key`'s rules, one of every room once: its copies share a name. */
export function areaRules(key: string): Row[] {
  const seen = new Set<string>();
  const once = livesAt(`area:${key}`).filter((ref) => {
    const { rule } = known.story!.homes![ref]!;
    return !rule || (!seen.has(rule) && seen.add(rule));
  });
  return ruleRows(once);
}
/** The rules every room of an area runs, as `room` shows them. */
const shared = (room: string): Row[] =>
  homes().flatMap(([ref, h]) =>
    h.room === room
      ? ruleRows([ref]).map((r) => ({
          ...r,
          words: WORDS.every(r.words, areaName(h.at.slice('area:'.length))),
          dim: true,
        }))
      : [],
  );

/** What a restock or spawns brings: they have no name of their own. */
export function brings(ref: string) {
  const c = given?.canon() as Record<string, Record<string, Obj>> | undefined;
  const d = c?.populations?.[ref] ?? c?.replenish?.[ref];
  const of = [(d?.items as Obj[] | undefined)?.[0], d?.npc as Obj | undefined].find(Boolean);
  const name = of && names(String(of.kind), String(of.key));
  return name && bare(name); // where it comes in is its own place, said beside it
}
/** What of `kinds` lives with `at`, a line each. */
export const otherRows = (at: string, kinds: string[]): Row[] =>
  kinds.flatMap((kind) =>
    livesAt(at, [kind]).map((ref) => ({
      key: ref,
      words: `${WORDS.kinds[kind]}: ${brings(ref) ?? nameOf(ref)}`,
      open: opening(ref),
    })),
  );
/** Room `r`'s details, each opening its fields there. */
function details(r: MapRoom): Row[] {
  const rooms = (given?.canon() as { rooms?: Record<string, Obj> } | undefined)?.rooms;
  const all = Object.entries((rooms?.[r.ref]?.details ?? {}) as Record<string, { title?: string }>);
  return all.map(([k, d]) => {
    const title = d.title ? said(d.title) : '~';
    const open = () => {
      // in an area's one file, under its key
      const top = /^areas\/\w+\.json$/.test(r.file ?? '') ? ['rooms', r.key] : [];
      if (r.file) aimAt(r.file, [...top, 'details', k]);
      known.open(`def:${r.file}`);
    };
    const words = `${WORDS.kinds.detail}: ${unwritten(title) ? k.replaceAll('_', ' ') : title}`;
    return { key: `detail ${k}`, words, open };
  });
}

/** What of `rows` list `id` shows, and its fold when it holds more than `most`. */
function folded(id: string, rows: Row[], most: number) {
  const fold = `here ${id}`;
  const all = opened.has(fold);
  const more =
    rows.length > most &&
    act(all ? WORDS.fewer : WORDS.all(rows.length), () => toggle(fold), all, `all ${id}`);
  return [all ? rows : rows.slice(0, most), more] as const;
}
const line = (r: Row) =>
  !r.open ? (
    <Text key={r.key} style={{ ...buildType.note, color: ink('dim') }}>
      {r.words}
    </Text>
  ) : r.dim ? (
    rare(r.words, r.open, r.key)
  ) : (
    act(r.words, r.open, undefined, r.key)
  );
/** `rows`, one line each, folded past `most`; `id` keeps its own fold. */
export function listed(id: string, rows: Row[], most = SHORT): ReactNode[] {
  const [some, more] = folded(id, rows, most);
  return [
    ...some.map((r) => (
      <View key={r.key} style={row}>
        {line(r)}
        {r.end}
      </View>
    )),
    more && (
      <View key={`all ${id}`} style={row}>
        {more}
      </View>
    ),
  ];
}
/** Names, beside each other, folded past a dozen. */
export function beside(id: string, rows: Row[]) {
  const [some, more] = folded(id, rows, NAMES);
  return (
    <View key={`beside ${id}`} style={row}>
      {some.map(line)}
      {more}
    </View>
  );
}
export const heading = (words: string) => (
  <Text key={`head ${words}`} accessibilityRole="header" style={HEAD}>
    {words}
  </Text>
);
const HEAD = {
  ...buildType.heading,
  color: ink('dim'),
  paddingHorizontal: space.md,
  paddingTop: space.lg,
} as const; // mutate-skip: layout

/** A new rule or action, its sheet open before its writes, whose compile may reload the Book between them: its key, and whether it is made. */
function make(
  kind: 'reactions' | 'actions',
  area: string | null,
  write: (name: string) => Promise<unknown>,
  words?: number,
) {
  const node = kind === 'actions' ? 'action' : 'reaction';
  // a rule of every room is in the game only as its copies, but its name is taken
  const taken = Object.values(known.story?.homes ?? {}).flatMap((h) => h.rule ?? []);
  const name = freeKey(kind === 'actions' ? 'action' : 'rule', node, known.nodes, taken);
  const file = `${area ? `areas/${area}/` : ''}${kind}/${name}.json`;
  const page = () => keptOpen(known.open, `def:${file}`, () => write(name));
  const made = runNew(() => (nameFirst(file, words), page()));
  return { name, made };
}
/** Adds a rule that waits for `on`; with `zone`, one for every room of that area. */
export const addRule = (area: string | null, on: object, zone?: string) =>
  act(
    WORDS.rule,
    () => make('reactions', area, (name) => ed.rule(name, area, on, zone)),
    undefined,
    `rule ${JSON.stringify(on)}`,
  );

/** Makes a rule that waits for `on`, its other fields as `rest` has them, its step `words` the one that shows some. */
export const newRule = (area: string | null, on: object, rest: object, words?: number) =>
  make('reactions', area, (name) => ed.rule(name, area, on, undefined, rest), words);

/** Adds a rule about person or item `key`, to be changed there: of a person, their coming into `room`, their own. */
export const ruleFor = (kind: 'npc' | 'item', key: string, area: string | null, room?: string) =>
  addRule(
    area,
    kind === 'npc'
      ? { event: 'entity_entered_room', npc: key, room: room ?? known.rooms[0]?.key }
      : { event: 'item_acquired', item: key },
  );
/** Under a definition's fields: a silent rule's question (kernel/ts/play/rules.ts `mute`), and the rules that live with it. */
export function afterFields(at: At, doc: Obj, ref?: string): ReactNode {
  if (at.kind === 'reactions' && mute(doc))
    return (
      <View key="mute" style={row}>
        {note(WORDS.mute)}
        {act(WORDS.quiet, () => void set(at, ['silent'], true))}
      </View>
    );
  const rows = ref ? [...ruleRows(livesAt(ref)), ...otherRows(ref, ['replenish'])] : [];
  return rows.length ? [heading(WORDS.rules), ...listed(ref!, rows)] : null;
}

/** The quests a thing in room `ref` offers. */
const quests = (ref: string) =>
  offeredBy(ref).map((q) => ({ ...q, words: `${WORDS.kinds.quest}: ${q.words}` }));

/** All that lives in room `r`, its doors' rules first. */
function lives(r: MapRoom): Row[] {
  const doors = known.nodes.filter(
    (n) => n.kind === 'barrier' && r.exits.some((e) => e.barrier === keyOf(n.ref)),
  );
  const rules = [r.ref, ...doors.map((d) => d.ref)].flatMap((at) => livesAt(at));
  return [
    ...ruleRows(rules),
    ...shared(r.ref),
    ...otherRows(r.ref, ['action', 'population', 'replenish', 'transport']),
    ...details(r),
    ...quests(r.ref),
  ];
}
const ONE: Record<string, string> = {
  reaction: 'rule',
  population: 'spawn',
  replenish: 'restock',
};
/** What lives in room `r`, counted by kind: `2 rules`, `1 detail`. */
export function counted(r: MapRoom) {
  const n = new Map<string, number>();
  for (const { key } of lives(r)) {
    const kind = key.startsWith('detail ') ? 'detail' : kindOf(key);
    n.set(kind, (n.get(kind) ?? 0) + 1);
  }
  return [...n].map(([kind, many]) => `${many} ${ONE[kind] ?? kind}${many === 1 ? '' : 's'}`);
}

/** What adds a rule or an action to room `r`. */
export function addsHere(r: MapRoom) {
  const add = (kind: 'reactions' | 'actions', label: string) =>
    act(
      label,
      () => make(kind, r.area, (name) => ed.here(kind, name, r)),
      undefined,
      `add ${kind}`,
    );
  return [add('reactions', WORDS.rule), add('actions', WORDS.action)];
}
/** Room `r`'s part of its page: what lives here, and `adds`, what an author adds here. */
export function happens(r: MapRoom, adds = true): ReactNode {
  const all = lives(r);
  if (!adds && !all.length) return null;
  return (
    <View key="happens" testID="loka-happens">
      {heading(WORDS.here)}
      {listed(r.ref, all)}
      {adds && <View style={row}>{addsHere(r)}</View>}
    </View>
  );
}
