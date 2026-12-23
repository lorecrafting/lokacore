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
import { inherits, journal } from './questjournal.tsx';
import { endRows, late, line, lined, playLine, walkthrough } from './questwalk.tsx';
import { entered, inGame, madeQuest, nameOf, pathOf, wayRows } from './questways.ts';
import { calendar, dayOf } from './play.tsx';
import { ownCaption } from './captions.ts';
import { ordered } from './refs.ts';
import { foot, refusal, tell } from './roomedit.tsx';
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
  inherited: (field: string) => `${field}: written in the quest it extends. See Fields.`,
  noRoom: 'Each room here already has a rule for this quest that would clash. Add a room first.',
  badName: 'Start the name with a letter, and use only letters, numbers and spaces.',
  noOfferer: 'To offer it, add a person first.',
  notYet: 'Not in the game yet: see Checks.',
  fields: 'Fields',
};
const refAt = (key: string) => known.nodes.find((n) => n.ref.endsWith(`:quest/${key}`))?.ref ?? '';
/** Quest `key`'s file: the game's, else, not in it yet, the one it was just made in. */
const fileOf = (key: string): string | undefined => known.files[refAt(key)] ?? known.made[key];
const areaOf = (file: string) => /^areas\/([^/]+)\//.exec(file)?.[1] ?? null;

type Goal = { evidence?: string; policy?: Obj };
const running = (quest: string, state = 'active') => ({ op: 'quest_state', quest, state });
/** What must hold for a rule to end the quest: the engine refuses an ending whose goal is not met, and the whole step with it. */
function mayEnd(quest: string, { evidence, policy }: Goal) {
  if (evidence === 'post_activation_event') return running(quest, 'objectives_complete');
  if (!policy) return running(quest);
  const goal = policy.op === 'all' ? (policy.items as Obj[]) : [policy];
  return { op: 'all', items: [running(quest), ...goal] };
}
/** And to fail it: that it runs, its goal met or not. */
const mayFail = (quest: string, { evidence }: Goal) =>
  evidence === 'post_activation_event'
    ? { op: 'any', items: [running(quest), running(quest, 'objectives_complete')] }
    : running(quest);
/** Compiled references written as a source file does: by key. */
const byKey = (v: unknown) =>
  JSON.parse(JSON.stringify(v ?? null), (_, x) => (x?.cartridge_id && x.key) || x);
const mine: { quest: string; starts: boolean; room: string; rule: string }[] = []; // the rules made since the page loaded: the game may not hold them yet
/** A new rule with `step` for `quest`, once `when` holds. It waits for the player to enter a room, which the author may
 * change: one of the quest's own area where it has one, where no rule like it waits yet if one can be spared, so two endings
 * are told apart; none where it would start and end the quest in one move, which the engine refuses with the move. */
function ruleThat(quest: string, area: string | null, step: Obj, when?: Obj) {
  const starts = step.op === 'quest.activate';
  const p = pathOf(refAt(quest));
  const ends = [...(p?.endings ?? []), ...(p?.failures ?? [])].flatMap((e) => e.by);
  /** The rooms where a rule that starts it (`first`), or one that ends it, waits. */
  const waiting = (first: boolean) => [
    ...entered(first ? (p?.starts ?? []) : ends),
    ...mine.flatMap((m) =>
      m.quest === quest && m.starts === first && !inGame(m.rule) ? [m.room] : [],
    ),
  ];
  const [taken, used] = [waiting(!starts), waiting(starts)];
  const may = known.rooms.filter((r) => (!area || r.area === area) && !taken.includes(r.key));
  const own = may.filter((r) => !used.includes(r.key));
  const shared = may.filter((r) => used.includes(r.key));
  // the last room of its own is left for the other sort of rule, while the quest has none: with no room left it is refused
  const other = starts ? ends.length : p?.offer || p?.starts.length;
  const last = own.length === 1 && !taken.length && !other;
  const free = own.length && !(last && shared.length) ? own : shared;
  const room = (free.find((r) => r.key === known.here()) ?? free[0])?.key;
  if (!room) return (tell(WORDS.noRoom), false);
  const on = { event: 'entity_entered_room', room, player: true };
  const rule = newRule(area, on, { ...(when && { when }), steps: [{ ...step, quest }] });
  return !!mine.push({ quest, starts, room, rule });
}
const KEY = /^[a-z][a-z0-9_]*$/; // an ending's key (the schema's)
/** A typed ending, and the rule made that brings it. */
function newEnding(
  quest: string,
  area: string | null,
  op: 'quest.resolve' | 'quest.fail',
  when: Obj,
) {
  const [label, add] =
    op === 'quest.fail' ? [WORDS.failing, WORDS.addFailing] : [WORDS.ending, WORDS.addEnding];
  const box = `${op} ${quest}`;
  const make = () => {
    const outcome = (drafts.get(box) ?? '')
      .trim()
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[\s-]+/g, '_');
    if (!outcome) return;
    if (!KEY.test(outcome)) return void tell(WORDS.badName);
    if (ruleThat(quest, area, { op, outcome }, when)) drafts.delete(box);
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
  const [npc] = ordered('npc', people(file), known.nodes, known.story, known.rooms, known.here()).keys; // prettier-ignore
  return { label: { prose: '~' }, target: { kind: 'npc', npc } };
}
const people = (file: string) => choices('npc', reachable(known.nodes, known.story, file));
/** What a new field starts as, where the least one would not compile; a limit: a day. */
const SEEDS: Record<string, ((file: string) => Obj) | undefined> = {
  offer: offered,
  deadline: () => ({ after: dayOf(calendar()), outcome: 'late' }),
};
/** Field `k` of `f`, or the Add, called `label`, that makes it; one its parent writes says so, as an Add would take its
 * place. */
function one(f: Form, k: string, label = '') {
  if (inherits(f, [k])) return line(WORDS.inherited(ownCaption('quests', [k]) ?? k), k);
  if (Object.hasOwn(f.doc, k)) return deep(f, [k], OPEN.includes(k) ? 'open' : undefined);
  if (!label || !Object.hasOwn(f.props, k)) return null;
  const root = { as: 'object', props: f.props, required: f.need } as const;
  const seed = SEEDS[k];
  const at = seed ? { ...f.at, seed: () => seed(f.at.file) } : f.at;
  const add = addOne(at, root, k, label);
  if (add.length && k === 'offer' && !people(f.at.file).length) return line(WORDS.noOfferer, k);
  return lined(`add ${k}`, ...add);
}
const outcomes = (of?: Ending[]) => of?.map((e) => e.outcome) ?? [];
type Parts = [name: string, of: ReactNode][];
/** How quest `key` begins and what the player is to do. */
function begins(key: string, f: Form): Parts {
  const p = pathOf(refAt(key)); // none until the game holds it
  const goal = (f.doc.objective as Obj | undefined)?.evidence;
  const starts = () => ruleThat(key, areaOf(f.at.file), { op: 'quest.activate' });
  return [
    [
      WORDS.start,
      [
        listed(`${key} starts`, wayRows(p?.starts ?? [])),
        one(f, 'offer', WORDS.offer),
        lined('rule', act(WORDS.startRule, starts, undefined, 'starts it')),
      ],
    ],
    [
      WORDS.goal,
      [
        inherits(f, ['objective']) ? one(f, 'objective') : deep(f, ['objective'], 'bare'),
        one(f, 'patrol', goal === 'patrol' ? WORDS.patrol : ''),
        one(f, 'expedition', goal === 'expedition' ? WORDS.expedition : ''),
        one(f, 'exchange'),
      ],
    ],
  ];
}
/** What a rule that answers quest `key` waits for: an ending, which it must name, or with none yet its start. */
const answering = (quest: string, end?: Ending) =>
  end
    ? { event: 'quest_resolved', quest, outcome: end.outcome }
    : { event: 'quest_activated', quest };
/** Whether what its parent asks for is still to be known: the game holds a child whole. */
const unread = (f: Form, made?: object) => f.doc.extends !== undefined && !made;
/** How it ends, what the journal says of it, and what follows. */
function ends(key: string, f: Form): Parts {
  const p = pathOf(refAt(key));
  const area = areaOf(f.at.file);
  const made = madeQuest(refAt(key));
  // one that extends another has its goal from both: only the compiled one is whole
  const goal = ((f.doc.extends && byKey(made?.objective)) || f.doc.objective || {}) as Goal;
  const itself = ['patrol', 'expedition', 'exchange'].some((k) => (made ?? f.doc)[k]); // the engine ends these
  return [
    [
      WORDS.endings,
      [
        p && !p.endings.length ? line(WORDS.noEnding, 'none') : null,
        listed(`${key} endings`, endRows(p?.endings ?? [])),
        itself || unread(f, made) ? null : newEnding(key, area, 'quest.resolve', mayEnd(key, goal)),
      ],
    ],
    [
      WORDS.failure,
      [
        listed(`${key} fails`, endRows(p?.failures ?? [], late(f.doc.deadline ?? made?.deadline))),
        one(f, 'deadline', WORDS.limit),
        unread(f, made) ? null : newEnding(key, area, 'quest.fail', mayFail(key, goal)),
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
        listed(`${key} after`, wayRows(p?.after ?? [])),
        lined('acts', addRule(area, answering(key, p?.endings[0]))),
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
  const file = fileOf(key);
  const f = file ? formOf(file) : null;
  const made = madeQuest(ref);
  if (!file || !f) return refusal();
  return [
    refusal(),
    made ? playLine(ref) : line(WORDS.notYet, 'not yet'),
    <View key="name">{deep(f, ['name'])}</View>,
    made && walkthrough(ref, made),
    ...[...begins(key, f), ...ends(key, f)].map(([name, of]) => (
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
  file: fileOf,
};
