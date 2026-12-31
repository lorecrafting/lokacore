// The generic sheet's Schedule block (design §6.4, slice 2.4): the
// day's hours down, each hour's number (moved on leaving it), its room or cases as the form draws
// them, and its Remove; then Add hour. The logic is kernel/ts/play/blocks.ts. Labels are placeholders.
import { Text, TextInput, View } from 'react-native';
import { size } from '../../book/tokens.ts';
import { addHour, NO_HOUR, rehour } from '../../../../kernel/ts/play/blocks.ts';
import { plain } from '../../../../kernel/ts/play/card.ts';
import { shapeOf } from '../../../../kernel/ts/play/generic.ts';
import { hourWords } from './captions.ts';
import { block, field, INPUT, LABEL, WORDS as FORM } from './form.tsx';
import {
  BUSY,
  discardField,
  drafts,
  drop,
  focusing,
  id,
  opened,
  rekey,
  sent,
  set,
  still,
  toggle,
  typeIn,
  type At,
  type Block,
  type Obj,
  type Step,
} from './formwrite.ts';
import { waits } from './held.ts';
import { note } from './note.tsx';
import { row, run } from './roomedit.tsx';
import { act, greyed, rare } from './sheet.tsx';

export const WORDS = {
  add: 'Add hour',
  hour: (h: string) => `hour ${h}`,
  from: 'From',
  at: (h: string, where: string) => `From ${h}: ${where}`,
  between:
    'Between these hours they stay where they are; a change takes hold at the next one. An hour can depend on the world, not on one player.',
};
const hourKey = (at: At, path: Step[], h: string) => id(at, [...path, h, '#']); // its draft's and its fold's
const STYLE = () => ({ ...INPUT, flexGrow: 0, flexBasis: size.touch }); // mutate-skip: a style; basis 0 drew it 0 px; read at render: form.tsx is in its import cycle

const went = new Map<string, string>(); // by an hour's key, the key of the one written as it, till the page draws it

/** Hour `h` of the day `sched` becomes the hour typed: that hour alone is written, as another may hold what is not written yet
 * (held.ts); resolves why not. */
async function moves(at: At, path: Step[], sched: Obj, h: string, perDay?: number) {
  const key = hourKey(at, path, h);
  const typed = drafts.get(key);
  const t = (typed ?? h).trim();
  const moved = rehour(sched, h, t, perDay);
  if (typeof moved === 'string') return moved; // the draft stays, as shown: leaving again refuses again
  if (t !== h) {
    const waiting = waits(at.file, [...path, h], undefined, 'part');
    if (waiting) return waiting;
    opened.add(hourKey(at, path, t)); // still open where it went; before the write: web reloads on it
    const to = { path: [...path, t], value: moved[t] };
    const no = await sent(at, [{ path: [...path, h], delete: true }, to]);
    if (no) return no;
    discardField(hourKey(at, path, t)); // refused in an hour there that an Undo took away
    went.set(hourKey(at, path, t), key);
  }
  if (drafts.get(key) === typed) drafts.delete(key); // not what was typed while it was written
  return undefined;
}

/** Hour `h`: one line, where it sends them; pressed, under it its number, written as the schedule moved on leaving the
 * field (a refusal is shown, never written), its value, and its Remove. */
function hour(at: At, path: Step[], sched: Obj, h: string, each: Obj | undefined, perDay?: number) {
  const key = hourKey(at, path, h);
  const from = went.get(key);
  if (from) (went.delete(key), rekey(from, key)); // what was typed there while it was written, and the cursor, come with it
  const move = () => void run(() => moves(at, path, sched, h, perDay), BUSY);
  const remove = () => drop(at, [...path, h], sched[h])?.then((ok) => ok && discardField(key)); // the next hour made there is not it
  const line = act(
    WORDS.at(h, hourWords(sched[h])),
    () => toggle(key),
    opened.has(key),
    `fold ${key}`,
  );
  if (!opened.has(key)) return <View key={key}>{line}</View>;
  return (
    <View key={key}>
      {line}
      <View style={{ ...row, paddingHorizontal: 0 /* mutate-skip: layout */ }}>
        <Text style={LABEL}>{WORDS.from}</Text>
        <TextInput
          key={still(key, h)} // made anew once Checks discards what is typed
          accessibilityLabel={WORDS.hour(h)}
          defaultValue={drafts.get(key) ?? h}
          inputMode="numeric"
          style={STYLE()}
          onChangeText={(t) => typeIn(key, key, t)}
          {...focusing(key, move)}
        />
        {rare(FORM.remove, remove, `remove ${key}`)}
      </View>
      {field({ ...at, keyed: true }, [...path, h], each, sched[h])}
    </View>
  );
}

/** The new hour of `next`. */
const added = (sched: Obj, next: Obj) => Object.keys(next).find((h) => !Object.hasOwn(sched, h))!;
/** The Schedule block for an NPC in `room` on a day of `perDay` hours (the cartridge's calendar). */
export const schedule =
  (room: unknown, perDay?: number): Block =>
  (at, path, node, value, removable) => {
    const sched: Obj = plain(value) ? value : {};
    const [s] = shapeOf(node, value, at.defs, at.seen);
    const each = s.as === 'object' ? s.each : undefined;
    const next = addHour(sched, room, perDay);
    const key = id(at, [...path, '+hour']);
    return block(at, path, node, value, removable, () => [
      ...Object.keys(sched).map((h) => hour(at, path, sched, h, each, perDay)),
      next
        ? act(
            WORDS.add,
            () => {
              const h = added(sched, next); // the one hour: what the page draws of the others may not be written yet
              opened.add(hourKey(at, path, h));
              discardField(hourKey(at, path, h)); // refused in an hour there that an Undo took away
              void set(at, [...path, h], next[h]);
            },
            undefined,
            key,
          )
        : greyed(WORDS.add, NO_HOUR, key),
      note(WORDS.between),
    ]);
  };
