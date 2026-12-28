// A quest's own page (questpage.tsx): what an Add on it makes, and what its foot holds. Its plain form stays under All settings.
import type { ReactNode } from 'react';
import { TextInput } from 'react-native';
import type { Ending } from '../../../../kernel/ts/play/questpath.ts';
import { choices, reachable } from '../../../../kernel/ts/play/world_card.ts';
import { ink } from './build.ts';
import { formOf, type Form } from './first.tsx';
import { INPUT } from './form.tsx';
import { drafts, opened, type Obj, type Step } from './formwrite.ts';
import { addRule, heading, listed, newRule } from './homes.tsx';
import { inspected } from './inspected.tsx'; // a cycle: read at render time only
import { known } from './known.ts';
import { addOne } from './mechanic.tsx';
import { inherits, journalAdds, rareWords, rate } from './questjournal.tsx';
import { addsKey, openAt, questFoot, questStops } from './questpage.tsx';
import { SHOW } from './questshown.tsx';
import { line, lined, playLine, walkthrough } from './questwalk.tsx';
import { entered, inGame, madeQuest, nameOf, pathOf, wayRows } from './questways.ts';
import { calendar, dayOf } from './play.tsx';
import { nameOf as oneCalled } from './captions.ts';
import { ordered } from './refs.ts';
import { unread } from './fresh.tsx';
import { foot, refusal, tell } from './roomedit.tsx';
import { unplaced } from './unplaced.tsx';
import { act, sheets } from './sheet.tsx';
import { referrers } from './thing.tsx';
import { byKey, wholeOf } from './whole.ts';

export const WORDS = {
  after: 'What follows',
  offer: 'Offer',
  startRule: 'Rule that starts it',
  limit: 'Time limit',
  repeat: 'Can be taken again',
  patrol: 'Patrol',
  expedition: 'Expedition',
  journalAdd: 'Journal',
  unnamed: (what: string, add: string) => `Type the name first, in ${what}, then press ${add}.`,
  ending: 'New ending',
  addEnding: 'Add ending',
  failing: 'New way to fail',
  addFailing: 'Add way to fail',
  noRoom: 'Each room here already has a rule for this quest that would clash. Add a room first.',
  badName: 'Start the name with a letter, and use only letters, numbers and spaces.',
  noOfferer: 'To offer it, add a person first.',
  notYet: 'Not in the game yet: see Checks.',
  fields: 'All settings',
};
const refAt = (key: string) => known.nodes.find((n) => n.ref.endsWith(`:quest/${key}`))?.ref ?? '';
/** Quest `key`'s file: the game's, else, not in it yet, the one it was just made in. */
const fileOf = (key: string): string | undefined =>
  known.files[refAt(key)] ?? known.made[`quest:${key}`];
const areaOf = (file: string) => /^areas\/([^/]+)\//.exec(file)?.[1] ?? null;

type Goal = { evidence?: string };
const running = (quest: string, state = 'active') => ({ op: 'quest_state', quest, state });
/** What must hold for a rule to end the quest: the engine refuses an ending whose goal is not met, and the player's move with
 * it. Read from the quest as the world is built (lib/loka/content/conditions.ex), so a goal changed later is the one it waits for. */
const mayEnd = (quest: string) => ({ op: 'quest_ready', quest });
/** And to fail it: that it runs, its goal met or not. */
const mayFail = (quest: string) => ({
  op: 'any',
  items: [running(quest), running(quest, 'objectives_complete')],
});
const mine: { quest: string; starts: boolean; room: string; rule: string }[] = []; // the rules made since the page loaded: the game may not hold them yet
/** A new rule with `step` for `quest`, once `when` holds. It waits for the player to enter a room, which the author may
 * change: one of the quest's own area where it has one, where no rule like it waits yet if one can be spared, so two endings
 * are told apart; none where it would start and end the quest in one move, which the engine refuses with the move. */
function ruleThat(quest: string, area: string | null, step: Obj, when?: Obj, then = () => {}) {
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
  if (!room) return tell(WORDS.noRoom);
  const on = { event: 'entity_entered_room', room, player: true };
  const steps = [{ ...step, quest }, ...(starts ? [] : [SHOW])]; // an ending with no words says nothing in play
  const { name, made } = newRule(area, on, { ...(when && { when }), steps }, steps.length - 1);
  const one = { quest, starts, room, rule: name };
  mine.push(one);
  void made.then((ok) => (ok ? then() : mine.splice(mine.indexOf(one), 1)));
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
  const say = (why: string) => tell(why, box); // beside the box: the sheet's top may be out of sight
  const make = () => {
    const outcome = (drafts.get(box) ?? '')
      .trim()
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[\s-]+/g, '_');
    if (!outcome) return say(WORDS.unnamed(label, add));
    if (!KEY.test(outcome)) return say(WORDS.badName);
    ruleThat(quest, area, { op, outcome }, when, () => void drafts.delete(box)); // refused, the words stay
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
    refusal(box),
  );
}

/** A new offer: by whoever is on the page's room, else the first person its file may name, as one by no one does not compile. */
function offered(file: string) {
  const [npc] = ordered('npc', people(file), known.nodes, known.story, known.rooms, known.here()).keys; // prettier-ignore
  return { label: { prose: '~' }, target: { kind: 'npc', npc } };
}
const people = (file: string) => choices('npc', reachable(known.nodes, known.story, file));
/** A new time limit: whole days, and an hour or more of play where time follows the real clock, which can make a day minutes. */
const aLimit = () => {
  const day = dayOf(calendar());
  return Math.max(1, Math.ceil((3600 * (rate() ?? 0)) / day)) * day;
};
/** What a new field starts as, where the least one would not compile. */
const SEEDS: Record<string, ((file: string) => Obj) | undefined> = {
  offer: offered,
  deadline: () => ({ after: aLimit(), outcome: 'late' }),
};
/** The Add, called `label`, of field `k`; none where the file or its parent has it, as it would take its place. */
function addField(f: Form, k: string, label: string, first: () => void) {
  if (Object.hasOwn(f.doc, k) || inherits(f, [k]) || !Object.hasOwn(f.props, k)) return null;
  const root = { as: 'object', props: f.props, required: f.need } as const;
  const seed = SEEDS[k];
  const at = seed ? { ...f.at, seed: () => seed(f.at.file) } : f.at;
  const add = addOne(at, root, k, label, first);
  if (add.length && k === 'offer' && !people(f.at.file).length) return line(WORDS.noOfferer, k);
  return lined(`add ${k}`, ...add);
}
/** What a rule that answers quest `key` waits for: an ending, which it must name, or with none yet its start. */
const answering = (quest: string, end?: Ending) =>
  end
    ? { event: 'quest_resolved', quest, outcome: end.outcome }
    : { event: 'quest_activated', quest };
/** All that can be added to it: what it lacks, how it ends, and where the file takes one. */
function adds(key: string, f: Form, made?: object): ReactNode[] {
  const { file } = f.at;
  const area = areaOf(file);
  const unread = f.doc.extends !== undefined && !made; // what its parent asks for is still to be known
  // one that extends another has its goal from both: only the compiled one is whole
  const goal = ((f.doc.extends && byKey((made as Obj)?.objective)) ||
    f.doc.objective ||
    {}) as Goal;
  const itself = ['patrol', 'expedition', 'exchange'].some((k) => ((made ?? f.doc) as Obj)[k]); // the engine ends these
  const open = (stop: string, path: Step[]) => (
    opened.delete(addsKey(file)),
    openAt(file, stop, path)
  );
  const one = (k: string, label: string, stop: string) =>
    addField(f, k, label, () => open(stop, [k]));
  const late = String((f.doc.deadline as Obj | undefined)?.outcome ?? 'late');
  const starts = () => ruleThat(key, area, { op: 'quest.activate' });
  return [
    unread || itself ? null : newEnding(key, area, 'quest.resolve', mayEnd(key)),
    unread ? null : newEnding(key, area, 'quest.fail', mayFail(key)),
    one('offer', WORDS.offer, 'begins'),
    lined('rule', act(WORDS.startRule, starts, undefined, 'starts it')),
    one('deadline', WORDS.limit, `end ${late}`),
    goal.evidence === 'patrol' && one('patrol', WORDS.patrol, 'goal'),
    goal.evidence === 'expedition' && one('expedition', WORDS.expedition, 'goal'),
    one('repeatable', WORDS.repeat, 'is'),
    Object.hasOwn(f.doc, 'journal')
      ? journalAdds(f, open)
      : one('journal', WORDS.journalAdd, 'begins'),
  ];
}
function body(key: string) {
  const ref = refAt(key);
  const file = fileOf(key);
  const f = file ? formOf(file) : undefined;
  const made = madeQuest(ref);
  if (!file || !f) return f === null ? refusal() : unread(`quest:${key}`, file);
  const p = pathOf(ref);
  const from = f.doc.extends;
  const q = {
    ...{ ref, key, file, f, whole: wholeOf(f.doc, made), unread: !!from && !made },
    parent: from === undefined ? undefined : oneCalled('quest', from),
  };
  const ends = [...(p?.endings ?? []), ...(p?.failures ?? [])];
  const rest = [
    rareWords(
      f,
      ends.map((e) => e.outcome),
    ),
    p?.after.length ? heading(WORDS.after) : null,
    listed(`${key} after`, wayRows(p?.after ?? [])),
    lined('acts', addRule(areaOf(file), answering(key, p?.endings[0]))),
    lined(
      'fields',
      act(WORDS.fields, () => known.open(`def:${file}`)),
    ),
    foot(key, file, `quest:${key}`, referrers(file)),
  ];
  const walk = made && walkthrough(ref, made);
  return [
    refusal(),
    unplaced(file),
    made ? playLine(ref) : line(WORDS.notYet, 'not yet'),
    ...questStops(q),
    questFoot(q, walk?.turn, { adds: adds(key, f, made), rest }),
    walk?.body,
  ];
}

sheets.quest = {
  title: (key) => (refAt(key) ? nameOf(refAt(key)) : key),
  body: (key) => [inspected(known.files[refAt(key)], refAt(key)), body(key)],
  file: fileOf,
};
