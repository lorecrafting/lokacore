// size: allow 410, a named field: its picks, its New, its typing and its refusal in one place
// The World card's block (slices 6.1a-b), which a root field the registry gives to
// world.tsx draws as (generic.tsx `claims`), and its long-list field; the World tab is worldtab.tsx's.
import { cloneElement, type ReactElement } from 'react';
import { Text, TextInput, View } from 'react-native';
import { pickKind } from '../../../../kernel/ts/play/card.ts';
import type { Shape } from '../../../../kernel/ts/play/generic.ts';
import {
  choices,
  newEntry,
  pickable,
  reachable,
  refusePick,
  rootNames,
  ROOTS,
} from '../../../../kernel/ts/play/world_card.ts';
import { buildType } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { zoneField } from './areapick.tsx';
import { castKind } from './cast.ts';
import { wordsOf } from './conversation.tsx';
import { block, INPUT } from './form.tsx';
import {
  type Aimed,
  fitting,
  inside,
  killing,
  lacking,
  patterns,
  pooled,
  runs,
  sold,
  sort,
} from './fits.ts';
import { KINDS, makes } from '../../../../kernel/ts/play/kinds.ts';
import {
  BUSY,
  drafts,
  focusing,
  id,
  makes as newFor,
  keep,
  mine,
  sends,
  set,
  still,
  typeIn,
  type At,
  type Block,
  type Ops,
  type Step,
} from './formwrite.ts';
import { COMMANDS } from '../../../../kernel/ts/play/allowed.ts';
import { KEYED, NAMED, nodeOf } from '../../../../kernel/ts/play/keys.ts';
import { offers, ordered } from './refs.ts';
import { asks, conflicts } from './theirs.tsx';
import { CARET } from './hold.ts';
import { known } from './known.ts';
import { note } from './note.tsx';
import { row, tell } from './roomedit.tsx';
import { act } from './sheet.tsx';
import { ownCaption } from './captions.ts';
import { caption } from './order.ts';

export const WORDS = {
  more: (n: number) => `Type a name to find ${n} more.`,
  make: (one: string) => `New ${one}`,
  first: (one: string, field: string) => `Type the name first, in ${field}, then press New ${one}.`,
  sold: 'Only what this person starts with can be sold. To add an item, open its page, press Everything else, then All settings, and set Where it starts to this person. Or make a new one here.',
  fence: 'Only what a person starts with can be sold here as stolen.',
  unheld: (item: string) => `This person does not start with “${item}”, so it cannot be sold here.`,
  unowned: (item: string) => `Nobody starts with “${item}”, so it cannot be sold here as stolen.`,
  already: (item: string) => `This shop sells “${item}” already.`,
};
const NODES = ['room', 'item', 'npc', 'transport']; // the kinds a compile's nodes hold (a long-list field, as a resource or an attribute is)
const SHORT = 6; // a long-list field with this many keys or fewer offers them all; also the matches' cap

/** The World card's block (`read` a root file's doc): a resource or attribute's new entry is
 * `newEntry`'s; a cartridge field naming a resource or attribute picks the root files' keys only. */
export const world =
  (read: Read): Block =>
  (at, path, node, value, removable) => {
    const root = ROOTS.find((r) => r.rel === at.file);
    if (root)
      return block(
        { ...at, fresh: (p, k) => (p.length === 1 ? newEntry(root, k) : undefined) },
        path,
        node,
        value,
        removable,
      );
    return block(naming(read)(at), path, node, value, removable);
  };
/** `at` with each field that names a thing picking its keys, a root file's read by `read`. */
export const naming =
  (read: Read) =>
  (at: At): At => {
    const named = rootKeys(read);
    // the keys this file may name (world_card.ts `reachable`); a resource or attribute refuses at the sheet's top
    const nodes = reachable(known.nodes, known.story, at.file);
    const pick = (p: Step[], v: unknown) => {
      const got = pickable(p, nodes, named, v);
      return got && Object.hasOwn(named, got.kind) ? got : undefined;
    };
    const long = (a: At, p: Step[], v: unknown, s: Shape) => {
      const got = pickable(p, nodes, named, v);
      return got && (NODES.includes(got.kind) || Object.hasOwn(named, got.kind))
        ? ref(read, a, p, (v as string) ?? '', got)
        : refs(read)(a, p, v, s);
    };
    const gate = (o: Ops) =>
      o
        .map((x) =>
          typeof x.value === 'string' ? refused(pick(x.path, x.value), x.value) : undefined,
        )
        .find(Boolean) ?? at.gate?.(o);
    return { ...at, long, gate };
  };

// the world's things not read yet, none is called wrong: the compiler says
const refused = (pick: ReturnType<typeof pickable>, k: string) =>
  pick?.keys.length || known.story ? refusePick(pick, k) : undefined;
// a root file not read (yet, or at all) names no keys: its field stays free text, refusing nothing
const rootKeys = (read: Read) => {
  const docs = ROOTS.map((r) => read(r.rel));
  return Object.fromEntries(Object.entries(rootNames(docs)).filter((_, i) => docs[i]));
};

type Read = (file: string) => unknown;
/** Those of `got`'s keys the field at `p` takes. */
const fits = (read: Read, at: At, p: Step[], got: { kind: string; keys: string[] }) => {
  const { path, doc, file } = inside(at, p, read(at.file));
  return fitting(path, got.kind, got.keys, known.story?.facts, doc, file);
};
/** Why a shop does not offer the item of `all` that a text names, `why` by its key. */
const leftOut =
  (all: Pick, why: (k: string) => 'already' | 'unowned' | 'unheld') => (text: string) => {
    const k = keyed(all, text);
    return all.keys.includes(k) ? WORDS[why(k)](all.name!(k)) : undefined;
  };
/** A long field at `p` naming one of `got`'s keys, in their pick order and each by name (refs.ts). */
const ref = (
  read: Read,
  at: At,
  p: Step[],
  v: string,
  got: {
    kind: string;
    keys: string[];
    nodes?: typeof known.nodes;
    name?: (k: string) => string;
    only?: boolean;
  }, // `only`: none can be made here
) => {
  const label = ownCaption(at.kind, p.slice(at.entry ?? 0), v) ?? caption(p, v);
  const keys = fits(read, at, p, got);
  const { path, doc } = inside(at, p, read(at.file));
  const stolen = (doc as any)?.shop?.offers?.[path[2]!]?.stolen;
  const nodes = got.nodes ?? known.nodes;
  const order = (all: string[]) => ordered(got.kind, all, nodes, known.story, known.rooms, known.here()); // prettier-ignore
  const why = (k: string) =>
    !lacking(path, [k], doc, at.file) ? 'already' : stolen ? 'unowned' : 'unheld';
  const drawn = field(
    id(at, p),
    label,
    v,
    {
      kind: got.kind,
      ...order(keys),
      ...(sold(path, doc) && { left: leftOut({ kind: got.kind, ...order(got.keys) }, why) }),
      ...(got.name && { name: got.name }),
      add: got.only ? undefined : maker(at, p, got.kind, read(at.file), label),
    },
    (k, b) => set(at, p, k, b),
  );
  if (!lacking(path, got.keys, doc, at.file)) return drawn;
  return [...drawn, note(stolen ? WORDS.fence : WORDS.sold)];
};

const made = new Map(
  KINDS.filter((k) => makes(k) && (KEYED.includes(k.dir) || !NAMED.includes(k.dir))).map((k) => [
    k.node,
    k,
  ]),
);
/** The New button of a field at `p` naming a `kind`, for a kind New makes; one whose key is its name takes what is typed there. */
const maker = (at: At, p: Step[], kind: string, doc: unknown, label: string) => {
  const k = killing(p, kind) ? undefined : made.get(kind); // a new person fights nobody
  const go = () => {
    const named = KEYED.includes(k!.dir) ? (drafts.get(id(at, p))?.trim() ?? '') : undefined;
    return named === '' ? tell(WORDS.first(k!.one, label)) : void newFor(at, p, k!, doc, named);
  };
  return k && { one: k.one, go };
};

/** The definition the field at `p` is in. */
const its = (at: At, p: Step[], read: Read) => inside(at, p, read(at.file)).doc;
/** A conversation's field naming its cast, read as the thing itself, or a riddle's answer, by its words. */
function talked(read: Read, at: At, p: Step[], v: unknown, own: Step[]) {
  if (at.kind !== 'dialogues') return undefined;
  const cast = castKind(own);
  if (cast) {
    // read and picked as the thing itself; turns.ts keeps its place in the cast
    const { roles } = (its(at, p, read) ?? {}) as { roles?: Record<string, Record<string, string>> }; // prettier-ignore
    const now = roles?.[String(v)]?.[cast] ?? (v as string) ?? '';
    return ref(read, at, p, now, { kind: cast, keys: choices(cast, reachable(known.nodes, known.story, at.file)) }); // prettier-ignore
  }
  if (own.join() !== 'riddle,choice_id') return undefined;
  const { choices: all = {} } = its(at, p, read) as {
    choices?: Record<string, { label?: unknown }>;
  };
  return ref(read, at, p, v as string, {
    kind: 'answer',
    keys: Object.keys(all),
    name: (k) => wordsOf(all[k]?.label) || k,
    only: true,
  });
}

/** A source file's form's long field (`At.long`; `read` a root file's doc): a definition reference
 * (`DefinitionRef`) names a key of its field's kind (`pickKind`) the file may name; with none known
 * it stays typed. */
export const refs = (read: Read) => (at: At, p: Step[], v: unknown, s: Shape) => {
  // where an hour or a case of it sends them, written as the room's key alone
  const own = p.slice(at.entry ?? 0);
  const alone = own.length === 2 || typeof p.at(-1) === 'number';
  const hour = at.kind === 'npcs' && own[0] === 'daily_schedule' && alone && typeof v === 'string';
  if (at.kind === 'rooms' && own.length === 4 && own[2] === 'actions')
    return ref(read, at, p, (v as string) ?? '', { kind: 'action', ...offers(known.nodes) });
  if (at.kind === 'statuses' && own.length === 2 && ['blocks', 'allows'].includes(String(own[0])))
    return ref(read, at, p, (v as string) ?? '', { kind: 'command', keys: COMMANDS });
  if (at.kind === 'actions' && own.join() === 'command')
    return ref(read, at, p, (v as string) ?? '', { kind: 'command', keys: runs(v), only: true });
  if (at.kind === 'reactions' && own.join() === 'on,action' && typeof (v ?? '') === 'string')
    return ref(read, at, p, (v as string) ?? '', { kind: 'action', keys: choices('action', known.nodes), only: true }); // prettier-ignore
  if (at.kind === 'reactions' && own.join() === 'zone') return zoneField(read, at, p, v as string);
  const said = talked(read, at, p, v, own);
  if (said) return said;
  const doc = its(at, p, read) as Aimed;
  if (own.join() === 'extends' && (v === undefined || typeof v === 'string'))
    return ref(read, at, p, v ?? '', {
      kind: nodeOf(at.kind!),
      keys: patterns({ ...at, file: inside(at, p, doc).file }, doc),
      only: at.kind === 'reactions' || ['spell', 'command'].includes(sort(doc) ?? ''), // New's is another sort
    });
  // a global ref's object keeps its own form; a status it gives may be its bare key
  const bare = hour || (own.at(-2) === 'applies' && s.as === 'scalar');
  if (
    !(bare || (s.as === 'claimed' && s.claim === 'DefinitionRef')) ||
    (v !== undefined && typeof v !== 'string')
  )
    return undefined;
  const kind = hour ? 'room' : pickKind(p);
  const root = ROOTS.some((r) => r.field === `${kind}s`); // a resource or an attribute
  const keys = root
    ? rootKeys(read)[kind]
    : choices(kind, reachable(known.nodes, known.story, at.file));
  if (!keys) return undefined; // its root file unread: typed, refusing nothing
  return ref(read, at, p, v ?? '', pooled(read, at.kind, own, kind, keys, doc));
};

/** `keys` matching `text` by key or `name`, case ignored: the equal, then those starting with it, then
 * those containing it, each in list order; the first SHORT, and how many more. */
export function matches(keys: string[], text: string, name = (k: string) => k) {
  const t = text.toLowerCase();
  // a key's tier: its key or name equal to the text, else starting with it, else containing it
  const tier = (k: string) =>
    Math.min(
      ...[k, name(k)].map((w) => {
        const l = w.toLowerCase();
        return l === t ? 0 : l.startsWith(t) ? 1 : l.includes(t) ? 2 : 3;
      }),
    );
  const all = [0, 1, 2].flatMap((n) => keys.filter((k) => tier(k) === n));
  return { shown: all.slice(0, SHORT), more: Math.max(0, all.length - SHORT) };
}

// a long-list field's text since its last keystroke is in formwrite `drafts` until a write, kept over a web reload
const told = new Set<string>(); // the fields left holding a refused text: their polite line reads it
type Press = { onPressIn?: () => void };
// the field whose match press is taking the focus: its blur writes nothing. Set on pointerdown, which a
// browser sends before the blur (press-in comes 50 ms later); cleared by the write or the next focus, as
// a touch tap's pointerup and press-out also come before its blur.
// ponytail: a cancelled press or a Tab to a match goes unseen; the blur's relatedTarget would see it.
let pressing: string | undefined;

type Pick = {
  kind: string;
  keys: string[];
  name?: (k: string) => string;
  add?: { one: string; go: () => void }; // New, where a thing of the kind can be made
  left?: (text: string) => string | undefined; // why what `text` names is not one of `keys`
};
/** The key `text` names in `pick` (no two names there differ by case alone: refs.ts), before any it is the key of; itself
 * where none has that name. */
const keyed = ({ keys, name }: Pick, text: string) =>
  keys.find((k) => name?.(k).toLowerCase() === text.trim().toLowerCase()) ?? text;
/** A field naming a definition, `key` its id, shown by its name (`pick.name`): typing a name or a key sends (`send`) its key,
 * and any other is refused at the field. */
// size: allow 47, one field: its draft, what it says of it, its write and its box read one another
export function field(
  key: string,
  label: string,
  value: string,
  pick: Pick,
  send: (k: string, busy: string) => Promise<boolean> | undefined,
) {
  const shown = value && pick.name ? pick.name(value) : value;
  still(key, shown); // what it was typed over, and whether it was saved as the page went
  const text = drafts.get(key);
  const none = text ? refused(pick, keyed(pick, text)) : undefined;
  const no = none && (pick.left?.(text!) ?? none);
  const write = (k: string, busy = BUSY) => {
    pressing = undefined;
    drafts.delete(key);
    told.delete(key);
    if (k === value) return known.redraw();
    // not written: a typed key is kept to write on leaving unless newer typing replaced it; a press says and keeps nothing
    const v = pick.name?.(k) ?? k;
    void sends(send(k, busy), { key, v, was: shown })?.then((ok) =>
      ok ? mine(key, shown, v) : busy && keep(key, v, key, shown),
    );
  };
  const leave = () => {
    const t = drafts.get(key);
    if (pressing === key || t === undefined) return;
    if (conflicts(key, shown)) return known.redraw(); // kept, and asked about below
    const k = keyed(pick, t);
    if (t === '' || pick.keys.includes(k))
      write(t === '' ? value : k); // emptied: the key shows again
    else (told.add(key), known.redraw());
  };
  const small = (tone: 'danger' | 'dim') => ({ ...buildType.note, color: ink(tone) });
  return [
    input(key, label, text ?? shown, leave),
    no && !told.has(key) ? (
      <Text key={`no ${key}`} style={small('danger')}>
        {no}
      </Text>
    ) : null,
    <Text key={`told ${key}`} aria-live="polite" style={small('danger')}>
      {told.has(key) ? no : ''}
    </Text>,
    no ? null : asks(key, key, shown, leave),
    ...picks(key, value, pick, text ?? '', write),
  ];
}

/** The picks that match `text` by name or key, each by its name, and how many more. */
function picks(
  key: string,
  value: string,
  pick: Pick,
  text: string,
  write: (k: string, busy: string) => void,
) {
  const name = pick.name ?? ((k: string) => k);
  const { shown, more } = matches(pick.keys, text, name); // untouched: the list's first SHORT
  return [
    <View
      key={`picks ${key}`}
      style={{ ...row, paddingHorizontal: 0 }}
      onPointerDown={() => void (pressing = key)}
    >
      {(pick.keys.length <= SHORT ? pick.keys : shown).map((k) =>
        cloneElement(
          act(name(k), () => write(k, ''), undefined, k, k === value) as ReactElement<Press>,
          { onPressIn: () => void (pressing = key) }, // native: no pointerdown
        ),
      )}
      {pick.add &&
        cloneElement(
          act(WORDS.make(pick.add.one), pick.add.go, undefined, 'make') as ReactElement<Press>,
          { onPressIn: () => void (pressing = key) },
        )}
    </View>,
    more > 0 ? (
      <Text key={`more ${key}`} style={{ ...buildType.note, color: ink('dim') }}>
        {WORDS.more(more)}
      </Text>
    ) : null,
  ];
}

/** The field's input: blur writes an exact key, else holds its refusal. */
function input(key: string, label: string, value: string, leave: () => void) {
  const kept = focusing(key, leave);
  return (
    <TextInput
      key={key}
      accessibilityLabel={label}
      value={value}
      style={INPUT}
      autoFocus={kept.autoFocus} // the field with the cursor when the web page reloaded
      {...CARET}
      {...({ dataSet: kept.dataSet, ref: kept.ref } as object)} // Escape and Checks find it; its caret
      onBlur={kept.onBlur}
      onFocus={(e) => {
        kept.onFocus();
        pressing = undefined;
        (e.target as unknown as Element | null)?.scrollIntoView?.({ block: 'start' });
      }}
      onChangeText={(t) => {
        typeIn(key, key, t);
        told.delete(key);
        known.redraw();
      }}
    />
  );
}
