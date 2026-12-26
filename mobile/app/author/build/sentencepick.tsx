// size: allow 319, one picker: every part of it reads the same leaf

// The sentence's pickers (sentence.tsx): the verb's, grouped and searched; a word's own field; and the parts a
// sentence may still take. A pick writes one `/change`, and closes.
import { Text, TextInput, View } from 'react-native';
import { branchOf, pickKind } from '../../../../kernel/ts/play/card.ts';
import { picked, shapeOf } from '../../../../kernel/ts/play/generic.ts';
import { offered, takes, waits } from '../../../../kernel/ts/play/rules.ts';
import {
  GROUPS,
  OPEN,
  ousted,
  ONE_OF,
  say,
  tagOf,
  told,
  worded,
  type Piece,
} from '../../../../kernel/ts/play/say.ts';
import { choices, reachable } from '../../../../kernel/ts/play/world_card.ts';
import { buildType, space } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { field, INPUT, LABEL } from './form.tsx';
import {
  BUSY,
  drafts,
  drop,
  focusing,
  id,
  keep,
  opened,
  set,
  type At,
  type Obj,
  type Step,
} from './formwrite.ts';
import { pool } from './itemsaid.ts';
import { nameOf, oneName } from './refs.ts';
import { known } from './known.ts';
import { row } from './roomedit.tsx';
import { act } from './sheet.tsx';
import { wordKey, type Leaf } from './sentence.tsx'; // a cycle: read at render time only

export const WORDS = {
  search: 'Search',
  none: 'No match',
  drop: 'Remove this part',
  value: 'A number or a word',
  // a rule that runs later (waits.ex: it reads no event)
  late: 'After a wait, a rule cannot move anyone or anything, change a quest or a door, stop spawns, restock, trigger an event or end the conversation.',
  alone: 'After a wait, it can only be the player.', // its event, and whoever that was about, are gone
  // a part a sentence may still take
  part: {
    npc: 'a person',
    player: 'the player',
    item: 'an item',
    room: 'a room',
    barrier: 'a door',
    subject: 'who',
    with: 'toward a person',
    witness: 'seen by',
    plan: 'a whole group',
    tag: 'by tag',
    co_present: 'everyone here',
    at_least: 'a number',
    at_least_percent: 'a percent',
    lunar: 'moon',
    to: 'toward',
    escrow: 'paid with items',
    fact: 'kept as a fact',
    site: 'a site',
    answered: 'answered or not',
    hit: 'hit or miss',
  } as Record<string, string>,
};

/** A definition's written name, with its key when another has the same; undefined for one with none. */
export function names(kind: string, key: string) {
  const ref = known.nodes.find((n) => n.kind === kind && n.ref.endsWith(`/${key}`))?.ref;
  if (kind === 'resource')
    return pool((ref ? nameOf(ref, known.story, known.rooms) : key).replaceAll('_', ' '));
  return ref && nameOf(ref, known.story, known.rooms) !== key
    ? oneName(ref, known.files, known.story, known.rooms)
    : undefined;
}
/** Opens the picker kept under `key`, shutting any other; none, shuts it. */
export function openOnly(key?: string) {
  for (const k of [...opened]) if (k.startsWith('say ')) opened.delete(k);
  if (key) opened.add(key);
  known.redraw();
}
const done = (ok: Promise<boolean> | undefined, next?: string) =>
  void ok?.then((went) => went && openOnly(next));

/** Who event `v`, newly picked, waits for: the player alone, as in a new rule (templates.ex), not every villager who
 * walks in; a person kept from the old event stays. */
const who = (v: Obj) => v.event === 'entity_entered_room' && !v.npc && { player: true };
const ROOMED = ['entity_entered_room', 'rested'];
/** A branch's first value: what the old one shared, a reference its first key, and the one field of a set the
 * schema asks for beside its required ones. */
function start(l: Leaf, j: number) {
  const nodes = reachable(known.nodes, known.story, l.at.file);
  const props = (l.branches[j]!.properties ?? {}) as Record<string, Obj>;
  const key = (f: string) => {
    const list = closed(props[f], undefined, l.at); // a closed list's first (a door's `to`), never a room so named
    if (list) return list[0];
    const kind = pickKind([f]);
    return kind === 'resource' ? 'hp' : choices(kind, nodes)[0];
  };
  const v = picked(l.branches, j, l.v, l.at.defs, key) as Obj;
  const more: Record<string, Obj> = {
    has_tag: { subject: 'room' },
    resource_compare: { at_least: 1 },
    'barrier.set': { barrier: key('barrier') },
  };
  const extra = more[tagOf(v)];
  const need = extra && !Object.keys(extra).some((f) => ousted({ ...v, ...extra }, f).length);
  // these events need a room too, a rule the schema keeps on the reaction, not on the event: the Book's
  // ponytail: a rule with a `zone` takes none; switched to one of these it is refused until Room is removed
  const here = known.here() ?? '';
  const room = ROOMED.includes(String(v.event)) && !v.room;
  const at = room && (choices('room', nodes).includes(here) ? here : key('room'));
  return { ...(need && extra), ...v, ...(at ? { room: at } : {}), ...who(v) } as Obj;
}

const kindOf = (l: Leaf) => (l.at.kind ?? '').replace(/s$/, ''); // the file's dir is its node kind plural (`reactions`)
/** The branches the compiler takes at `l` that hold `asked`, by group; the present one always may stand. */
function offers(l: Leaf, asked: string) {
  const dir = kindOf(l);
  const now = branchOf(l.branches, l.v);
  const tags = l.branches.map((b) => {
    const p = b.properties as Record<string, { const?: unknown }>;
    return String((p.op ?? p.event)?.const);
  });
  const event = (op: string) => ({
    event: op,
    ...(tags.indexOf(op) !== now && who({ event: op })),
  });
  const reads = (op: string) => told(say(l.kind === 'when' ? event(op) : { op }, names, l.not));
  const groups = GROUPS[l.kind].map(([title, ops]) => {
    const its = ops.split(' ').filter((op) => {
      const j = tags.indexOf(op);
      if (j < 0 || (l.kind === 'then' && l.late && !waits(op) && j !== now)) return false;
      const fits = j === now || offered(l.branches[j] as never, dir);
      return fits && `${reads(op)} ${title}`.toLowerCase().includes(asked);
    });
    return [title, its] as const;
  });
  return { groups, tags, now, reads };
}
/** The picker of the part a new line needs and nothing could fill; of a set, its verb's: the parts it may take. */
function lacking(l: Leaf, next: Obj) {
  const lacks = (k: string) => next[k] === undefined;
  const [, need, set] = propsOf({ ...l, v: next });
  const f = need.find(lacks) ?? (set.length && set.every(lacks) ? '' : undefined);
  return f === undefined ? f : wordKey(l.at, l.added ?? l.path, f);
}
/** The verb's picker: every condition, event or step the compiler takes here, by group, as it would read. */
export function verbs(l: Leaf) {
  const key = wordKey(l.at, l.path);
  const asked = (drafts.get(key) ?? '').trim().toLowerCase();
  const { groups, tags, now, reads } = offers(l, asked);
  const pick = (op: string) => {
    if (tags.indexOf(op) === now) return openOnly();
    const next = start(l, tags.indexOf(op));
    drafts.delete(key);
    done(l.put(next) as Promise<boolean> | undefined, lacking(l, next));
  };
  return (
    <View key={`verbs ${key}`} style={{ paddingLeft: space.md }}>
      <TextInput
        accessibilityLabel={WORDS.search}
        placeholder={WORDS.search}
        placeholderTextColor={ink('dim')}
        style={INPUT}
        value={drafts.get(key) ?? ''}
        onChangeText={(t) => (drafts.set(key, t), known.redraw())}
      />
      {l.kind === 'then' && l.late ? noted(WORDS.late) : null}
      {groups.map(([title, its]) =>
        its.length ? (
          <View key={title}>
            <Text style={LABEL}>{title}</Text>
            {its.map((op) =>
              act(reads(op), () => pick(op), undefined, `branch ${op}`, tags.indexOf(op) === now),
            )}
          </View>
        ) : null,
      )}
      {groups.every(([, its]) => !its.length) ? noted(WORDS.none) : null}
    </View>
  );
}
const noted = (words: string) => (
  <Text style={{ ...buildType.note, color: ink('dim') }}>{words}</Text>
);

const propsOf = (l: Leaf) => {
  const b = l.branches[branchOf(l.branches, l.v)] ?? {};
  const all = (b.allOf ?? []) as { oneOf?: { required: string[] }[] }[];
  const one = all.flatMap((a) => a.oneOf?.flatMap((o) => o.required) ?? []); // of which it holds exactly one
  return [
    (b.properties ?? {}) as Record<string, Obj>,
    (b.required ?? []) as string[],
    one,
  ] as const;
};
/** The values a closed field takes; undefined for any other. */
function closed(node: Obj | undefined, value: unknown, at: At, late = false) {
  const [s] = shapeOf(node, value, at.defs, at.seen);
  // run later, the event and whoever it was about are gone (delayed.ex `subjective`, waits.ex `subjects`)
  const list = s.as === 'enum' ? s.options : s.as === 'const' ? [s.value] : undefined;
  if (list) return list.filter((o) => !(late && o === 'subject') || o === value);
  return s.as === 'scalar' && s.type === 'boolean' ? [true, false] : undefined;
}

/** Whether field `f` is a length of time, as say.ts words it. */
const timed = (l: Leaf, f: string) =>
  ['duration', 'seconds'].includes(f) || tagOf(l.v) === 'time_since';
/** One field of the line: a closed list in words, a fact's value, else the form's own field (a definition's
 * search, a number, a word). One of a set takes the others away in the same write. */
export function wordField(l: Leaf, f: string) {
  const [props, need, one] = propsOf(l);
  const path = [...l.path, f];
  const value = l.v[f];
  const gone = ousted(l.v, f).map((k) => ({ path: [...l.path, k], delete: true as const }));
  const at: At = { ...l.at, lasts: timed(l, f), pair: (o) => [...(l.at.pair?.(o) ?? o), ...gone] };
  const list = closed(props[f], value, at, l.late && l.kind === 'if');
  const without = say(
    Object.fromEntries(Object.entries(l.v).filter(([k]) => k !== f)),
    names,
    l.not,
  );
  const sets = ONE_OF[tagOf(l.v)] ?? []; // of a set, the open word may be another's: *the player*, once *anyone*
  const own = sets.some((s) => s.includes(f)) ? [f, ...sets.flat()] : [f];
  const open = own.flatMap((k) => without.filter((p) => p.field === k))[0]?.text ?? WORDS.drop; // *anyone*, *any room*
  const free = value !== undefined && !need.includes(f) && !one.includes(f);
  return (
    <View key={`field ${f}`} style={{ paddingLeft: space.md }}>
      {list
        ? list.length
          ? picks(l, path, at, list)
          : noted(WORDS.alone)
        : f === 'equals' || f === 'value'
          ? factValue(l, path, at)
          : field(at, path, props[f], value)}
      {free ? (
        <View style={{ ...row, paddingHorizontal: 0 }}>
          {act(
            open,
            () => done(drop(at, path, value) as Promise<boolean> | undefined),
            undefined,
            `open ${f}`,
          )}
        </View>
      ) : null}
    </View>
  );
}
const picks = (l: Leaf, path: Step[], at: At, list: unknown[]) => (
  <View key="picks" style={{ ...row, paddingHorizontal: 0 }}>
    {list.map((o) =>
      act(
        worded(tagOf(l.v), String(path.at(-1)), o, names, l.v),
        () => done(set(at, path, o)),
        undefined,
        `pick ${String(o)}`,
        o === l.v[String(path.at(-1))],
      ),
    )}
  </View>
);

/** A fact's value: yes, no, or typed, a number when it reads as one.
 * ponytail: the fact's own type is not read, so a value of another type is refused by the compile. */
function factValue(l: Leaf, path: Step[], at: At) {
  const key = id(at, path);
  const value = l.v[String(path.at(-1))];
  const shown = typeof value === 'boolean' || value === undefined ? '' : String(value);
  const write = () => {
    const t = drafts.get(key)?.trim();
    drafts.delete(key);
    if (!t || t === shown) return;
    const v = /^-?\d+$/.test(t) ? Number(t) : t.toLowerCase().replaceAll(' ', '_');
    void set(at, path, v, BUSY)?.then((ok) => (ok ? openOnly() : keep(key, t)));
  };
  return [
    picks(l, path, at, [true, false]),
    <TextInput
      key={`value ${shown}`}
      accessibilityLabel={WORDS.value}
      placeholder={WORDS.value}
      placeholderTextColor={ink('dim')}
      style={INPUT}
      defaultValue={drafts.get(key) ?? shown}
      onChangeText={(t) => void drafts.set(key, t)}
      {...focusing(key, write)}
    />,
  ];
}

/** The parts the sentence does not say yet, each opening its own field. */
export function absent(l: Leaf, pieces: Piece[]) {
  const [props] = propsOf(l);
  const said = (f: string) => pieces.some((p) => p.field === f) || OPEN[tagOf(l.v)]?.includes(f);
  return Object.keys(props)
    .filter((f) => f !== 'op' && f !== 'event' && l.v[f] === undefined && !said(f))
    .filter((f) => l.kind !== 'then' || takes(tagOf(l.v), f, kindOf(l)))
    .filter((f) => !l.late || waits(tagOf(l.v), f))
    .filter((f) => !(tagOf(l.v) === 'status.apply' && f === 'tag' && !l.v.co_present))
    .map((f) =>
      act(
        `＋ ${WORDS.part[f] ?? f.replaceAll('_', ' ')}`,
        () => openOnly(wordKey(l.at, l.path, f)),
        undefined,
        `part ${f}`,
      ),
    );
}
