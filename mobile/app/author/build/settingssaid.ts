// What the world's settings say, a sentence or two for each part that has any (loka-mgcff.10), as itemsaid.ts says an item.
// What no sentence says stays under Everything else (settings.tsx).
import { often, span } from '../../../../kernel/ts/play/say.ts';
import { pool, weighs, type Named, type Piece } from './itemsaid.ts';
import type { Value } from './madepage.tsx';
import { joined, times } from './personsaid.ts';
import { dayOf, hourOf } from './play.tsx';

type Obj = Record<string, any>;
type Say = (d: Obj, v: Value, named: Named) => Piece[][];
const two = (n: number) => String(n).padStart(2, '0');
/** `words`, the last joined with `and`, or `or`. */
export const list = (words: string[], and = 'and') =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} ${and} ${words.at(-1)}`;
const phases = (rows: { phase?: string }[]) => [...new Set(rows.map((r) => r.phase ?? '…'))];
/** The clock at game time `at`, its day too when that is past the first. */
function clock(at: number, c: Obj) {
  const [hour, day] = [hourOf(c), dayOf(c)];
  const minute = Math.floor(((at % hour) * 60) / hour);
  const past = Math.floor(at / day);
  return `${Math.floor((at % day) / hour)}:${two(minute)}${past ? ` on day ${past + 1}` : ''}`;
}

/** What their attributes change of the numbers said, `keys` of `world.derived`: the engine adds it (combat/round_attack.ts, stats).
 * A skill's share is not of these numbers: it counts only for what is struck with it. */
const more = (w: Obj, v: Value, keys: Record<string, string>): Piece[] => {
  const all = Object.keys(keys).filter(
    (k) => w.derived?.[k] && !w.derived[k].terms?.every((t: Obj) => !t.attribute),
  );
  return all.length
    ? [
        'Their attributes change ',
        ...joined(all.map((k) => [v(keys[k]!, 'world', 'derived', k)])),
        '.',
      ]
    : [];
};

const beginning: Say = ({ entry, calendar: c }, v, named) =>
  entry
    ? [
        [
          'The player starts in ',
          v(named('room', entry), 'entry'),
          ...(c ? [' at ', v(clock(Number(c.start) || 0, c), 'calendar', 'start')] : []),
          '.',
        ],
      ]
    : [];
const time: Say = ({ time_policy: t, calendar: c }, v) => {
  if (!t) return [];
  const after = t.recap_after_minutes;
  const rate = +((Number(t.rate) * 3600) / hourOf(c)).toFixed(2); // it counts the calendar's units in a real second
  return [
    [
      'Time follows the real clock: ', // the one there is: settings.tsx draws no field for it
      v(times(rate, 'minute'), 'time_policy', 'rate'),
      `${rate === 1 ? ' passes' : ' pass'} in each real one.`,
    ],
    after === undefined
      ? []
      : ['After ', v(times(after, 'minute'), 'time_policy', 'recap_after_minutes'), ' away, the player reads what they missed.'], // prettier-ignore
  ];
};
const seasons: Say = ({ calendar: c }, v) => {
  const year = c?.season;
  const days = +(Number(year?.period) / dayOf(c)).toFixed(2);
  return [
    c?.weather?.length
      ? ['The weather can be ', v(list(phases(c.weather), 'or'), 'calendar', 'weather'), '.']
      : [],
    year
      ? ['A year of ', v(list(phases(year.phases ?? [])), 'calendar', 'season', 'phases'), ' lasts ', v(times(days, 'day'), 'calendar', 'season', 'period'), '.'] // prettier-ignore
      : [],
  ];
};
const carrying: Say = ({ world: w }, v) =>
  w?.carry
    ? [
        ['The player can carry ', v(weighs(w.carry.max_grams), 'world', 'carry', 'max_grams'), '.'],
        more(w, v, { carry_grams: 'how much' }),
      ]
    : [];
const fights: Say = ({ world: w }, v, named) => {
  const c = w?.combat;
  const a = c?.player_attack;
  if (!a) return [];
  const at = ['world', 'combat', 'player_attack'];
  const swings = often(a.attacks ?? 1);
  return [
    [
      'With bare hands the player swings ',
      a.attacks === undefined ? swings : v(swings, ...at, 'attacks'),
      ' a round. Each swing hits ',
      v(`${a.chance}%`, ...at, 'chance'),
      ' of the time, for ',
      v(String(a.damage_min), ...at, 'damage_min'),
      ...(a.damage_max === a.damage_min ? [] : [' to ', v(String(a.damage_max), ...at, 'damage_max')]), // prettier-ignore
      ' damage.',
    ],
    more(w, v, { hit_chance: 'how often it hits', damage: 'how hard' }),
    a.skill ? ['A win with them trains ', v(named('skill', a.skill), ...at, 'skill'), '.'] : [],
    c.queue === undefined
      ? []
      : ['The player can line up ', v(times(c.queue, 'move'), 'world', 'combat', 'queue'), '.'],
    ['Moving in a fight costs ', v(often(c.flee_multiplier), 'world', 'combat', 'flee_multiplier'), ' as much.'], // prettier-ignore
  ];
};
const death: Say = ({ world: w }, v, named) => {
  const d = w?.death;
  if (!d) return [];
  const [at, left] = [['world', 'death'], Object.keys(d.restore ?? {})];
  const waits = d.revival?.seconds;
  const [after, lasts] = [d.wake_after, d.player_corpse_decay];
  return [
    [
      'The player wakes in ',
      v(named('room', d.shrine), ...at, 'shrine'),
      ...(left.length ? [' with ', ...joined(left.map((k) => [v(`${d.restore[k]} ${pool(named('resource', k))}`, ...at, 'restore', k)]))] : []), // prettier-ignore
      '.',
    ],
    after === undefined
      ? []
      : ['The player wakes ', v(span(after), ...at, 'wake_after'), ' after dying: the clock moves on at once.'], // prettier-ignore
    lasts <= after // neither is so when one is unset
      ? ['What they leave behind lasts ', v(span(lasts), ...at, 'player_corpse_decay'), ', so it is gone when they wake.'] // prettier-ignore
      : [],
    waits === undefined
      ? []
      : ['The words they read before they wake show for ', v(times(waits, 'second'), ...at, 'revival', 'seconds'), '.'], // prettier-ignore
    // No link: its box below stays drawn. The compiler refuses {place} where the body is gone first (death.ex).
    !d.narration?.woke || lasts <= after
      ? []
      : ['In the words as they wake, {place} is the room where the body lies.'],
  ];
};
/** Each part a sentence says, in the order of the page: its heading, and what it says of cartridge.json `d`. */
export const SECTIONS: [name: string, say: Say][] = [
  ['Beginning', beginning],
  ['Time', time],
  ['Weather and seasons', seasons],
  ['Carrying', carrying],
  ['Fights', fights],
  ['Death', death],
];
