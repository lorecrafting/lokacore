// Day forecast (docs/system/book-ui.md, Day forecast): one line at the foot of the page's room, shut until pressed:
// what the next day brings if nothing is changed, an hour a row. Played by kernel/ts/play/day.ts, only when opened.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { forecast, minutesOn, type Change, type Forecast } from '../../../../kernel/ts/play/day.ts';
import type { World } from '../../../../kernel/ts/play/now.ts';
import type { MapRoom } from '../../../../kernel/ts/play/map.ts';
import { buildType, size, space } from '../../book/tokens.ts';
import { ROW, ink } from './build.ts';
import { unwritten } from '../prose_rules.ts';
import { opened, toggle } from './formwrite.ts';
import { given, said } from './given.ts';
import { known } from './known.ts';
import { note } from './note.tsx';
import { row, tell } from './roomedit.tsx';
import { names } from './sentencepick.tsx';
import { act } from './sheet.tsx';

export const WORDS = {
  day: 'Day forecast',
  as: 'If nothing is changed and the player waits here.',
  press:
    'If nothing is changed and the player waits here. Press an hour to advance the playtest to it.',
  same: 'Nothing changes here in the next day.',
  unwritten: 'unwritten', // never `~` (ruling 9)
  at: (hour: number) => `${hour}:00`,
  many: (name: string, n: number) => (n > 1 ? `${name} (${n})` : name),
  comes: (who: string) => `${who}: comes in`,
  hides: (who: string) => `${who}: can no longer be seen`,
  shows: (who: string) => `${who}: can be seen`,
  goes: (who: string, room?: string) => (room ? `${who}: leaves for ${room}` : `${who}: is gone`),
  reads: (text: string) => `The room reads: ${text}`,
  told: (text: string) => `Told: ${text}`,
  cue: { sound: 'Sound', smell: 'Smell', heat: 'Heat' } as Record<string, string>,
  exit: (direction: string, now: string) => `Exit ${direction}: ${now}`,
  sky: (words: string[]) => `Sky: ${words.join(', ')}`,
  ends: {
    fight: (hour: string) => `There is a fight by ${hour}, so it stops there.`,
    moved: (hour: string) => `By ${hour} the player is somewhere else, so it stops there.`,
    refused: (hour: string) => `The player cannot wait until ${hour} as things are.`,
  },
};
const LONG = 60; // words of the game are cut there: the page has them whole. mutate-skip: uncalibrated design value
/** `whole`, cut when long; words still to write, and a name in them, said to be so. */
const cut = (whole: string) => {
  const text = whole.replaceAll('~', WORDS.unwritten);
  return text.length > LONG ? `${text.slice(0, LONG).trimEnd()}…` : text;
};
const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);

/** One change in words, and the page of who it is about. */
function line(c: Change): [string, (() => void)?] {
  switch (c.kind) {
    case 'sky':
      return [WORDS.sky(c.words)];
    case 'reads':
      return [WORDS.reads(cut(c.words))];
    case 'told':
      return [WORDS.told(cut(c.words))];
    case 'cue':
      return [`${WORDS.cue[c.sense]}: ${cut(c.words)}`];
    case 'exit':
      return [WORDS.exit(c.direction, c.now)];
  }
  const [, kind, key] = /:(npc|item)\/(\w+)$/.exec(c.ref ?? '') ?? [];
  const name = said(c.text);
  const who = WORDS.many(unwritten(name) ? (key ?? WORDS.unwritten) : name, c.count);
  const open = kind ? () => known.open(`${kind}:${key}`) : undefined;
  if (c.kind !== 'goes') return [WORDS[c.kind](who), open];
  const room = c.room && keyOf(c.room);
  return [WORDS.goes(who, room && (names('room', room) ?? room)), open];
}

let last: { of: World; day: Forecast } | undefined; // the last one played, until the game moves on
function dayOf(world: World) {
  if (last?.of !== world) last = { of: world, day: forecast(world) };
  return last.day;
}
const DIM = { ...buildType.note, color: ink('dim') };
const PLAIN = { ...buildType.note, color: ink('fg') };
const text = (t: string, style: object = PLAIN) => (
  <Text key={t} style={style}>
    {t}
  </Text>
);
const under = (key: string, of: ReactNode) => (
  <View key={key} style={{ paddingHorizontal: space.md }}>
    {of}
  </View>
);
// the hour's column, then what changes in it. mutate-skip: layout
const HOUR = { ...row, flexWrap: 'nowrap', alignItems: 'flex-start' } as const;
const COLUMN = { width: size.touch };
const REST = { flex: 1 };
const LINE = { minHeight: ROW, justifyContent: 'center' } as const; // as tall as a press, so the two columns line up

const plain = (t: string, style?: object) => <View style={LINE}>{text(t, style)}</View>;

/** Advances the playtest to `until` an hour at a time, as the forecast played it; what stopped it, if anything did. */
function advance(until: number) {
  for (;;) {
    const world = given!.game.world!()!;
    const minutes = minutesOn(world, until);
    const why = minutes ? given!.advance!(minutes) : '';
    if (!minutes || why || given!.game.world!()!.state.clock === world.state.clock) return why;
  }
}

function rows(world: World): ReactNode[] {
  const { hours, ends } = dayOf(world);
  const go = !!given?.advance && !!world.cartridge.manifest.time_policy; // no clock, no advancing it
  return [
    under('as', note(go ? WORDS.press : WORDS.as)),
    ...hours.map(({ hour, until, changes }) => {
      const at = WORDS.at(hour);
      return (
        <View key={until} style={HOUR}>
          <View style={COLUMN}>
            {go
              ? act(at, () => void tell(advance(until)), undefined, `to ${until}`)
              : plain(at, DIM)}
          </View>
          <View style={REST}>
            {changes.map((c, i) => {
              const [what, open] = line(c);
              return <View key={i}>{open ? act(what, open, undefined, what) : plain(what)}</View>;
            })}
          </View>
        </View>
      );
    }),
    !hours.length && !ends ? under('same', text(WORDS.same, DIM)) : null,
    ends ? under('ends', text(WORDS.ends[ends.why](WORDS.at(ends.hour)), DIM)) : null,
  ];
}

/** The line in room `r`, and its day once pressed; none for a room the player is not in. */
export function day(r: MapRoom): ReactNode {
  const world = given?.game.world?.();
  if (!world || known.here() !== r.key) return null;
  const open = opened.has(WORDS.day);
  return (
    <View key="day">
      <View style={row}>{act(WORDS.day, () => toggle(WORDS.day), open, 'day')}</View>
      {open ? rows(world) : null}
    </View>
  );
}
