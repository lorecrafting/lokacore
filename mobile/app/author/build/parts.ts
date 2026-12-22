// The parts a person or item has, read from the compiled game (docs/design/build-open-page.md, What opens
// where): one summary line each, in place on the page and on its own page. Later slices give a part its editor.

export type Part = { id: string; line: string; fields: string[] };
type Def = Record<string, unknown>;
type Ref = { cartridge_id: string; cartridge_version: string; kind: string; key: string };
const ref = (r: Ref) => `${r.cartridge_id}@${r.cartridge_version}:${r.kind}/${r.key}`; // as canon's keys
export type Talks = Record<string, { npc: Ref }>;
const count = (what: string, n: number, one: string, many = `${one}s`) =>
  `${what}: ${n} ${n === 1 ? one : many}`;
const size = (v: unknown) => (v && typeof v === 'object' ? Object.keys(v).length : 0);

// Per kind, each part's id, the fields it is made of, and its line where that says more than the id
type Row = [id: string, fields: string[], line?: (d: Def) => string];
const VARIANTS: Row = [
  'Variants',
  ['name_variants', 'description_variants'],
  (d) => `Variants: ${size(d.name_variants) + size(d.description_variants)}`,
];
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
    [
      'Combat',
      ['attack', 'hp', 'disposition', 'resource_starts', 'resistances', 'immune', 'drops'],
    ],
    VARIANTS,
  ],
  item: [
    ['Container', ['container']],
    ['Vessel', ['vessel']],
    ['Edible', ['edible']],
    ['Readable', ['readable']],
    ['Weapon', ['weapon']],
    ['Worn', ['slot', 'equip']],
    ['Light', ['fuel']],
    ['Barrier', ['barrier', 'locks']],
    VARIANTS,
  ],
};
const HAS: Record<string, string[]> = { Combat: ['attack', 'hp'] }; // drops or a temper alone are no fight

/** The dialogues person `who` speaks, by ref. */
export const talksOf = (who: string, talks: Talks = {}) =>
  Object.keys(talks).filter((t) => ref(talks[t].npc) === who);
/** The parts of `who`, defined by `d`: only those it has. */
export function partsOf(kind: 'npc' | 'item', who: string, d: Def, talks?: Talks): Part[] {
  const said = talksOf(who, talks).length;
  return [
    ...(said ? [{ id: 'Conversations', line: `Conversations: ${said}`, fields: [] }] : []),
    ...PARTS[kind]
      .filter(([id, fields]) => (HAS[id] ?? fields).some((f) => d[f] !== undefined))
      .map(([id, fields, line]) => ({ id, fields, line: line?.(d) ?? id })),
  ];
}
