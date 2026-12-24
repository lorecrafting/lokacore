// Under a spell's, a skill's or a status's own fields (docs/design/build-open-page.md; slice 13): what teaches it, what gives
// or cures it, each a line that opens there, and the press that gives it to the player in the playtest. Read from the
// compiled game's references (kernel/ts/play/reach.ts), so nothing here is written by hand.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import {
  refString,
  verdict,
  type DefinitionRef,
  type Policy,
} from '../../../../kernel/ts/play/now.ts';
import type { Obj } from './formwrite.ts';
import { given, learnedBy, said } from './given.ts';
import { heading, listed, type Row } from './homes.tsx'; // a cycle: read at render time only
import { known } from './known.ts';
import { note } from './note.tsx';
import { row } from './roomedit.tsx';
import { names } from './sentencepick.tsx';
import { act } from './sheet.tsx';
import { things, visit } from './things.ts';
import { cheat } from './whynot.tsx';

const WORDS = {
  learned: 'Learned from',
  start: 'The player knows it from the start.',
  birth: (ancestry: string) => `From birth: ${ancestry}`,
  given: 'Given by',
  cured: 'Cured by',
  spell: (fact: string) =>
    `Nothing teaches this yet. An answer, a rule or an action can: under its Then, set ${fact} to yes.`,
  skill:
    'Nothing teaches this yet. An answer in a conversation can: under its Then, teach a skill.',
  status: 'Nothing gives this yet. A rule, a spell, food or drink can.',
  world: 'World settings',
  learn: 'Learn it in the playtest',
  knows: 'The player has learned it in the playtest.',
  apply: 'Apply to player',
  has: 'The player has it in the playtest.',
};
type Edge = { from: string; to: string; path: string; op?: string; set?: true; value?: unknown };

/** The things whose references to `ref` are `kind`, a line each by name, that open there. */
function from(ref: string, kind: (e: Edge) => boolean): Row[] {
  const edges = (known.story?.graph?.edges ?? []) as Edge[];
  const by = new Set(edges.flatMap((e) => (e.to === ref && kind(e) ? [e.from] : [])));
  return [...by].flatMap((at) => {
    if (at === 'world') return [{ key: at, words: WORDS.world, open: () => known.open('def:cartridge.json') }]; // prettier-ignore
    const t = things().find((x) => x.ref === at);
    if (!t) return []; // no page of its own
    const what = `${t.kind.one[0]!.toUpperCase()}${t.kind.one.slice(1)}`;
    return [{ key: at, words: `${what}: ${t.name}`, open: () => visit(t.page, t.ref) }];
  });
}
const part = (title: string, rows: Row[], none?: string) =>
  rows.length || none
    ? [
        heading(title),
        ...(rows.length
          ? listed(title, rows)
          : [
              <View key="none" style={row}>
                {note(none!)}
              </View>,
            ]),
      ]
    : [];

/** The compiled game's `section`. */
const compiled = (section: string) =>
  (given?.canon?.() as Record<string, Record<string, Obj>> | undefined)?.[section] ?? {};

/** `so` while the playtest's player passes `p`, else the press that makes it so. */
function now(p: Policy, so: string, label: string, make: Parameters<typeof cheat>[0]) {
  const w = given?.game.world?.();
  if (!w) return null;
  return (
    <View key="now" style={row}>
      {verdict(w, p) ? note(so) : act(label, cheat(make), undefined, 'now')}
    </View>
  );
}

/** What teaches, gives or cures `ref`, of folder `kind`; null for one that is none of them. */
export function ability(kind: string | undefined, ref: string): ReactNode[] {
  if (kind === 'actions') {
    const fact = learnedBy(ref);
    if (!fact) return []; // no spell
    const teaches = from(refString(fact), (e) => !!e.set && e.value !== false && e.from !== ref);
    const made = compiled('facts')[refString(fact)] as { value_type?: { default?: unknown } };
    const none =
      made?.value_type?.default === true
        ? WORDS.start
        : WORDS.spell((names('fact', fact.key) ?? fact.key).replaceAll('_', ' '));
    return [
      ...part(WORDS.learned, teaches, none),
      now({ op: 'fact_compare', fact, equals: true } as Policy, WORDS.knows, WORDS.learn, { op: 'set_fact', fact: fact.key, value: true }), // prettier-ignore
    ];
  }
  if (kind === 'skills') {
    const born = Object.entries(compiled('ancestries')).flatMap(([key, a]) =>
      a.skill && refString(a.skill as DefinitionRef) === ref
        ? [{ key: `born ${key}`, words: WORDS.birth(said(String(a.name))) }]
        : [],
    );
    const taught = from(ref, (e) => e.op === 'skill.acquire');
    return part(WORDS.learned, [...taught, ...born], WORDS.skill);
  }
  if (kind !== 'statuses') return [];
  const gives = (e: Edge) => e.op === 'status.apply' || /\.applies\[|^\.weathering$/.test(e.path); // a raised building's weathering
  const cures = (e: Edge) => e.op === 'status.cure' || /\.cures\[|^\.ruin$/.test(e.path); // mending cures a ruin
  const status = statusOf(ref);
  return [
    ...part(WORDS.given, from(ref, gives), WORDS.status),
    ...part(WORDS.cured, from(ref, cures)),
    now({ op: 'status_active', subject: 'self', status } as Policy, WORDS.has, WORDS.apply, { op: 'apply_status', status: status.key }), // prettier-ignore
  ];
}
/** `ref` (`<cartridge>@<version>:<kind>/<key>`) as the engine's own reference. */
function statusOf(ref: string): DefinitionRef {
  const [, cartridge_id, cartridge_version, kind, key] = /^([^@]+)@([^:]+):(\w+)\/(.+)$/.exec(ref)!;
  return { cartridge_id, cartridge_version, kind, key } as DefinitionRef;
}
