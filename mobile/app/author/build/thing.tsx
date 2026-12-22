// The Person and Item sheets, with placement, and the pencil after a person's or item's name that
// opens them (design §7, slice 2.2). Placement (card.ts `placement`,
// world_card.ts `choices`, picked from world.tsx `field`) is written by mapedit.ts `put`; no words are written here.
import { Text, View } from 'react-native';
import CAPS from '../../../../protocol/capability_registry.json' with { type: 'json' };
import { stock } from '../../../../kernel/ts/play/seed.ts';
import { placement, plain } from '../../../../kernel/ts/play/card.ts';
import { freeKey, nodeOf } from '../../../../kernel/ts/play/mapedit.ts';
import { choices, reachable } from '../../../../kernel/ts/play/world_card.ts';
import { space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { known, pen } from './room.tsx';
import { ed, foot, io, keptOpen, refusal, row, run } from './roomedit.tsx';
import { oneName, ordered } from './refs.ts';
import { field } from './world.tsx';
import { act, sheets, rare } from './sheet.tsx';
import { turned } from './choices.tsx';
import { inspected } from './inspected.tsx'; // a cycle: read at render time only
import { aimAt, id, opened, unaim, type At } from './formwrite.ts';

const WORDS = {
  edit: (key: string) => `Edit ${key}`,
  holder: { room: 'Room', npc: 'Person', item: 'Item' } as Record<string, string>,
  spawned: (by: string) => `Spawned by ${by}`,
  dialogue: '＋ Add dialogue',
  shop: 'Shop', // builder word (audit F8.1)
  // placeholders: the owner writes these words
  unput: 'Remove placement',
  fields: 'Fields',
};
type Dir = 'npcs' | 'items';
type Doc = Record<string, unknown>;
const docs = new Map<string, Doc>(); // each source file as last read
const fresh = new Set<string>(); // the files read under the latest /story
let of: unknown; // that /story: a new one reads each file again, showing the old until then
const chosen = new Map<string, string>(); // an item's holder kind picked (by `dir:key`), until it moves

/** The pencil after a person's or item's name (`npc.<key>.name`), which opens its sheet. */
export function thingPen(key: string | undefined, open: (id: string) => void) {
  const [, kind, k] = /^(npc|item)\.(\w+)\.name$/.exec(key ?? '') ?? [];
  return k ? pen(WORDS.edit(k), () => open(`${kind}:${k}`)) : undefined;
}

/** `file`'s JSON as last read; read again under a new /story, then the Book redraws. */
export function doc(file: string) {
  if (of !== known.files) (fresh.clear(), (of = known.files));
  if (!fresh.has(file)) {
    fresh.add(file);
    io.source(file)
      .then((got) => (docs.set(file, JSON.parse(got.bytes)), known.redraw()))
      .catch(() => {}); // gone or half-written since the /story: the next one reads it again
  }
  return docs.get(file);
}

const counts = new Map<string, number | undefined>(); // each file's referrers, under the latest /story
let counted: unknown; // that /story
/** How many definitions a delete of `file` would leave dangling (GET /users, the server's delete gate
 * find.ts `gate`, `extends` included); undefined until read, or when /users fails. Read again under a
 * new /story, then the Book redraws. */
export function referrers(file: string) {
  if (counted !== known.files) (counts.clear(), (counted = known.files));
  if (!counts.has(file)) {
    counts.set(file, undefined);
    known.api!(`/users?file=${encodeURIComponent(file)}`)
      .then(
        ([ok, left]) =>
          ok === 200 && (counts.set(file, (left as unknown[]).length), known.redraw()),
      )
      .catch(() => {}); // a failed /users (no list): unknown, Delete shows no count
  }
  return counts.get(file);
}

/** A person's or item's sheet: where it starts and, unless a spawn places it, a holder to move it to. */
const refOf = (dir: Dir, key: string) =>
  known.nodes.find((n) => n.kind === nodeOf(dir) && n.ref.endsWith(`/${key}`))?.ref;
const fileOf = (dir: Dir, key: string) => known.files[refOf(dir, key) ?? ''];
/** A `kind`'s `key` in words (loka-hcnlh.131): its name, else the key. */
const named = (kind: string, key: string) => {
  const ref = known.nodes.find((n) => n.kind === kind && n.ref.endsWith(`/${key}`))?.ref;
  return ref ? oneName(ref, known.files, known.story, known.rooms) : key;
};
function body(dir: Dir, key: string) {
  const file = fileOf(dir, key);
  const d = file && doc(file);
  const first = file && known.first(file); // read beside `d`, not after it
  if (!file || !d) return refusal();
  const text = { ...type.small, color: ink('dim'), paddingHorizontal: space.md };
  if (d.spawn_template !== undefined)
    return [
      refusal(),
      <Text key="spawned" style={text}>
        {WORDS.spawned(String(d.spawn_template))}
      </Text>,
      <View key="fields" style={row}>
        {act(WORDS.fields, () => known.open(`def:${file}`))}
      </View>,
    ];
  if (first === undefined) return refusal();
  const at = placement(d, dir);
  const now = { ...at, key: plain(at.key) ? at.key.key : at.key }; // an object ref shows its key
  return [
    refusal(),
    first,
    <Text
      key="summary"
      style={text}
    >{`${WORDS.holder[now.kind] ?? now.kind} · ${now.key === undefined ? '' : named(now.kind, String(now.key))}`}</Text>,
    now.kind === 'template' ? null : holderForm(dir, key, file, now),
    <View key="acts" style={row}>
      {now.key === undefined ? null : rare(WORDS.unput, () => void run(() => ed.unput(file, dir)))}
      {dir === 'npcs' ? act(WORDS.dialogue, () => talk(key), undefined, `dialogue ${key}`) : null}
      {dir === 'npcs' ? act(WORDS.shop, () => shop(key), undefined, `shop ${key}`) : null}
      {act(WORDS.fields, () => known.open(`def:${file}`))}
    </View>,
    foot(key, file, `${nodeOf(dir)}:${key}`, file ? referrers(file) : undefined),
  ];
}

/** A new dialogue spoken by person `key`, one Undo step (mapedit.ts `talk`), its sheet opened first
 * (as Add here's, loka-hcnlh.163), saying so when it turned conversations on. */
export const talk = (key: string) =>
  run(async () => {
    const name = freeKey('dialogue', nodeOf('dialogues'), known.nodes, []);
    // /new puts it at the root: guard.ts newRefused refuses a name any area holds
    const write = () => ed.talk(key, name).then((t) => t.on && turned.add(t.file));
    await keptOpen(known.open, `def:dialogues/${name}.json`, write);
  });

/** Shop for person `key` (audit F8.1): its Fields sheet at its shop, made first when it has none
 * (mapedit.ts `shop`: the coin and ware it lacks too, one Undo). One that extends another opens at
 * Add…, as the shop may be its parent's. */
export function shop(key: string) {
  const file = fileOf('npcs', key);
  if (!file) return;
  const d = doc(file);
  const sheet = `def:${file}`;
  const own = /(^|\/)npcs\//.test(file); // not in an area bundle, whose fields sit under its key
  if (d && !d.shop && d.extends === undefined && own) {
    const ref = refOf('npcs', key);
    const free = (kind: string) => freeKey(kind, kind, known.nodes, []);
    const item = stock(known.story?.graph.edges, ref)[0];
    const area = /^areas\/([^/]+)\//.exec(file)?.[1];
    aimAt(file, ['shop']);
    opened.add(id({ file } as At, ['shop']));
    const make = { file, key, area, item, commerce: COMMERCE };
    return void run(() =>
      keptOpen(known.open, sheet, () =>
        ed.shop({ ...make, free: { item: free('item'), resource: free('resource') } }),
      ).catch((e) => {
        if (!(e instanceof TypeError)) unaim(id({ file } as At, ['shop'])); // refused: no shop to scroll to
        throw e;
      }),
    );
  }
  if (d?.shop) (aimAt(file, ['shop']), opened.add(id({ file } as At, ['shop'])));
  else opened.add(id({ file } as At, ['+']));
  known.open(sheet);
}
const COMMERCE = CAPS.find((c) => c.key === 'commerce')!.version;

/** An item's holder kinds, then the holder field: a pick of the keys of that kind the file may
 * name, a press or an exact key moving it there. */
function holderForm(dir: Dir, key: string, file: string, now: { kind: string; key?: unknown }) {
  const holder = chosen.get(`${dir}:${key}`) ?? now.kind;
  const keys = choices(holder, reachable(known.nodes, known.story, file)).filter(
    (k) => holder !== 'item' || k !== key, // not inside itself (CONTAINMENT_CYCLE)
  );
  const move = (v: string, busy: string) =>
    run(() => ed.put(file, dir, holder, v).then(() => void chosen.delete(`${dir}:${key}`)), busy);
  return [
    dir === 'items' ? (
      <View key="kinds" style={row}>
        {['room', 'npc', 'item'].map((k) =>
          act(
            WORDS.holder[k],
            () => (chosen.set(`${dir}:${key}`, k), known.redraw()),
            undefined,
            k,
            k === holder, // the picked kind, said to a screen reader too
          ),
        )}
      </View>
    ) : null,
    field(
      `put:${dir}:${key}:${holder}`,
      WORDS.holder[holder],
      holder === now.kind ? String(now.key ?? '') : '',
      {
        kind: holder,
        ...ordered(holder, keys, known.nodes, known.story, known.rooms, known.here()),
      },
      move,
    ),
  ];
}

sheets.npc = {
  title: (key) => named('npc', key),
  body: (key) => [inspected(fileOf('npcs', key), refOf('npcs', key)), body('npcs', key)],
  file: (key) => fileOf('npcs', key),
};
sheets.item = {
  title: (key) => named('item', key),
  body: (key) => [inspected(fileOf('items', key), refOf('items', key)), body('items', key)],
  file: (key) => fileOf('items', key),
};
