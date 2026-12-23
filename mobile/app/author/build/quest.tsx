// A quest's own page (docs/design/build-open-page.md, The editors: Quest; slice 9): what a player goes through, folded at
// its head, then its five parts in that order: Start, Goal, Endings, Failure, Journal. Its plain form stays under Fields.
import type { ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { Ending } from '../../../../kernel/ts/play/questpath.ts';
import { choices, reachable } from '../../../../kernel/ts/play/world_card.ts';
import { size, space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { deep, formOf, type Form } from './first.tsx';
import { INPUT } from './form.tsx';
import { drafts, type Obj } from './formwrite.ts';
import { addRule, listed, newRule } from './homes.tsx';
import { inspected } from './inspected.tsx'; // a cycle: read at render time only
import { known } from './known.ts';
import { addOne } from './mechanic.tsx';
import { journal } from './questjournal.tsx';
import { endRows, line, lined, playLine, walkthrough } from './questwalk.tsx';
import { madeQuest, nameOf, pathOf, wayRow } from './questways.ts';
import { calendar, dayOf } from './play.tsx';
import { ordered } from './refs.ts';
import { foot, refusal } from './roomedit.tsx';
import { act, sheets } from './sheet.tsx';
import { referrers } from './thing.tsx';

const WORDS = {
  start: 'Start',
  goal: 'Goal',
  endings: 'Endings',
  failure: 'Failure',
  after: 'What follows',
  journal: 'Journal',
  offer: '＋ Add offer',
  startRule: '＋ Add rule that starts it',
  limit: '＋ Add time limit',
  repeat: '＋ Make it repeatable',
  patrol: '＋ Add patrol',
  expedition: '＋ Add expedition',
  journalAdd: '＋ Add journal',
  ending: 'New ending',
  addEnding: 'Add ending',
  failing: 'New way to fail',
  addFailing: 'Add way to fail',
  noEnding: 'Nothing ends it yet.',
  fields: 'Fields',
};
const refAt = (key: string) => known.nodes.find((n) => n.ref.endsWith(`:quest/${key}`))?.ref ?? '';
const areaOf = (file: string) => /^areas\/([^/]+)\//.exec(file)?.[1] ?? null;

/** A new rule that ends or fails the quest with a typed ending, or starts it. */
function ruleThat(ref: string, area: string | null, step: Obj, state?: string) {
  const quest = ref.slice(ref.lastIndexOf('/') + 1);
  // it waits for someone to enter a room, of the quest's own area where it has one: the author picks what it waits for
  const here = known.rooms.find((r) => r.key === known.here() && (!area || r.area === area));
  const room = (here ?? known.rooms.find((r) => r.area === area))?.key;
  const on = { event: 'entity_entered_room', ...(room && { room }) };
  const when = state && { when: { op: 'quest_state', quest, state } };
  newRule(area, on, { ...when, steps: [{ ...step, quest }] });
}
const KEY = /^[a-z][a-z0-9_]*$/; // an ending's key (the schema's)
/** A typed ending, and the rule made that brings it. */
function newEnding(ref: string, area: string | null, op: 'quest.resolve' | 'quest.fail') {
  const [label, add] =
    op === 'quest.fail' ? [WORDS.failing, WORDS.addFailing] : [WORDS.ending, WORDS.addEnding];
  const box = `${op} ${ref}`;
  const make = () => {
    const outcome = (drafts.get(box) ?? '')
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, '_');
    if (!KEY.test(outcome)) return;
    drafts.delete(box);
    ruleThat(ref, area, { op, outcome }, 'active');
  };
  return lined(
    box,
    <TextInput
      key="name"
      accessibilityLabel={label}
      placeholder={label}
      placeholderTextColor={ink('dim')}
      style={INPUT}
      defaultValue={drafts.get(box)}
      onChangeText={(t) => void drafts.set(box, t)}
      onSubmitEditing={make}
    />,
    act(add, make, undefined, `add ${box}`),
  );
}

const OPEN = ['offer', 'deadline']; // a few fields that say it all
/** A new offer: by whoever is on the page's room, else the first person its file may name, as one by no one does not compile. */
function offered(file: string) {
  const may = choices('npc', reachable(known.nodes, known.story, file));
  const [npc] = ordered('npc', may, known.nodes, known.story, known.rooms, known.here()).keys;
  return { label: { prose: '~' }, ...(npc && { target: { kind: 'npc', npc } }) };
}
/** What a new field starts as, where the least one would not compile; a limit: a day. */
const SEEDS: Record<string, ((file: string) => Obj) | undefined> = {
  offer: offered,
  deadline: () => ({ after: dayOf(calendar()), outcome: 'late' }),
};
/** Field `k` of `f`, or the Add, called `label`, that makes it. */
function one(f: Form, k: string, label = '') {
  if (Object.hasOwn(f.doc, k)) return deep(f, [k], OPEN.includes(k) ? 'open' : undefined);
  if (!label || !Object.hasOwn(f.props, k)) return null;
  const root = { as: 'object', props: f.props, required: f.need } as const;
  const seed = SEEDS[k];
  const at = seed ? { ...f.at, seed: () => seed(f.at.file) } : f.at;
  return lined(`add ${k}`, ...addOne(at, root, k, label));
}
const outcomes = (of?: Ending[]) => of?.map((e) => e.outcome) ?? [];
type Parts = [name: string, of: ReactNode][];
/** How it begins and what the player is to do. */
function begins(ref: string, f: Form): Parts {
  const p = pathOf(ref); // none until the game holds it
  const goal = (f.doc.objective as Obj | undefined)?.evidence;
  const starts = () => ruleThat(ref, areaOf(f.at.file), { op: 'quest.activate' });
  return [
    [
      WORDS.start,
      [
        listed(`${ref} starts`, p?.starts.map(wayRow) ?? []),
        one(f, 'offer', WORDS.offer),
        lined('rule', act(WORDS.startRule, starts, undefined, 'starts it')),
      ],
    ],
    [
      WORDS.goal,
      [
        deep(f, ['objective'], 'bare'),
        one(f, 'patrol', goal === 'patrol' ? WORDS.patrol : ''),
        one(f, 'expedition', goal === 'expedition' ? WORDS.expedition : ''),
        one(f, 'exchange'),
      ],
    ],
  ];
}
/** How it ends, what the journal says of it, and what follows. */
function ends(ref: string, f: Form): Parts {
  const p = pathOf(ref);
  const area = areaOf(f.at.file);
  const key = ref.slice(ref.lastIndexOf('/') + 1);
  return [
    [
      WORDS.endings,
      [
        p && !p.endings.length ? line(WORDS.noEnding, 'none') : null,
        listed(`${ref} endings`, endRows(p?.endings ?? [])),
        newEnding(ref, area, 'quest.resolve'),
      ],
    ],
    [
      WORDS.failure,
      [
        listed(`${ref} fails`, endRows(p?.failures ?? [], f.doc.deadline)),
        one(f, 'deadline', WORDS.limit),
        newEnding(ref, area, 'quest.fail'),
        one(f, 'repeatable', WORDS.repeat),
      ],
    ],
    [
      WORDS.journal,
      Object.hasOwn(f.doc, 'journal')
        ? journal(f, outcomes(p?.endings), outcomes(p?.failures))
        : one(f, 'journal', WORDS.journalAdd),
    ],
    [
      WORDS.after,
      [
        listed(`${ref} after`, p?.after.map(wayRow) ?? []),
        lined('acts', addRule(area, { event: 'quest_resolved', quest: key })),
      ],
    ],
  ];
}
// a part's name stands over its fields' own. mutate-skip: layout
const RULE = {
  height: size.rule,
  backgroundColor: ink('line'),
  marginHorizontal: space.md,
  marginTop: space.xl,
} as const;
const HEAD = {
  ...type.control,
  color: ink('fg'),
  paddingHorizontal: space.md,
  paddingTop: space.lg,
} as const;
function body(key: string) {
  const ref = refAt(key);
  const file = known.files[ref];
  const f = file ? formOf(file) : null;
  const made = madeQuest(ref);
  if (!file || !f) return refusal();
  return [
    refusal(),
    playLine(ref),
    <View key="name">{deep(f, ['name'])}</View>,
    made && walkthrough(ref, made),
    ...[...begins(ref, f), ...ends(ref, f)].map(([name, of]) => (
      <View key={name}>
        <View style={RULE} />
        <Text accessibilityRole="header" style={HEAD}>
          {name}
        </Text>
        {of}
      </View>
    )),
    lined(
      'fields',
      act(WORDS.fields, () => known.open(`def:${file}`)),
    ),
    foot(key, file, `quest:${key}`, referrers(file)),
  ];
}

sheets.quest = {
  title: (key) => (refAt(key) ? nameOf(refAt(key)) : key),
  body: (key) => [inspected(known.files[refAt(key)], refAt(key)), body(key)],
  file: (key) => known.files[refAt(key)],
};
