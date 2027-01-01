// The playtest's page (docs/system/book-ui.md, Playtest): what time it is there and moving it on,
// checkpoints, editing its state, and reading it, all through panel.tsx's own paths (placeHooks): a cheat is a
// recorded step, a replay starts the game over. The play line on the strip opens it.
import { cloneElement, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { Loaded, Timings } from '../../../../kernel/ts/play/timings.ts';
import { sayBy } from '../../../../kernel/ts/play/say.ts';
import { verdicts, type Checked } from '../../../../kernel/ts/play/verdicts.ts';
import { size, space } from '../../book/tokens.ts';
import type { Cheat } from '../cheat.ts';
import type { Step } from '../place.ts';
import { ink, sheets } from './build.ts';
import { cheatRows, fieldOf, maybe, said } from './cheats.tsx';
import { tabbed } from './focus.ts';
import { opened, toggle, world } from './formwrite.ts';
import { given } from './given.ts';
import { known } from './known.ts';
import { inRow, refusal, row, run, tell } from './roomedit.tsx';
import { readRows, stepped, WORDS as READING, type Reader } from './reading.tsx';
import { updated as seeUpdated } from './seeas.tsx';
import { name } from './quiet.tsx';
import { act } from './sheet.tsx';
import { strip } from './source.ts';
import { timing } from './timing.tsx';

export const WORDS = {
  play: 'Playtest',
  line: (at: string) => `Playtest · ${at}`,
  at: (day: number, hour: number) => `${hour}:00 on day ${day}`,
  now: (at: string, part = '') => `It is ${[at, part].filter(Boolean).join(', ')}.`,
  anHour: 'Advance an hour',
  until: (part: string) => `Until ${part}`,
  minutes: 'minutes to move on',
  advance: 'Advance',
  round: 'Next round',
  still: 'Time stands still here until you move it on.',
  noClock: 'No clock',
  never:
    'This world has no clock, so time does not pass by itself and a fight stands still. Set how time passes in ',
  settings: 'World settings',
  undo: 'Undo step',
  again: 'Start again',
  checkpoints: 'Checkpoints',
  edit: 'Edit state',
  name: 'checkpoint name',
  save: 'Save checkpoint',
  notSaved: (status: number) => `Not saved: ${status}`,
  notReplayed: (status: number) => `Not replayed: ${status}`,
  badName:
    'A name is up to 64 lower-case letters, digits, - and _, starting with a letter or digit.',
  noSteps: 'That checkpoint has no steps list; nothing changed.',
  replay: (name: string) => `Play from ${name}`,
  pin: 'Set as start',
  empty: 'No checkpoints yet. Play to a point, name it and save it, to come back there later.',
  failed: (n: number) => `${n} ${n === 1 ? 'checkpoint fails' : 'checkpoints fail'}`,
};
const NAME = /^[a-z0-9][a-z0-9_-]{0,63}$/; // kernel/ts/play/live.ts NAME
const START = 'loka.editor.start'; // the pinned start checkpoint's storage key

/** panel.tsx's paths for this game (placeHooks), and the stream's last message (Build.tsx). */
export type Hooks = {
  game: () =>
    | ({
        place: () => { steps: Step[]; stopped?: boolean };
        loaded: Loaded; // this Book's artifact and load time, for a structural edit's timing
        jump: (steps: Step[]) => void;
        undoStep: () => void;
        again: () => void;
        advance: (minutes: number) => string;
        cheat: (cheat: Cheat) => string;
      } & Reader)
    | undefined;
  heard: () => Said;
};
/** The stream's fields this page reads (kernel/ts/play/live.ts), beside live.ts's Message. */
export type Said = { checkpoints?: Checked[]; timings?: Timings };
let hooks: Hooks | undefined;
export const playWith = (given: Hooks) => void (hooks = given);
let shownLine = '';
/** Build's game update: Last step folds this state into its before and after, so a step taken with the page shut
 * still pairs with the one before it; the play line follows the clock; then Preview as may end (seeas.tsx). */
export const updated: typeof seeUpdated = (u) => {
  stepped(hooks?.game());
  const asked = u.kind === 'state' && [...opened].some((k) => k.startsWith('why ')); // an open why is of the world now
  const now = `${playLine()}${clock()?.combat ? ' fight' : ''}`;
  if (asked || now !== shownLine) ((shownLine = now), strip.redraw());
  return seeUpdated(u);
};

const typed: Record<string, string> = { minutes: '60' };
const field = fieldOf(typed);
let names: string[] | undefined; // GET /__author/checkpoints, asked when the page first draws

/** Names this play's world: its steps are that one's, and the server refuses them (421) once it has another open. */
const mine = () => ({ 'x-loka-world': world.page ?? '' });
// not through run: save awaits it inside its own run, which a nested run would skip as busy
const list = async () => {
  const r = await fetch('/__author/checkpoints', { headers: mine() });
  names = r.ok ? ((await r.json()) as string[]) : [];
  known.redraw();
};
const save = (steps: Step[]) =>
  run(async () => {
    const r = await fetch(`/__author/checkpoints/${typed.name}`, {
      method: 'PUT',
      headers: mine(),
      body: JSON.stringify({ steps }),
    });
    if (!r.ok) return WORDS.notSaved(r.status);
    await list();
  });
const replay = (name: string) =>
  run(async () => {
    const r = await fetch(`/__author/checkpoints/${name}`, { headers: mine() });
    if (!r.ok) return WORDS.notReplayed(r.status);
    const { steps } = (await r.json()) as { steps?: Step[] };
    if (!Array.isArray(steps)) return WORDS.noSteps;
    hooks?.game()?.jump(steps);
  });
const pin = (name: string) => {
  if (localStorage.getItem(START) === name) localStorage.removeItem(START);
  else localStorage.setItem(START, name);
  known.redraw();
};
let started = false; // the pinned start is replayed once per load
/** A fresh Book (no steps yet) replays the pinned start checkpoint. */
export function startPinned(game: Game) {
  const name = localStorage.getItem(START);
  if (started || !name || game.place().steps.length) return;
  started = true;
  void fetch(`/__author/checkpoints/${name}`, { headers: mine() })
    .then((r) => r.json())
    .then(({ steps }: { steps?: Step[] }) => Array.isArray(steps) && game.jump(steps))
    .catch(() => {}); // a missing pin starts as unpinned
}

type Cut = { at: number; phase: string };
type Calendar = { units_per_hour?: number; hours_per_day?: number; solar?: Cut[] };
export const calendar = () => (given?.canon?.() as { calendar?: Calendar } | undefined)?.calendar;
/** Whether time passes in this world: it says how (`time_policy`). */
const ticks = () => {
  const { manifest } = (given?.canon?.() ?? {}) as { manifest?: { time_policy?: object } };
  return !!manifest?.time_policy;
};
const clock = () => given?.game?.view?.().view; // none for a place with no game (a test's)
/** When it is in the playtest, to the hour: `19:00 on day 2`; '' with no calendar. */
function when() {
  const c = clock()?.calendar_status;
  return c ? WORDS.at(c.day, c.hour) : '';
}
/** The play line's words. */
export const playLine = () => (when() ? WORDS.line(when()) : WORDS.play);
/** Next round, while a fight is on: the clock moves only when it is told to, so a fight would stand still. With no
 * clock it stands still in play too: a press opens the playtest's page, which says so. */
const round = () => {
  const every = clock()?.combat?.interval;
  const game = hooks?.game();
  if (every && game && !ticks())
    return act(WORDS.noClock, () => known.open('play'), undefined, 'round');
  return every && game ? act(WORDS.round, () => tell(game.advance(every / MINUTE)), undefined, 'round') : null; // prettier-ignore
};
/** The play line, first on the strip's news, and the way to the page. It takes what room the news leaves, cut short where that
 * is little, so a status coming beside it on a phone starts no second line, which would move the page (loka-mgcff.29). */
export const playing = (on: boolean, press: () => void) => {
  const [next, line] = [round(), act(playLine(), press, on, 'play')];
  const cut = cloneElement(line, {}, cloneElement(line.props.children, { numberOfLines: 1 }));
  return (
    <View key="play" style={{ ...PLAY, flexBasis: next ? 'auto' : 0 }}>
      {tabbed('play', cut)}
      {next}
    </View>
  );
};
const PLAY = { flexDirection: 'row', columnGap: space.md, flexGrow: 1, minWidth: size.touch } as const; // prettier-ignore
const MINUTE = 60; // game time is counted in seconds (LogicalTime)
/** An hour in game time; a calendar may leave its hours to the engine's own (calendar.ts `units`). */
export const hourOf = (c?: Calendar) => c?.units_per_hour ?? 3600;
/** A day in game time. */
export const dayOf = (c?: Calendar) => hourOf(c) * (c?.hours_per_day ?? 24);
sayBy(() => ({ hour: hourOf(calendar()), day: dayOf(calendar()) }));
/** The game minutes from `time` to the next start of `cut`. */
export function until({ at }: Pick<Cut, 'at'>, time: number, c?: Calendar) {
  const day = dayOf(c);
  return Math.ceil((((at - (time % day) + day - 1) % day) + 1) / MINUTE);
}
const nowRow = () =>
  when() ? (
    <View key="now" style={row}>
      {said(WORDS.now(when(), clock()?.calendar_status?.solar?.replaceAll('_', ' ')))}
    </View>
  ) : null;
/** Time, which only goes on: an hour, to each part of the day, or some minutes; and the last step taken back. */
function timeRows(game: Game | undefined) {
  const at = game?.place();
  const on = !!game && ticks();
  // a replay that stopped partway: its last step was never played, so none is taken back (a refused one the strip offers to discard)
  const whole = !!at?.steps.length && !at.stopped;
  const [c, time, minutes] = [calendar(), clock()?.time, Number(typed.minutes)];
  const go = (n: number) => () => tell(game!.advance(n));
  return [
    nowRow(),
    <View key="still" style={row}>
      {ticks() ? (
        said(WORDS.still)
      ) : (
        <Text style={inRow}>
          {WORDS.never}
          {name(WORDS.settings, () => known.open('def:cartridge.json'))}.
        </Text>
      )}
    </View>,
    <View key="on" style={row}>
      {maybe(WORDS.anHour, on && go(Math.ceil(hourOf(c) / MINUTE)))}
      {on &&
        c &&
        time !== undefined &&
        c.solar?.map((cut) =>
          act(WORDS.until(cut.phase.replaceAll('_', ' ')), go(until(cut, time, c))),
        )}
    </View>,
    <View key="advance" style={row}>
      {field(WORDS.minutes, 'minutes', true)}
      {said(WORDS.minutes)}
      {maybe(WORDS.advance, on && Number.isSafeInteger(minutes) && minutes > 0 && go(minutes))}
      {maybe(WORDS.undo, whole && game!.undoStep)}
      {maybe(WORDS.again, !!at?.steps.length && game!.again)}
    </View>,
  ];
}

/** Section `name` under its own heading, shut until pressed; `body` is drawn, and asks, only while open. */
function section(name: string, body: () => ReactNode) {
  const key = `play ${name}`;
  const open = opened.has(key);
  return [
    <View key={key} style={row}>
      {act(name, () => toggle(key), open, key)}
    </View>,
    open && body(),
  ];
}
/** The page's rows. */
export function playRows() {
  const game = hooks?.game();
  const [state, step] = READING.tabs;
  return [
    refusal(),
    ...timeRows(game),
    ...section(WORDS.checkpoints, () => {
      if (!names) void ((names = []), list().catch(() => {})); // asked once; unreachable reads as none
      return checkpointRows(game?.place().steps ?? []);
    }),
    ...section(WORDS.edit, () => game && cheatRows((c) => tell(game.cheat(c)))),
    ...[state!, step!].flatMap((t) => section(t, () => readRows(t, game))),
    <View key="timing" style={row}>
      {timing(hooks?.heard().timings, game?.loaded)}
    </View>,
  ];
}
sheets.play = { title: () => WORDS.play, body: playRows };

type Game = NonNullable<ReturnType<Hooks['game']>>;
function checkpointRows(steps: Step[]) {
  const checked = hooks?.heard().checkpoints;
  const broke = checked?.filter((c) => !c.ok).length ?? 0;
  return [
    <View key="save" style={row}>
      {field(WORDS.name, 'name')}
      {maybe(
        WORDS.save,
        NAME.test(typed.name ?? '') && steps.length > 0 && (() => void save(steps)),
      )}
      {broke ? <Text style={{ ...inRow, color: ink('danger') }}>{WORDS.failed(broke)}</Text> : null}
    </View>,
    typed.name && !NAME.test(typed.name) ? (
      <View key="bad" style={row}>
        {said(WORDS.badName)}
      </View>
    ) : null,
    ...(names?.length
      ? verdicts(names, checked).map((v) => (
          <View key={`cp ${v.name}`} style={row}>
            {act(WORDS.replay(v.name), () => void replay(v.name))}
            {act(
              WORDS.pin,
              () => pin(v.name),
              undefined,
              `pin ${v.name}`,
              localStorage.getItem(START) === v.name,
            )}
            <Text style={{ ...inRow, color: ink(v.ok ? 'dim' : 'danger') }}>{v.said}</Text>
          </View>
        ))
      : [
          <View key="empty" style={row}>
            {said(WORDS.empty)}
          </View>,
        ]),
  ];
}
