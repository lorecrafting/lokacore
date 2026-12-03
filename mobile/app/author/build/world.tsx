// The notebook's World tab (slices 6.1a-b, the panel's World button and card): the root files, then the
// populations, transports and barriers, each opening its def:<file> sheet, then each capability cartridge.json lacks with its Turn on; and the
// World card's block, which a root field the registry gives to world.tsx draws as (generic.tsx `claims`).
import { cloneElement, type ReactElement } from 'react';
import { Text, TextInput, View } from 'react-native';
import { pickKind } from '../../../../kernel/ts/play/card.ts';
import type { Shape } from '../../../../kernel/ts/play/generic.ts';
import {
  choices,
  newEntry,
  pickable,
  POOLS,
  reachable,
  refusePick,
  rootNames,
  ROOTS,
  worldFile,
} from '../../../../kernel/ts/play/world_card.ts';
import CAPS from '../../../../protocol/capability_registry.json' with { type: 'json' };
import { type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { block, INPUT } from './form.tsx';
import {
  BUSY,
  drafts,
  focusing,
  id,
  set,
  type At,
  type Block,
  type Ops,
  type Step,
} from './formwrite.ts';
import { ordered } from './refs.ts';
import { known } from './room.tsx';
import { ed, refusal, row, run } from './roomedit.tsx';
import { act, raise } from './sheet.tsx';

export const WORDS = {
  tab: 'World',
  on: (cap: string) => `Turn on ${cap}`,
  more: (n: number) => `+${n} more`,
};
const NODES = ['room', 'item', 'npc', 'transport']; // the kinds a compile's nodes hold (a long-list field)
const SHORT = 6; // a long-list field with this many keys or fewer offers them all; also the matches' cap
const FILES = ['cartridge.json', 'facts.json', 'resources.json', 'attributes.json', 'text.json']; // guard.ts ROOTS, the map's layout aside; the /story names none
type Read = (file: string) => { doc: unknown; was: string } | undefined;
type Cart = { requires?: { capabilities?: object } };

/** The World tab: each root file `read` finds, the story's world files, then the capabilities cartridge.json lacks. */
export function worldRows(read: Read) {
  const cart = read('cartridge.json');
  const caps = (cart?.doc as Cart | undefined)?.requires?.capabilities ?? {};
  return [
    refusal(),
    <View key="files" style={row}>
      {FILES.filter((f) => read(f)).map((f) => act(f, () => known.open(`def:${f}`)))}
    </View>,
    <View key="world" style={row}>
      {[...new Set(Object.values(known.files))]
        .filter((f) => worldFile(f) && !worldFile(f, true))
        .sort()
        .map((f) => act(f, () => known.open(`def:${f}`)))}
    </View>,
    <View key="caps" style={row}>
      {cart &&
        CAPS.filter((c) => !Object.hasOwn(caps, c.key)).map((c) =>
          act(
            WORDS.on(c.key),
            () =>
              void run(() =>
                ed.change([
                  'cartridge.json',
                  cart.was,
                  [{ path: ['requires', 'capabilities', c.key], value: c.version }],
                ]),
              ),
            undefined,
            `on ${c.key}`,
          ),
        )}
    </View>,
  ];
}

/** The World card's block (`read` a root file's doc): a resource or attribute's new entry is
 * `newEntry`'s; a cartridge field naming a resource or attribute picks the root files' keys only. */
export const world =
  (read: (file: string) => unknown): Block =>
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
    const named = rootKeys(read);
    // the keys this file may name (the panel's `reachable` list); a resource or attribute refuses at the sheet's top
    const nodes = reachable(known.nodes, known.story, at.file);
    const pick = (p: Step[], v: unknown) => {
      const got = pickable(p, nodes, named, v);
      return got && Object.hasOwn(named, got.kind) ? got : undefined;
    };
    const long = (a: At, p: Step[], v: unknown) => {
      const got = pickable(p, nodes, named, v);
      return got?.keys.length && NODES.includes(got.kind) ? ref(a, p, v as string, got) : undefined;
    };
    const gate = (o: Ops) =>
      o
        .map((x) =>
          typeof x.value === 'string' ? refusePick(pick(x.path, x.value), x.value) : undefined,
        )
        .find(Boolean) ?? at.gate?.(o);
    return block(
      { ...at, pick: (p, v) => pick(p, v)?.keys, long, gate },
      path,
      node,
      value,
      removable,
    );
  };

// a root file not read (yet, or at all) names no keys: its field stays free text, refusing nothing
const rootKeys = (read: (file: string) => unknown) => {
  const docs = ROOTS.map((r) => read(r.rel));
  return Object.fromEntries(Object.entries(rootNames(docs)).filter((_, i) => docs[i]));
};

/** A long field at `p` naming one of `got`'s keys, in their pick order and each by name (refs.ts). */
const ref = (at: At, p: Step[], v: string, got: { kind: string; keys: string[] }) =>
  field(
    id(at, p),
    String(p.at(-1)),
    v,
    { ...got, ...ordered(got.kind, got.keys, known.nodes, known.story, known.rooms, known.here()) },
    (k, b) => set(at, p, k, b),
  );

/** A source file's form's long field (`At.long`; `read` a root file's doc): a definition reference
 * (`DefinitionRef`) names a key of its field's kind (`pickKind`) the file may name; with none known
 * it stays typed. */
export const refs =
  (read: (file: string) => unknown) => (at: At, p: Step[], v: unknown, s: Shape) => {
    // a global ref's object keeps its own form
    if (
      s.as !== 'claimed' ||
      s.claim !== 'DefinitionRef' ||
      (v !== undefined && typeof v !== 'string')
    )
      return undefined;
    const kind = pickKind(p);
    const root = ROOTS.some((r) => r.field === `${kind}s`); // a resource or an attribute
    const keys = root
      ? rootKeys(read)[kind]
      : choices(kind, reachable(known.nodes, known.story, at.file));
    if (!keys) return undefined; // its root file unread: typed, refusing nothing
    const all = kind === 'resource' ? [...new Set([...POOLS, ...keys])] : keys;
    return all.length ? ref(at, p, v ?? '', { kind, keys: all }) : undefined;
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

const typing = drafts; // a long-list field's text since its last keystroke, until a write: kept over a web reload as a typed field's is (formwrite.ts)
const told = new Set<string>(); // the fields left holding a refused text: their polite line reads it
type Press = { onPressIn?: () => void };
// the field whose match press is taking the focus: its blur writes nothing. Set on pointerdown, which a
// browser sends before the blur (press-in comes 50 ms later); cleared by the write or the next focus, as
// a touch tap's pointerup and press-out also come before its blur.
// ponytail: a cancelled press or a Tab to a match goes unseen; the blur's relatedTarget would see it.
let pressing: string | undefined;

type Pick = { kind: string; keys: string[]; name?: (k: string) => string };
/** A field naming a definition, `key` its id: free typing that sends (`send`) only a key, refusing at
 * the field; its picks are named by `pick.name`, the key beneath. */
export function field(
  key: string,
  label: string,
  value: string,
  pick: Pick,
  send: (k: string, busy: string) => Promise<boolean> | undefined,
) {
  const text = typing.get(key);
  const no = text ? refusePick(pick, text) : undefined;
  const write = (k: string, busy = BUSY) => {
    pressing = undefined;
    typing.delete(key);
    told.delete(key);
    if (k === value) return known.redraw();
    // not written: a typed key is kept to write on leaving unless newer typing replaced it; a press says and keeps nothing
    void send(k, busy)?.then(
      (ok) => ok || !busy || typing.has(key) || void (typing.set(key, k), known.redraw()), // mutate-skip: the repaint; the harness re-renders on every read
    );
  };
  const small = (tone: 'danger' | 'dim') => ({ ...type.small, color: ink(tone) });
  return [
    input(key, label, value, text, pick.keys, write),
    no && !told.has(key) ? (
      <Text key={`no ${key}`} style={small('danger')}>
        {no}
      </Text>
    ) : null,
    <Text key={`told ${key}`} aria-live="polite" style={small('danger')}>
      {told.has(key) ? no : ''}
    </Text>,
    ...picks(key, value, pick, text ?? '', write),
  ];
}

/** The picks that match `text` by name or key, each named (its key beside a name), and how many more. */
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
    <View key={`picks ${key}`} style={row} onPointerDown={() => void (pressing = key)}>
      {(pick.keys.length <= SHORT ? pick.keys : shown).map((k) =>
        cloneElement(
          act(
            name(k),
            () => write(k, ''),
            undefined,
            k,
            k === value,
            name(k) === k ? undefined : k,
          ) as ReactElement<Press>,
          { onPressIn: () => void (pressing = key) }, // native: no pointerdown
        ),
      )}
    </View>,
    more > 0 ? (
      <Text key={`more ${key}`} style={{ ...type.small, color: ink('dim') }}>
        {WORDS.more(more)}
      </Text>
    ) : null,
  ];
}

/** The field's input: focus raises the sheet; blur writes an exact key, else holds its refusal. */
function input(
  key: string,
  label: string,
  value: string,
  text: string | undefined,
  keys: string[],
  write: (k: string) => void,
) {
  const kept = focusing(key, () => {
    const t = typing.get(key);
    if (pressing === key || t === undefined) return;
    if (t === '' || !keys.length || keys.includes(t))
      write(t || value); // emptied: the key shows again
    else (told.add(key), known.redraw());
  });
  return (
    <TextInput
      key={key}
      accessibilityLabel={label}
      value={text ?? value}
      style={INPUT}
      autoFocus={kept.autoFocus} // the field with the cursor when the web page reloaded
      onBlur={kept.onBlur}
      onFocus={(e) => {
        kept.onFocus();
        pressing = undefined;
        raise.full();
        (e.target as unknown as Element | null)?.scrollIntoView?.({ block: 'start' });
      }}
      onChangeText={(t) => {
        typing.set(key, t);
        told.delete(key);
        known.redraw();
      }}
    />
  );
}
