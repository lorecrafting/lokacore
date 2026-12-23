// What an item's own page has beside its fields (thing.tsx; docs/design/build-open-page.md, The editors: Item): the Add…
// of what it is not yet, and those of an open part.
import { View } from 'react-native';
import { ownCaption } from './captions.ts';
import { formOf } from './first.tsx';
import { id as idOf, opened, toggle, type Obj } from './formwrite.ts';
import { itemPart, STARTS, type Part } from './parts.ts';
import { add } from './person.tsx'; // a cycle: read at render time only
import { reveals } from './reveal.ts';
import { row } from './roomedit.tsx';
import { act, greyed } from './sheet.tsx';

const WORDS = {
  add: 'Add…',
  kept: 'Cannot be given away', // what adding it says: false is the one value it has
  weapon: 'add Equipment first, worn on “wield”',
};
const called = (field: string) =>
  field === 'give_allowed' ? WORDS.kept : ownCaption('items', [field]);
/** Two that go only with another field, which kernel allowed.ts does not say (derived.ex `identified`, entities.ex). */
const NEEDS: Record<string, string> = { identified: 'affects', barrier: 'container' };
/** Add…: what the item is not yet, by name; a pick opens its part through `opens`. */
export function itemAdds(file: string, opens: (part: string) => void) {
  const key = `${file} adds`;
  const f = formOf(file);
  const waits = (field: string) =>
    // greyed with why, so under the rest
    (field === 'weapon' && f?.doc.slot !== 'wield') ||
    !!f?.at.mech?.blocked.some((b) => b.field === field);
  const of = ([part, field]: [string, string]) => {
    const alone = STARTS.filter(([p]) => p === part).length === 1;
    const name = alone ? part : called(field);
    if (field === 'weapon' && f && !f.doc.weapon && !f.doc.edible && f.doc.slot !== 'wield')
      return [greyed(part, WORDS.weapon, `add ${field}`)];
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
    <View key="add" style={row}>
      {act(WORDS.add, () => toggle(key), opened.has(key), key)}
    </View>,
    opened.has(key) && ready.length ? (
      <View key="adds" style={row}>
        {ready}
      </View>
    ) : null,
    ...(opened.has(key) ? later : []).map((l) => (
      <View key={`later ${l.key}`} style={row}>
        {l}
      </View>
    )),
  ];
}
/** An Add for each field open part `id` lacks and may have. */
export function itemUnder(id: string, file: string) {
  const f = formOf(file);
  const doc = f?.doc ?? {};
  const adds = (itemPart(id) ?? [])
    .filter(
      (k) =>
        (!NEEDS[k] || Object.hasOwn(doc, NEEDS[k])) && !(f && reveals().includes(idOf(f.at, [k]))),
    )
    .flatMap((k) => add(file, k, called(k)));
  return adds.length ? (
    <View key="under" style={row}>
      {adds}
    </View>
  ) : null;
}
/** `parts`, and the one open though nothing is written in it yet: just picked in Add…. */
export const withOpen = (kind: string, parts: Part[], open: string): Part[] =>
  kind !== 'item' || parts.some((p) => p.id === open) || !STARTS.some(([p]) => p === open)
    ? parts
    : [...parts, { id: open, line: open, fields: itemPart(open)! }];
