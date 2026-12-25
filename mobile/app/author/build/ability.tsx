// What a spell's, a skill's, a status's and a bleed's own page (abilitypage.tsx, worldpage.tsx) says of the rest of the game: what
// teaches it, what gives or cures it, each a way there, and the press that gives it to the player in the playtest. Read from the compiled game's
// references (kernel/ts/play/reach.ts), so nothing here is written by hand.
import type { ReactNode } from 'react';
import {
  refString,
  verdict,
  type DefinitionRef,
  type Policy,
} from '../../../../kernel/ts/play/now.ts';
import type { Obj } from './formwrite.ts';
import { given, learnedBy, said } from './given.ts';
import { heading, listed, type Row } from './homes.tsx'; // a cycle: read at render time only
import type { Piece } from './itemsaid.ts';
import { known } from './known.ts';
import { note } from './note.tsx';
import { names } from './sentencepick.tsx';
import { act } from './sheet.tsx';
import { things, visit } from './things.ts';
import { cheat } from './whynot.tsx';

const WORDS = {
  start: 'The player knows it from the start.',
  birth: (ancestry: string) => `birth, as ${ancestry}`,
  learned: 'They learn it from ',
  given: 'It comes from ',
  cured: 'It is cured by ',
  more: (n: number) => `${n} more`,
  spell: (fact: string) =>
    `Nothing teaches this yet. An answer, a rule or an action can: under its Then, set ${fact} to yes.`,
  skill:
    'Nothing teaches this yet. An answer in a conversation can: under its Then, teach a skill.',
  status: 'Nothing gives this yet. A rule, a spell, food or drink can.',
  hit: 'It comes from a hit by ',
  bleed: 'Nothing gives this yet. The attack of a person who comes in a spawn can.',
  world: 'the world settings',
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
    const name = t.name.replaceAll('_', ' ');
    const words = /^(an?|the) /i.test(name) ? name : `the ${t.kind.one} ${name}`; // "a hound" says enough
    return [{ key: at, words, open: () => visit(t.page, t.ref) }];
  });
}
/** What teaches it, or gives it, or cures it: `said`, then its names, each a way there; past four, the first three and a way to them all. */
type Source = { said: string; rows: Row[] };
const MOST = 4; // names a sentence holds. mutate-skip: uncalibrated design value
/** `s` as a sentence, and what each name in it opens; `rest` opens the page's list of them all. */
export function sourceSaid({ said, rows }: Source, rest: () => void) {
  const some = rows.length > MOST ? rows.slice(0, MOST - 1) : rows;
  const left = rows.length - some.length;
  const go: Record<string, (() => void) | undefined> = Object.fromEntries(rows.map((r) => [r.key, r.open])); // prettier-ignore
  const names: Piece[] = some.map((r) => (r.open ? { go: r.key, text: r.words } : r.words));
  if (left) names.push({ go: `more ${said}`, text: WORDS.more(left) });
  const pieces = names.flatMap((p, i) => [i ? (i === names.length - 1 ? ' and ' : ', ') : said, p]);
  return { pieces: [...pieces, '.'], go: { ...go, [`more ${said}`]: rest } };
}
/** The whole of each list a sentence cut short. */
export const listsOf = (all: Source[]): ReactNode[] =>
  all.flatMap(({ said, rows }) =>
    rows.length > MOST ? [heading(said.trim()), ...listed(said, rows, rows.length)] : [],
  );

/** The compiled game's `section`. */
const compiled = (section: string) =>
  (given?.canon?.() as Record<string, Record<string, Obj>> | undefined)?.[section] ?? {};

/** `so` while the playtest's player passes `p`, else the press that makes it so. */
function now(p: Policy, so: string, label: string, make: Parameters<typeof cheat>[0]) {
  const w = given?.game.world?.();
  if (!w) return null;
  return verdict(w, p) ? note(so) : act(label, cheat(make), undefined, 'now');
}

/** Those who know skill `ref` from birth. */
const born = (ref: string): Row[] =>
  Object.entries(compiled('ancestries')).flatMap(([key, a]) =>
    a.skill && refString(a.skill as DefinitionRef) === ref
      ? [{ key: `born ${key}`, words: WORDS.birth(said(String(a.name))) }]
      : [],
  );
type About = { from: Source[]; none?: string; now?: ReactNode };
/** What teaches, gives or cures `ref`, of folder `kind`, or what nothing does; nothing for one that is none of them. */
export function ability(kind: string | undefined, ref: string): About {
  const all = (about: Source[], none: string, now?: ReactNode): About => ({
    ...{ from: about.filter((s) => s.rows.length), now },
    ...(!about[0]!.rows.length && { none }),
  });
  if (kind === 'actions') {
    const fact = learnedBy(ref);
    if (!fact) return { from: [] }; // no spell
    const rows = from(refString(fact), (e) => !!e.set && e.value !== false && e.from !== ref);
    const made = compiled('facts')[refString(fact)] as { value_type?: { default?: unknown } };
    const none =
      made?.value_type?.default === true
        ? WORDS.start
        : WORDS.spell((names('fact', fact.key) ?? fact.key).replaceAll('_', ' '));
    return all(
      [{ said: WORDS.learned, rows }],
      none,
      now({ op: 'fact_compare', fact, equals: true } as Policy, WORDS.knows, WORDS.learn, { op: 'set_fact', fact: fact.key, value: true }), // prettier-ignore
    );
  }
  if (kind === 'skills') {
    const taught = from(ref, (e) => e.op === 'skill.acquire');
    return all([{ said: WORDS.learned, rows: [...taught, ...born(ref)] }], WORDS.skill);
  }
  const hits = (e: Edge) => /on_positive_hit/.test(e.path);
  if (kind === 'bleeds') return all([{ said: WORDS.hit, rows: from(ref, hits) }], WORDS.bleed);
  if (kind !== 'statuses') return { from: [] };
  const gives = (e: Edge) => e.op === 'status.apply' || /\.applies\[|^\.weathering$/.test(e.path); // a raised building's weathering
  const cures = (e: Edge) => e.op === 'status.cure' || /\.cures\[|^\.ruin$/.test(e.path); // mending cures a ruin
  const status = statusOf(ref);
  return all(
    [
      { said: WORDS.given, rows: from(ref, gives) },
      { said: WORDS.cured, rows: from(ref, cures) },
    ],
    WORDS.status,
    now({ op: 'status_active', subject: 'self', status } as Policy, WORDS.has, WORDS.apply, { op: 'apply_status', status: status.key }), // prettier-ignore
  );
}
/** `ref` (`<cartridge>@<version>:<kind>/<key>`) as the engine's own reference. */
function statusOf(ref: string): DefinitionRef {
  const [, cartridge_id, cartridge_version, kind, key] = /^([^@]+)@([^:]+):(\w+)\/(.+)$/.exec(ref)!;
  return { cartridge_id, cartridge_version, kind, key } as DefinitionRef;
}
