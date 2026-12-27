// The parts a person or item has, read from the compiled game (docs/system/book-ui.md, A person's
// parts): one summary line each, in place on the page and on its own page.

import { plain } from '../../../../kernel/ts/play/card.ts';
import { nameOf, ownCaption } from './captions.ts';
import { pool, weighs } from './itemsaid.ts';
import { listed, low, NONE } from './rowsaid.ts'; // a cycle: read at call time only

export type Part = { id: string; line: string; fields: string[] };
type Def = Record<string, unknown>;
type Ref = { cartridge_id: string; cartridge_version: string; kind: string; key: string };
const ref = (r: Ref) => `${r.cartridge_id}@${r.cartridge_version}:${r.kind}/${r.key}`; // as canon's keys
const count = (what: string, n: number, one: string, many = `${one}s`) =>
  `${what}: ${n} ${n === 1 ? one : many}`;
/** `d` over its parent's `def`, objects key by key as the compiler merges them (cartridge.md, extends). */
export const merged = (def: Def, d: Def): Def => ({
  ...def,
  ...Object.fromEntries(
    Object.entries(d).map(([k, v]) => [k, plain(v) && plain(def[k]) ? merged(def[k], v) : v]),
  ),
});
const size = (v: unknown) => (v && typeof v === 'object' ? Object.keys(v).length : 0);

// Per kind, each part's id, the fields it is made of, and its line where that says more than which of them it has
type Row = [id: string, fields: string[], line?: (d: Def) => string | undefined];
const VARIANTS: Row = [
  'Other names and looks',
  ['name_variants', 'description_variants'],
  (d) => `Other names and looks: ${size(d.name_variants) + size(d.description_variants)}`,
];
/** What one hit of attack `a` takes. */
const damage = (a: unknown) => {
  const { damage_min: min, damage_max: max, chance } = (a ?? {}) as Record<string, number>; // half written
  const never = chance === 0 ? ', hit chance 0%' : ''; // as a new one starts
  return `${[...new Set([min ?? '…', max ?? '…'])].join(' to ')} damage${never}`;
};
/** A fight in short: how much they can take, and what one hit takes. */
function fight(d: Def) {
  const [hp, hit] = [d.hp, d.attack] as (Record<string, number> | undefined)[];
  return `Combat: ${[hp && `${hp.maximum} hit point${hp.maximum === 1 ? '' : 's'}`, hit && damage(hit)].filter(Boolean).join(', ')}`;
}
/** How they can take the player; else they are wary. */
function temper(d: Def) {
  const t = d.disposition as Def;
  const can = ['hostile', 'friendly'].filter((k) => t[k]);
  return `Attitude: ${can.length ? `can be ${can.join(' or ')}` : 'wary'}`;
}
/** Where it is worn, or how it is held. */
const HELD: Record<string, string> = { wield: 'held to fight', off_hand: 'other hand', light: 'held for light' }; // prettier-ignore
const worn = (d: Def) => {
  const slot = String(d.slot ?? '');
  return slot ? `Equipment: ${HELD[slot] ?? slot}` : undefined;
};
const holds = (d: Def) =>
  d.capacity === undefined ? undefined : count('Container', d.capacity as number, 'item at most', 'items at most'); // prettier-ignore
const OTHER = ['name_variants', 'description_variants', 'room_line_variants'];
const [TEXT, PLAIN] = ['Other text', 'Weight and tags'];
const LINES = ['room_line', 'words', 'keywords']; // each is one text
const texts = (d: Def) =>
  LINES.filter((k) => d[k] !== undefined).length + OTHER.reduce((sum, k) => sum + size(d[k]), 0);
const pools = (d: Def) =>
  Object.keys((d.resource_starts ?? {}) as Def).map((k) => pool(nameOf('resource', k)));
/** Which of `fields` it has; of one alone, what that holds. */
const has = (d: Def, fields: string[]) => {
  const one = fields.length === 1 ? fields[0]! : undefined;
  const held = one === undefined ? fields.filter((k) => d[k] !== undefined) : Object.keys((d[one] ?? {}) as Def); // prettier-ignore
  return held.map((k) => low(ownCaption('items', one === undefined ? [k] : [one, k]) ?? k));
};
const weight = (d: Def) => {
  const [grams, tags] = [d.mass_grams, size(d.tags)];
  const said = [
    grams !== undefined && weighs(grams),
    tags && `${tags} tag${tags === 1 ? '' : 's'}`,
  ].filter(Boolean);
  return said.join(', ') || NONE;
};
const PARTS: Record<'npc' | 'item', Row[]> = {
  npc: [
    [
      'Schedule',
      ['daily_schedule', 'schedule_cases'],
      (d) => {
        const cases = Object.values((d.schedule_cases ?? {}) as Record<string, { room: Ref }[]>);
        const hours = Object.values((d.daily_schedule ?? {}) as Record<string, Ref>);
        const rooms = [...hours, ...cases.flat().map((c) => c.room)].map(ref);
        return count('Schedule', new Set(rooms).size, 'room');
      },
    ],
    ['Shop', ['shop'], (d) => count('Shop', size((d.shop as Def).offers), 'item')],
    ['Services', ['services'], (d) => `Services: ${size(d.services)}`],
    ['Combat', ['hp', 'attack', 'resistances', 'immune', 'drops'], fight],
    ['Attitude', ['disposition'], temper],
    ['Coin and pools', ['resource_starts'], (d) => `Coin and pools: ${listed(pools(d))}`],
    VARIANTS,
  ],
  item: [
    [
      'Equipment',
      ['slot', 'equip', 'affects', 'identified', 'intended_level', 'block_chance'],
      worn,
    ],
    ['Weapon', ['weapon'], (d) => `Weapon: ${damage((d.weapon as Def).attack)}`],
    ['Food', ['edible']],
    [
      'Light',
      ['fuel'],
      (d) => ((d.fuel as Def).kind === 'supply' ? 'Light: refills one' : undefined),
    ],
    [
      'Holds liquid',
      ['vessel'],
      (d) => `Holds liquid: ${(d.vessel as Def).capacity ?? '…'} at most`,
    ],
    ['Container', ['container', 'capacity', 'barrier'], holds],
    ['Readable', ['readable']],
    ['Bandage', ['bandage']],
    ['Taking and giving', ['locks', 'give_allowed']],
    ['Sounds and smells', ['ambient', 'cues']],
    [TEXT, [...LINES, ...OTHER], (d) => `${TEXT}: ${texts(d) || NONE}`],
    [PLAIN, ['mass_grams', 'tags', 'immune', 'behaviours'], (d) => `${PLAIN}: ${weight(d)}`],
  ],
};
const HAS: Record<string, string[]> = { Combat: ['attack', 'hp'] }; // drops or a temper alone are no fight
/** Every item has these: its plain rows, not something it is. */
export const ALWAYS = [TEXT, PLAIN];
/** What an item may be, by the field it starts with. */
export const STARTS: [part: string, field: string][] = PARTS.item
  .filter(([id]) => !ALWAYS.includes(id))
  .flatMap(([id, fields]) =>
    (['Taking and giving', 'Sounds and smells'].includes(id) ? fields : fields.slice(0, 1)).map(
      (f): [string, string] => [id, f],
    ),
  );
/** The fields of an item's part `id`, whether it has them or not. */
export const itemPart = (id: string) => PARTS.item.find(([part]) => part === id)?.[1];

/** The parts of what `d` defines: only those it has. */
export function partsOf(kind: 'npc' | 'item', d: Def): Part[] {
  return PARTS[kind]
    .filter(([id, fields]) =>
      kind === 'item' && ALWAYS.includes(id)
        ? true
        : (HAS[id] ?? fields).some((f) => d[f] !== undefined),
    )
    .map(([id, fields, line]) => ({
      id,
      fields,
      line: line?.(d) ?? `${id}: ${listed(has(d, fields))}`,
    }));
}
