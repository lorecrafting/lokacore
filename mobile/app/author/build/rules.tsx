// A union's branch picker (slice 5.3): every union of the generic form that is no sentence (sentence.tsx) is told
// apart by its tag (`kind`, `type`, `in`). It offers only the branches the compiler takes in the sheet's kind
// (rules.ts `offered`), plus the one picked; a switch keeps the tag and the shared fields (generic.ts `picked`).
import { View } from 'react-native';
import { branchOf, constraintOnly } from '../../../../kernel/ts/play/card.ts';
import { picked, resolve } from '../../../../kernel/ts/play/generic.ts';
import { offered } from '../../../../kernel/ts/play/rules.ts';
import { titles } from '../../../../kernel/ts/play/ui_schema.ts';
import { pickable, reachable } from '../../../../kernel/ts/play/world_card.ts';
import { field } from './form.tsx';
import { id, ops, send, set, type At, type Obj, type Step } from './formwrite.ts';
import { reveal } from './reveal.ts';
import { known } from './known.ts';
import { STEP } from './itemcaptions.ts';
import { row } from './roomedit.tsx';
import { act } from './sheet.tsx';

export const WORDS = {
  // an item's location picks by their `in` tag (loka-hcnlh.131, audit F5.4), not the engine's words
  in: {
    room: 'In a room',
    npc: 'Carried by a person',
    item: 'Inside an item',
    template: 'Copy source only',
  } as Record<string, string>,
  // a quest's goal by how it is met, and what offers it (quest.tsx)
  evidence: {
    current_state: 'Something is true',
    post_activation_event: 'Gets an item after it starts',
    patrol: 'A patrol',
    expedition: 'An expedition',
  } as Record<string, string>,
  target: { npc: 'A person', detail: 'A thing in a room' } as Record<string, string>,
  // what an action is done to, its test, and how long a status lasts
  act: { detail: 'On a thing in a room', use: 'With an item', spell: 'A spell, by its word', move: 'A move in a fight' } as Record<string, string>, // prettier-ignore
  check: {
    luck: 'Luck',
    threshold: 'Enough of a pool',
    attribute_threshold: 'A high enough attribute',
    opposed: 'Against someone',
    track: 'Finding a trail',
  } as Record<string, string>,
  value: { bool: 'Yes or no', enum: 'One of some words', int: 'A number' } as Record<
    string,
    string
  >,
  lasts: { integer: 'A time', string: 'Until cured' } as Record<string, string>,
  // an hour of a schedule, and a case of one, by its branch's title or the definition it names
  hour: { 'room key': 'Goes to', walk: 'Walks to', cases: 'It depends' } as Record<string, string>,
  case: ['A room', 'A room, with more'],
};
const typed = { Key: 'A word', integer: 'A number', boolean: 'Yes or no' };
/** What a schema's own branch names say, by the field picked for (`''`, the whole definition). */
const NAMED: Record<string, Record<string, string>> = {
  '': { modal: 'Fills the page', presentation_only: 'Plays as the game goes on' },
  applies: { Key: 'A status', status: 'A status, for a time of its own' },
  behaviours: { Key: 'As it is', behaviour: 'With its own settings' },
  fuel: { source: 'Burns while lit', supply: 'Refills another item' },
  kind: { null: 'Empty', Key: 'A liquid', object: 'A liquid of another world' },
  steps: STEP,
  target: { none: 'Nothing', entity: 'One thing here' },
  equals: typed,
  value: typed,
};
/** The branches' names as the author reads them. */
export const branchNames = (at: At, path: Step[], branches: Obj[]) => {
  const field = path.slice(at.entry ?? 0).filter((s) => typeof s === 'string');
  return titles(branches, at.defs as never).map(
    (n, j) => tagName(at, path, branches[j]) ?? NAMED[field.at(-1) ?? '']?.[n] ?? n,
  );
};
/** The branch's name where its tag has one in words: an item's location, a quest's goal and its offer's target. */
export function tagName(at: At, path: Step[], b: Obj) {
  const p = b.properties as Record<string, { const?: string } | undefined> | undefined;
  const own = path.slice(at.entry ?? 0);
  const [last, tag] = [String(path.at(-1)), p?.kind?.const ?? ''];
  if (at.kind === 'statuses' && own[0] === 'duration') return WORDS.lasts[String(b.type)];
  const tested = at.kind === 'dialogues' && own.length === 3 && last === 'check'; // an answer's
  if (tested || (at.kind === 'actions' && own.length === 1 && ['target', 'check'].includes(last)))
    return WORDS[last === 'check' ? 'check' : 'act'][tag];
  if (at.kind === 'facts' && last === 'value_type') return WORDS.value[p?.type?.const ?? ''];
  const target = at.kind === 'quests' && last === 'target' && tag;
  if (at.kind === 'npcs' && own[0] === 'daily_schedule')
    return own.length === 2 ? WORDS.hour[String(b.title)] : WORDS.case[b.$ref ? 0 : 1];
  return (
    WORDS.in[p?.in?.const ?? ''] ??
    WORDS.evidence[p?.evidence?.const ?? ''] ??
    WORDS.target[target || '']
  );
}
/** What a file of any branch may say of itself (source_schema.ex `kind`): no branch's own fields list it. */
const ANY = ['abstract', 'params', 'extends', 'with'];
/** A branch switch's write; a required field it could not seed (no npc yet) is drawn open, not behind Add…. */
function switched(at: At, path: Step[], branch: Obj, v: unknown) {
  const { required: req = [], properties: has = {} } = (resolve(branch, at.defs, [])?.[0] ?? {}) as { required?: string[]; properties?: Obj }; // prettier-ignore
  for (const f of req) if (!Object.hasOwn(Object(v), f)) reveal(id(at, [...path, f]), true);
  if (path.length) return void set(at, path, v);
  // a whole definition is written field by field: one the branch does not have goes
  const old = Object.keys(v as Obj).filter((f) => !Object.hasOwn(has, f) && !ANY.includes(f));
  const all = ops(path, v);
  void send(at, [...all.filter((o) => !old.includes(o.path[0] as string)), ...old.map((f) => ({ path: [f], delete: true as const }))]); // prettier-ignore
}

/** The fields `branch` fixes (required, one value: an `op`, a step's `type`), with those `at` hides: the
 * picker names them, so the form does not draw them again under it (loka-hcnlh.57). */
export function fixed(at: At, path: Step[], branch: Obj | undefined) {
  const [b] = resolve(branch, at.defs, []) ?? [{} as Obj];
  const props = (b.properties ?? {}) as Record<string, Obj>;
  const one = ((b.required ?? []) as string[]).filter((k) =>
    Object.hasOwn(props[k] ?? {}, 'const'),
  );
  return [...(at.hide ?? []), ...one.map((k) => id(at, [...path, k]))];
}

/** A union's branch picker: the branches offered and the one picked. */
export function picker(at: At, path: Step[], branches: Obj[], value: unknown) {
  const i = branchOf(branches, value);
  const names = branchNames(at, path, branches);
  // a reference's first key from the story graph (the first room, npc…), never the item itself (an item in
  // itself): the file's name, or in an area bundle its entry's key (`items.<key>`)
  const area = /^areas\/[^/]+\.json$/.test(at.file);
  const self = area ? String(path[1]) : at.file.replace(/^.*\//, '').replace(/\.json$/, '');
  const keys = (f: string) =>
    (pickable([...path, f], reachable(known.nodes, known.story, at.file), {})?.keys ?? []).filter(
      (k) => k !== self,
    );
  const key = (f: string): string | undefined => keys(f)[0];
  const kind = (at.kind ?? '').replace(/s$/, ''); // the file's dir is its node kind plural (`reactions`)
  const start = (b: number) => picked(branches, b, value, at.defs, key);
  return (
    <View key={`pick ${id(at, path)}`} style={row}>
      {names.map((n, j) =>
        j === i || (offered(branches[j] as never, kind) && branches[j].title !== 'room ref') // a key says it
          ? act(
              n,
              () => switched(at, path, branches[j], start(j)),
              undefined,
              `branch ${j}`,
              j === i,
            )
          : null,
      )}
    </View>
  );
}

/** A union's branch picker, then the picked branch's own fields. */
export function rules(at: At, path: Step[], branches: Obj[], value: unknown) {
  if (constraintOnly(branches)) return null; // the compiler reports a missing or second subject
  const i = branchOf(branches, value);
  const hide = i >= 0 ? fixed(at, path, branches[i]) : [];
  return [
    picker(at, path, branches, value),
    i >= 0 && !('const' in branches[i]!) ? field({ ...at, hide }, path, branches[i], value) : null, // the pick has said a constant
  ];
}
