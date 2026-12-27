// What a person's own page has beside their fields (thing.tsx; docs/system/book-ui.md, A person's parts
// Combat, Shop and service): the Adds of a part they lack, those of an open part, and what stands with it, each a line
// that opens its home.
import type { ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import { addHour, NO_HOUR } from '../../../../kernel/ts/play/blocks.ts';
import { freeKey, nodeOf } from '../../../../kernel/ts/play/mapedit.ts';
import { refString, type DefinitionRef } from '../../../../kernel/ts/play/now.ts';
import { stock } from '../../../../kernel/ts/play/seed.ts';
import CAPS from '../../../../protocol/capability_registry.json' with { type: 'json' };
import { buildType, space } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { ownCaption } from './captions.ts';
import { formOf } from './first.tsx';
import { INPUT } from './form.tsx'; // a cycle: read at render time only
import { drafts, focusing, id, opened, type At, type Obj } from './formwrite.ts';
import { given, patrols, refKey, said } from './given.ts';
import { listed, opening, otherRows, ruleFor } from './homes.tsx';
import { known } from './known.ts';
import { turned } from './choices.tsx';
import { making, talkingTo } from './conversation.tsx';
import { addOne, begin, needsFights } from './mechanic.tsx';
import { ed, row, run } from './roomedit.tsx';
import { act, greyed } from './sheet.tsx';
import { addsKey, PERSON } from './itempage.tsx'; // a cycle: read at render time only
import type { Named } from './itemsaid.ts';
import { personSaid } from './personsaid.ts';
import { scripts } from '../../../../kernel/ts/play/script.ts';
import { names } from './sentencepick.tsx';
import { areaOf, doc, fileAt, ownPage, refOf, talks, type Own } from './thing.tsx'; // a cycle: read at render time only

const WORDS = {
  add: (what: string) => `＋ Add ${what.toLowerCase()}`,
  dialogue: 'Conversation',
  shop: 'Shop',
  money: 'money name',
  moneyFirst: 'Type the money name first, then press Shop.',
  fight: 'Fights',
  leads: 'not for someone who leads a patrol',
  spawned: 'They come by a spawn, so they have no schedule.',
  spawns: (room: string) => `Spawns in ${room}`,
  service: (name: string, price: number, coin: string, goods: boolean) =>
    price === 1
      ? `${name}: the price is 1, in ${coin}` // the money is named for many of it
      : price
        ? `${name}, for ${price} ${coin}`
        : `${name}, ${goods ? 'for goods' : 'free'}`,
};
type Opens = (part: string) => void;
const DIM = { ...buildType.note, color: ink('dim'), paddingHorizontal: space.md };
const dim = (words: string) => (
  <Text key={words} style={DIM}>
    {words}
  </Text>
);
/** The parts a person may be given, by the field each starts with. */
const STARTS: [part: string, field: string][] = [
  ['Schedule', 'daily_schedule'],
  ['Combat', 'hp'],
  ['Attitude', 'disposition'],
];
const hoursADay = () =>
  (given?.canon() as unknown as { calendar?: { hours_per_day?: number } } | undefined)?.calendar
    ?.hours_per_day;
/** Whether `field` is one the person of `file` may not have, as they lead a patrol (patrol.ex:81-90). */
const leads = (file: string, field: string) =>
  ['hp', 'attack', 'daily_schedule'].includes(field) &&
  patrols().some(([, q]) => fileAt('npc', refKey(q.patrol!.npc) ?? '') === file);
/** `field`'s Add in `file`, `opens` run as it is pressed; none for one the file has, or whose parent may have it. */
export function add(
  file: string,
  field: string,
  what?: string,
  opens?: () => void,
  named = WORDS.add,
) {
  const f = formOf(file);
  if (!f || f.doc.extends !== undefined || Object.hasOwn(f.doc, field)) return [];
  if (!Object.hasOwn(f.props, field)) return [];
  const label = named(what ?? ownCaption(f.at.kind, [field]) ?? field);
  // a schedule starts with its first hour, as Add hour writes it
  const start =
    field === 'daily_schedule' ? { hour: addHour({}, f.doc.room, hoursADay()) } : undefined;
  const at = start ? { ...f.at, seed: () => start.hour } : f.at;
  const s = { as: 'object', props: f.props, required: f.need } as const;
  const made = addOne(at, s, field, label, opens);
  const no = leads(file, field) ? WORDS.leads : start && !start.hour ? NO_HOUR : undefined;
  return no && made.length ? [greyed(label, no, `add ${field}`)] : made;
}
/** The Adds for the parts the person lacks; `opens` opens the one added. */
const partAdds = (file: string, opens: Opens) =>
  STARTS.flatMap(([part, field]) =>
    add(
      file,
      field,
      part,
      () => opens(part),
      (name) => name,
    ),
  );

/** What is a person's alone on their page (thing.tsx `whole`): their sentences, and what they may be given. */
export function personKind({ key, file, d, parts, services, spawned }: Own, opens: Opens) {
  const kept = {
    conversations: scripts(talks() ?? {}, refOf('npcs', key) ?? '').length,
    services: ((services ?? d.services ?? []) as unknown[]).length,
    spawned,
  };
  const buttons = () => (
    <View key="adds" style={row}>
      {act(WORDS.dialogue, () => talk(key), undefined, `dialogue ${key}`)}
      {partAdds(file, opens)}
      {ruleFor('npc', key, areaOf(file), d.room as string | undefined)}
      {/* last: the one word narrower than its 44 px box, which would leave a wide gap before the next */}
      {!parts.some((p) => p.id === 'Shop') &&
        act(WORDS.shop, () => shop(key), undefined, `shop ${key}`)}
    </View>
  );
  const adds = () => [buttons(), !d.shop && opened.has(coinKey(key)) && coinRow(key)];
  return { as: PERSON, say: (named: Named) => personSaid(d, named, kept), adds };
}

/** A new conversation person `key` speaks, one Undo step (talkedit.ts `talk`), standing open on the page of what they say (asked for
 * first: its compile's reload may come before the answer), saying so when it turned conversations on. */
export function talk(key: string) {
  const name = freeKey('dialogue', nodeOf('dialogues'), known.nodes, []);
  const who = refOf('npcs', key) ?? '';
  opened.delete(addsKey(fileAt('npc', key))); // picked
  talkingTo(key);
  // /new puts it at the root: guard.ts newRefused refuses a name any area holds
  return making(who, name, () => ed.talk(key, name).then((t) => void (t.on && turned.add(t.file))));
}

/** Services person `ref` gives, each opening its fields. */
const services = (ref: string) => {
  const c = given?.canon() as unknown as Record<string, Record<string, Obj>> | undefined;
  return ((c?.npcs?.[ref]?.services ?? []) as DefinitionRef[]).map((of) => {
    const key = refString(of);
    const s = c?.services?.[key] as
      { name: string; price: number; currency: DefinitionRef; benefit?: Obj } | undefined;
    const name = s ? said(s.name) : of.key;
    const words = s
      ? WORDS.service(
          name,
          s.price,
          names('resource', s.currency.key) ?? s.currency.key,
          !!s.benefit?.escrow,
        )
      : name;
    return { key, words, open: opening(key) };
  });
};
/** What stands over an open part's fields. */
export const over = (part: string, ref: string): ReactNode =>
  part === 'Services' ? listed(`${ref} services`, services(ref)) : null;
/** What stands under them: an Add for each field the part may have, and a shop's restocks. */
export function under(part: { id: string; fields: string[] }, file: string, ref: string) {
  if (part.id === 'Shop') return listed(`${ref} restock`, otherRows(ref, ['replenish']));
  if (part.id !== 'Combat') return null;
  const f = formOf(file);
  // with hit points there, an attack that no turning on would allow lacks the world's combat (allowed.ts NEEDS)
  const none = f?.at.mech?.blocked.some((b) => b.field === 'attack' && !b.on);
  return [
    none ? greyed(WORDS.fight, needsFights(), 'fights', () => begin('fights')) : null,
    <View key="adds" style={row}>
      {part.fields.flatMap((k) => add(file, k))}
    </View>,
  ];
}
const homeOf = (population: string) => {
  const c = given?.canon() as unknown as
    Record<string, Record<string, { home: DefinitionRef }>> | undefined;
  return c?.populations?.[population]?.home.key ?? '';
};
/** For someone who comes by a spawn: that they have no day, and the spawns that bring them. */
export function spawns(ref: string) {
  const from = (known.story?.graph.edges ?? []).flatMap((e) =>
    e.to === ref && e.from.includes(':population/') ? [e.from] : [],
  );
  const rows = [...new Set(from)].map((r) => ({
    key: r,
    words: WORDS.spawns(names('room', homeOf(r)) ?? homeOf(r)),
    open: opening(r),
  }));
  return [dim(WORDS.spawned), listed(`${ref} spawns`, rows)];
}

const COMMERCE = CAPS.find((c) => c.key === 'commerce')!.version;
/** Shop for person `key` (audit F8.1): their own page at its Shop part, made first when they have none (mapedit.ts `shop`:
 * the coin and ware they lack too, one Undo). One that extends another opens its All settings at Add…, as the shop may be its
 * parent's; so does one in an area bundle, whose fields sit under its key. In a world with no money it asks what that is
 * called first, as a pool has no name but its key. */
export function shop(key: string) {
  const file = fileAt('npc', key);
  if (!file) return;
  const d = doc(file);
  const own = /(^|\/)npcs\//.test(file);
  if (!d || !own || (!d.shop && d.extends !== undefined)) {
    opened.add(id({ file } as At, ['+']));
    return known.open(`def:${file}`);
  }
  ownPage(`npc:${key}`, 'Shop');
  if (d.shop) return;
  const item = stock(known.story?.graph.edges, refOf('npcs', key))[0];
  const make = { file, key, area: areaOf(file) ?? undefined, item, commerce: COMMERCE };
  const box = coinKey(key);
  void run(async () => {
    const free = { item: freeKey('item', 'item', known.nodes, []) };
    if (await ed.shop({ ...make, free, money: drafts.get(box)?.trim() }))
      return void (opened.delete(box), drafts.delete(box));
    ownPage(`npc:${key}`, ''); // its Adds, where the name is asked for
    opened.add(box);
    focusing(box, () => {}).onFocus(); // the cursor in it once it is drawn
    return WORDS.moneyFirst;
  });
}
const coinKey = (key: string) => `money ${key}`;
/** Where the world's money is named, for the shop of person `key`. */
const coinRow = (key: string) => (
  <TextInput
    key={coinKey(key)}
    {...focusing(coinKey(key), () => {})}
    accessibilityLabel={WORDS.money}
    placeholder={WORDS.money}
    placeholderTextColor={ink('dim')}
    style={INPUT}
    defaultValue={drafts.get(coinKey(key))}
    onChangeText={(t) => void drafts.set(coinKey(key), t)}
    onSubmitEditing={() => shop(key)}
  />
);
