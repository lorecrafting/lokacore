// Why not (docs/system/book-ui.md, Why not): whether a condition holds in the playtest as it stands, each of its
// lines yes or no with what is so now, the first no first; and beside a no, what makes it so: a cheat, a recorded step
// that Undo step takes back, else the way to what decides it. It asks the game the page runs (play/now.ts), no server.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import {
  now,
  refString,
  scheduledAt,
  verdict,
  whereIs,
  type DefinitionRef,
  type Policy,
  type Verdict,
  type World,
} from '../../../../kernel/ts/play/now.ts';
import { lines, told, worded, type Line, type Obj } from '../../../../kernel/ts/play/say.ts';
import { buildType, space } from '../../book/tokens.ts';
import type { Cheat } from '../cheat.ts';
import { ink } from './build.ts';
import { opened, toggle, type At, type Step } from './formwrite.ts';
import { given } from './given.ts';
import { known } from './known.ts';
import { hourOf, until } from './play.tsx'; // a cycle: read at render time only
import { oneName, refOf } from './refs.ts';
import { row, tell } from './roomedit.tsx';
import { names } from './sentencepick.tsx';
import { act } from './sheet.tsx';
import { sheetOf } from './story.tsx';

const WORDS = {
  ask: 'Would it happen now?',
  verdict: (v: Verdict) => (v === 'depends' ? 'depends on who it is about' : v ? 'yes' : 'no'),
  now: (is: string) => ` Now: ${is}.`,
  unset: 'not set',
  notStarted: 'not started',
  set: 'Set now',
  advance: (hour: number) => `Advance to ${hour}:00`,
  go: 'Go there',
  setBy: 'What sets it',
  open: 'Open',
  heads: { all: ['all of these', 'not all of these'], any: ['one of these', 'none of these'] },
  room: (name: string, hour?: number) =>
    `in ${name}${hour === undefined ? '' : `, by their schedule from ${hour}:00`}`,
  held: (name: string) => `${name} has it`,
  player: 'the player has it',
  dead: 'dead',
  none: 'not in the world now',
};

const world = () => given?.game.world?.();
const nameOf = (ref: string) => oneName(ref, known.files, known.story, known.rooms);
const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);

/** Where the person or item `ref` is, in words. */
export function whereWords(w: World, ref: string) {
  const at = whereIs(w, ref);
  if (typeof at === 'string') return WORDS[at];
  if ('room' in at) return WORDS.room(nameOf(at.room), scheduledAt(w, ref));
  return at.held === 'player' ? WORDS.player : WORDS.held(nameOf(at.held));
}
export const cheat = (c: Cheat) => () => void tell(given?.cheat?.(c) ?? '');
/** To the room the person or item `ref` is in; none while they are in the player's, or in none. */
export function goThere(w: World, ref: string, key: string) {
  const at = whereIs(w, ref);
  const room = typeof at === 'object' && 'room' in at && keyOf(at.room);
  return room && room !== given?.here()
    ? act(WORDS.go, cheat({ op: 'go_to_room', room }), undefined, `go ${key}`)
    : null;
}

/** What is so now for leaf `p`, in words; undefined where yes or no says it all. */
function nowWords(w: World, p: Policy, target?: string) {
  if (p.op === 'npc_present') return whereWords(w, refString(p.npc));
  const is = now(w, p, target);
  if (p.op === 'quest_state' && is === undefined) return WORDS.notStarted;
  if (p.op === 'fact_compare' && is === undefined && !p.subject) return WORDS.unset;
  if (is === undefined || is === null) return undefined;
  if (p.op === 'time_window') return `${is}:00`;
  if (p.op === 'resource_compare' && p.at_least_percent !== undefined) return `${is}%`;
  if (p.op === 'visited_count') return worded(p.op, 'at_least', is, names);
  if (p.op === 'sky')
    return worded(
      p.op,
      Object.keys(p).find((k) => k !== 'op')!,
      is,
      names,
    );
  const field = p.op === 'quest_state' ? 'state' : 'equals';
  return worded(typeof is === 'number' ? '' : p.op, field, is, names);
}

type Calendar = Parameters<typeof until>[2];
/** The press that makes leaf `p` say `want`, where the playtest can be changed so. */
function setNow(w: World, p: Policy, want: boolean, key: string): ReactNode {
  const set = (c: Cheat) => act(WORDS.set, cheat(c), undefined, `set ${key}`);
  switch (p.op) {
    case 'fact_compare': {
      if (p.subject || p.npc || p.item || p.with) return null; // the cheat sets no fact kept per person
      const value = want ? p.equals : typeof p.equals === 'boolean' ? !p.equals : undefined;
      return value === undefined ? null : set({ op: 'set_fact', fact: p.fact.key, value });
    }
    case 'fact_at_least':
      return p.subject || p.npc || p.item || p.with
        ? null
        : set({ op: 'set_fact', fact: p.fact.key, value: want ? p.at_least : p.at_least - 1 });
    case 'level_compare':
      return want ? set({ op: 'set_level', level: p.at_least, points: {} }) : null;
    case 'has_item':
      return want ? set({ op: 'hold_item', item: p.item.key }) : null;
    case 'status_active':
      return want && p.subject === 'self'
        ? set({ op: 'apply_status', status: p.status.key })
        : null;
    case 'npc_present':
      return want ? goThere(w, refString(p.npc), key) : null;
    case 'time_window': {
      const hour = want ? p.from : p.to;
      const c = w.cartridge.calendar as Calendar;
      const minutes = until({ at: hour * hourOf(c) }, w.state.clock, c);
      return act(
        WORDS.advance(hour),
        () => void tell(given?.advance?.(minutes) ?? ''),
        undefined,
        `set ${key}`,
      );
    }
  }
  return null;
}
/** The way to what decides leaf `p`: what sets its fact, or its quest. */
function decides(p: Policy, key: string) {
  const fact = 'fact' in p && p.fact ? refString(p.fact) : undefined;
  if (fact) return act(WORDS.setBy, () => known.open(`trace:${fact}`), undefined, `by ${key}`);
  const quest = 'quest' in p && p.quest ? refString(p.quest) : undefined;
  const sheet = sheetOf(quest);
  return sheet ? act(WORDS.open, () => known.open(sheet), undefined, `by ${key}`) : null;
}

const nodeAt = (p: Policy, path: Step[]) => path.reduce((v: any, s) => v[s], p) as Policy;
/** The condition's lines, each block at the top with a no before those without. `bad`: a no that keeps the whole from
 * holding, not one in a group that holds without it, nor one under a `not`, where a yes would be the wrong way. */
function ordered(w: World, p: Policy, target?: string, event?: boolean) {
  const all = lines(p, names).map((l) => ({ l, v: verdict(w, nodeAt(p, l.path), target, event) }));
  const within = (x: Line, g: Line) => g.group && g.at.every((s, i) => x.path[i] === s);
  const holds = (x: Line) => all.some((g) => within(x, g.l) && g.v !== false); // a group round it that is no no
  const blocks: (typeof all)[] = [];
  for (const x of all) x.l.depth === 0 ? blocks.push([x]) : blocks.at(-1)!.push(x);
  return blocks
    .toSorted((a, b) => Number(b[0]!.v === false) - Number(a[0]!.v === false))
    .flatMap((b) =>
      b.map((x) => ({
        ...x,
        bad: x.v === false && !x.l.path.includes('item') && !holds(x.l),
      })),
    );
}
/** Condition `p` in the playtest now; `about` is the ref it is asked at (a dialogue's speaker), `event`: a rule's. */
export function whyRows(p: Policy, about?: string, event?: boolean) {
  const w = world();
  if (!w) return null;
  const target = about ? w.entityIds[about] : undefined;
  return ordered(w, p, target, event).map((x) => line(w, p, x, target));
}
type Judged = ReturnType<typeof ordered>[number];
function line(w: World, p: Policy, { l, v, bad }: Judged, target?: string) {
  const key = l.path.join('.');
  const leaf = nodeAt(p, l.at);
  const said = l.pieces ? told(l.pieces) : WORDS.heads[l.group!][l.not ? 1 : 0];
  const is = l.pieces && nowWords(w, leaf, target);
  const fix = l.pieces && bad ? (setNow(w, leaf, !l.not, key) ?? decides(leaf, key)) : null;
  const same = SAME.includes(leaf.op) && said.endsWith(` ${is}`); // the line has said it; a limit's last word has not
  const more = is === undefined || same ? '' : WORDS.now(is);
  return (
    <View
      key={`why ${key}`}
      style={{ ...row, paddingHorizontal: 0, paddingLeft: l.depth * space.lg }}
    >
      <Text style={{ ...SAID, color: ink(bad ? 'danger' : 'fg') }}>
        {`${WORDS.verdict(v)}: ${said}.${more}`}
      </Text>
      {fix}
    </View>
  );
}
const SAME = ['fact_compare', 'quest_state', 'barrier_state', 'sky'];
const SAID = { ...buildType.note, textAlign: 'left', flexShrink: 1 } as const; // mutate-skip: style

/** The compiled condition at `path` of the definition a form draws, and who it is asked at; none for one the
 * playtest does not run yet. The compiled one: its patterns filled in, its named conditions opened. */
export function compiledAt(at: At, path: Step[]): { p: Policy; about?: string } | undefined {
  const canon = given?.canon() as Record<string, Record<string, Obj>> | undefined;
  if (!canon) return undefined;
  const deep = at.entry ?? 0;
  const ref = refOf(at.file, known.files);
  const hit = deep
    ? Object.values(canon[SECTION[at.kind ?? ''] ?? at.kind ?? ''] ?? {}).find(
        (d) => d.key === path[1],
      )
    : ref && Object.values(canon).find((s) => s && Object.hasOwn(s, ref))?.[ref];
  const p = path.slice(deep).reduce((v: any, s) => v?.[s], hit) as Policy | undefined;
  if (!hit || !p || typeof p !== 'object' || !('op' in p)) return undefined;
  const npc = at.kind === 'dialogues' && (hit.npc as DefinitionRef | undefined);
  return { p, ...(npc && { about: refString(npc) }) };
}
const SECTION: Record<string, string> = { actions: 'scripted_actions' }; // where the compiled name is not the folder's

/** Under a condition a form draws: the question, and its answer while open. */
export function askNow(at: At, path: Step[]) {
  const found = world() && compiledAt(at, path);
  if (!found) return null;
  const key = `why ${at.file} ${path.join('.')}`;
  const open = opened.has(key);
  return (
    <View key={key}>
      <View style={{ ...row, paddingHorizontal: 0 }}>
        {act(WORDS.ask, () => toggle(key), open, key)}
      </View>
      {open ? whyRows(found.p, found.about, at.kind === 'reactions') : null}
    </View>
  );
}
