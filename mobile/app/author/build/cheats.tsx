// Edit state, on the playtest's page (play.tsx): the room, facts, level, items and statuses of the playtest
// changed by hand, each picked by its name. Each is an ordinary recorded step (../cheat.ts).
import type { ReactNode } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { buildType, size } from '../../book/tokens.ts';
import type { Cheat } from '../cheat.ts';
import { ink } from './build.ts';
import { RULED } from './fieldstyle.ts';
import { given } from './given.ts';
import { known } from './known.ts';
import { oneName } from './refs.ts';
import { inRow, row } from './roomedit.tsx';
import { act, CONTROL } from './sheet.tsx';

const WORDS = {
  room: 'Go to room',
  hold_item: 'Give the player an item',
  apply_status: 'Apply a status',
  fact: 'Set a fact',
  find: 'Search',
  search: (what: string) => `${what}: search`,
  none: 'No match',
  value: 'value',
  set: 'Set',
  yes: 'yes',
  no: 'no',
  level: 'level',
  attribute: 'attribute',
  points: 'points',
  setLevel: 'Set level',
  change: 'Another fact',
};
const SHOWN = 6; // matches offered at once. mutate-skip: uncalibrated design value

export const said = (text: string) => <Text style={{ ...inRow, color: ink('dim') }}>{text}</Text>;
/** Fields whose words are kept in `typed`, by key. */
export const fieldOf =
  (typed: Record<string, string>) =>
  (label: string, key: string, numeric = false, hint = label, enter?: () => void) => (
    <TextInput
      key={key}
      accessibilityLabel={label}
      placeholder={hint}
      placeholderTextColor={ink('dim')}
      defaultValue={typed[key]}
      selectTextOnFocus={numeric} // typing replaces a number
      inputMode={numeric ? 'numeric' : undefined}
      onChangeText={(v) => void ((typed[key] = v), known.redraw())}
      onSubmitEditing={enter}
      style={{ ...inRow, minWidth: size.touch * 2, ...RULED }} // mutate-skip: layout; ruled as Contents' name field
    />
  );
/** A tool's act, or the same control disabled in dim ink while what it needs is missing. */
export const maybe = (label: string, go: (() => void) | false) =>
  go ? (
    act(label, go)
  ) : (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityState={{ disabled: true }}
      disabled
      style={CONTROL}
    >
      <Text style={{ ...buildType.strip, color: ink('dim') }}>{label}</Text>
    </Pressable>
  );

const typed: Record<string, string> = {};
const field = fieldOf(typed);
const keyOf = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);
const nameOf = (ref: string) => oneName(ref, known.files, known.story, known.rooms);
type Values = { type: string; values?: string[] };
type Canon = Record<string, Record<string, { value_type?: Values }>>;
const canon = () => given?.canon() as Canon | undefined;

/** The things of game section `section` whose name or key holds what is typed, each a press that `take`s its key; Enter takes the first, as in Search. */
function found(id: string, label: string, section: string, take: (key: string) => void) {
  const asked = typed[id]?.trim().toLowerCase();
  const all = Object.keys(canon()?.[section] ?? {});
  const hits = asked
    ? all.filter((r) => [nameOf(r), keyOf(r)].some((w) => w.toLowerCase().includes(asked)))
    : [];
  return [
    <View key={id} style={row}>
      {said(label)}
      {field(WORDS.search(label), id, false, WORDS.find, () => hits[0] && take(keyOf(hits[0])))}
    </View>,
    asked ? (
      <View key={`${id} found`} style={row}>
        {hits
          .slice(0, SHOWN)
          .map((r) => act(nameOf(r), () => take(keyOf(r)), undefined, `${id} ${r}`))}
        {hits.length ? null : said(WORDS.none)}
      </View>
    ) : null,
  ];
}

/** Whether `text` is a whole number typed. */
const whole = (text?: string) => !!text?.trim() && Number.isSafeInteger(Number(text));

let fact: string | undefined; // the fact picked, waiting for its value
/** A fact by name, then the values its type takes. */
function factRows(send: (c: Cheat) => void): ReactNode[] {
  const ref = Object.keys(canon()?.facts ?? {}).find((r) => keyOf(r) === fact);
  if (!fact || !ref)
    return found(
      'fact',
      WORDS.fact,
      'facts',
      (k) => (
        (fact = k),
        delete typed.value,
        known.redraw() // another fact's number is not this one's
      ),
    );
  const key = fact;
  const set = (value: boolean | number | string) => () => (
    (fact = undefined),
    send({ op: 'set_fact', fact: key, value })
  );
  const { type: kind, values = [] } = canon()!.facts![ref]!.value_type ?? { type: 'int' };
  const number = Number(typed.value);
  return [
    <View key="fact" style={row}>
      {said(`${WORDS.fact}: ${nameOf(ref)}`)}
      {kind === 'bool' && [act(WORDS.yes, set(true)), act(WORDS.no, set(false))]}
      {kind === 'enum' && values.map((v) => act(v.replaceAll('_', ' '), set(v), undefined, v))}
      {kind === 'int' && [
        field(WORDS.value, 'value', true),
        maybe(WORDS.set, whole(typed.value) && set(number)),
      ]}
      {act(WORDS.change, () => ((fact = undefined), known.redraw()))}
    </View>,
  ];
}
/** Every way to change the playtest by hand; `send` asks the game. */
export function cheatRows(send: (c: Cheat) => void): ReactNode[] {
  const { level, attribute, points } = typed;
  const levels = (given?.canon() as { world?: { levelling?: object } } | undefined)?.world;
  return [
    ...found('room', WORDS.room, 'rooms', (room) => send({ op: 'go_to_room', room })),
    ...factRows(send),
    ...found('item', WORDS.hold_item, 'items', (item) => send({ op: 'hold_item', item })),
    ...found('status', WORDS.apply_status, 'statuses', (status) =>
      send({ op: 'apply_status', status }),
    ),
    levels?.levelling ? (
      <View key="level" style={row}>
        {field(WORDS.level, 'level', true)}
        {field(WORDS.attribute, 'attribute')}
        {field(WORDS.points, 'points', true)}
        {maybe(
          WORDS.setLevel,
          whole(level) &&
            (!attribute || whole(points)) &&
            (() =>
              send({
                op: 'set_level',
                level: Number(level),
                points: attribute ? { [attribute]: Number(points) } : {},
              })),
        )}
      </View>
    ) : null,
  ];
}
