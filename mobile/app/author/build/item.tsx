// What an item's own page has beside its fields (thing.tsx; docs/system/book-ui.md, An item's parts): the Add…
// of what it is not yet, and those of an open part.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { ownCaption } from './captions.ts';
import { formOf, type Form } from './first.tsx';
import { given } from './given.ts';
import { id as idOf, opened, type At, type Obj } from './formwrite.ts';
import { addsKey, ITEM } from './itempage.tsx'; // a cycle: read at render time only
import { itemSaid, type Named, type Piece } from './itemsaid.ts';
import { known } from './known.ts';
import { doorNamed } from './leads.ts';
import type { Own } from './thing.tsx';
import { itemPart, STARTS, type Part } from './parts.ts';
import { add } from './person.tsx'; // a cycle: read at render time only
import { joined } from './personsaid.ts';
import { keyOf } from './refs.ts';
import { reveals } from './reveal.ts';
import { row } from './roomedit.tsx';
import { greyed } from './sheet.tsx';

const called = (field: string) => ownCaption('items', [field]);
/** What a start waits for beyond kernel allowed.ts, and the words that say it: a field of the item, or a thing of the
 * world it must name (seed.ts starts it with none). None for one that extends another: its parent may have it. */
function lacks(f: Form | null | undefined, field: string) {
  const { doc = {}, at } = f ?? {};
  if (doc.extends !== undefined || doc.abstract || Object.hasOwn(doc, field)) return undefined;
  if (doc.edible) return undefined; // food is nothing else (food.ex valid?)
  if (field === 'weapon' && doc.slot !== 'wield' && !doc.bandage)
    return 'add Equipment first, worn on “wield”';
  if (field === 'vessel' && doc.mass_grams === undefined && !templated(doc))
    return 'add its weight first, under Weight and tags';
  if (at?.mech?.blocked.some((b) => b.field === field) || at?.seed?.(field) !== undefined)
    return undefined; // kernel allowed.ts says why, or it can start
  if (field === 'weapon') return 'make a skill first';
  return field === 'bandage' ? 'make a skill and a kind of bleeding first' : undefined;
}
const templated = (doc: Obj) => (doc.location as Obj | undefined)?.in === 'template';
/** What the item is not yet, by name; a pick opens its part through `opens`. */
function itemAdds(file: string, opens: (part: string) => void) {
  const key = addsKey(file);
  const f = formOf(file);
  const waits = (field: string) =>
    // greyed with why, so under the rest
    !!lacks(f, field) || !!f?.at.mech?.blocked.some((b) => b.field === field);
  const of = ([part, field]: [string, string]) => {
    const alone = STARTS.filter(([p]) => p === part).length === 1;
    const name = (alone ? part : called(field)) ?? field;
    const why = lacks(f, field);
    if (why) return [greyed(name, why, `add ${field}`)];
    return add(
      file,
      field,
      name,
      () => (opened.delete(key), opens(part)),
      (n) => n,
    );
  };
  const ready = STARTS.filter(([, k]) => !waits(k)).flatMap(of);
  const later = STARTS.filter(([, k]) => waits(k)).flatMap(of);
  if (!ready.length && !later.length) return null;
  return [
    ready.length ? (
      <View key="adds" style={row}>
        {ready}
      </View>
    ) : null,
    ...later.map((l) => (
      <View key={`later ${l.key}`} style={row}>
        {l}
      </View>
    )),
  ];
}
/** The doors and lids item `key` locks and unlocks, each a way to its page: written there, so said, never changed here. */
function keySaid(key: string): { said: Piece[] }[] {
  const c = given?.canon() as Record<string, Record<string, Obj>> | undefined;
  const all = (of: string) => Object.entries(c?.[of] ?? {});
  const lids = all('items').map(([, i]) => (i.barrier as Obj | undefined)?.key);
  const locks = all('barriers').filter(([, b]) => (b.key_item as Obj | undefined)?.key === key);
  const doors = locks.map(([ref]): Piece[] => {
    const text = doorNamed(ref, lids.includes(keyOf(ref)) ? 'a lid' : 'a door');
    return [known.files[ref] ? { go: ref, text } : text];
  });
  return doors.length ? [{ said: ['It is the key of ', ...joined(doors), '.'] }] : [];
}
/** What is an item's alone on its page (thing.tsx `whole`): its sentences, and what it may be; its parent says what one that
 * extends another is. */
export const itemKind = (
  { key, file, d }: Own,
  opens: (part: string) => void,
  rule: ReactNode,
) => ({
  as: ITEM,
  say: (named: Named, hour: number) => [...keySaid(key), ...itemSaid(d, named, hour)],
  adds: () => [
    d.extends === undefined && itemAdds(file, opens),
    <View key="rule" style={row}>
      {rule}
    </View>,
  ],
});
/** An Add for each field open part `id` lacks and may have. */
export function itemUnder(id: string, file: string) {
  const f = formOf(file);
  const adds = (itemPart(id) ?? [])
    .filter((k) => !(f && reveals().includes(idOf(f.at, [k]))))
    .flatMap((k) => add(file, k, called(k)));
  return adds.length ? (
    <View key="under" style={row}>
      {adds}
    </View>
  ) : null;
}
/** `parts`, and the one open with nothing written in it yet: a field just picked in Add…, still to be filled. */
export function withOpen(file: string, parts: Part[], open: string): Part[] {
  const fields = itemPart(open) ?? [];
  const pending = fields.some((k) => reveals().includes(idOf({ file } as At, [k])));
  return !pending || parts.some((p) => p.id === open)
    ? parts
    : [...parts, { id: open, line: open, fields }];
}
