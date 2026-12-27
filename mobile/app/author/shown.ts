// What Build's State and Why tabs read (docs/system/cartridge.md#author-preview): the view
// with its text keys resolved, and the scripted actions and dialogues this room could offer. Those
// come from the cartridge, not the view: a failing policy is exactly what hides one from the view.
import type { GameView } from '../../packages/game-view/session.ts';
import { bandPhrase } from '../book/model.ts';

type Ref = { cartridge_id: string; cartridge_version: string; kind: string; key: string };
export type Canon = {
  scripted_actions?: Record<string, { key: string; target?: { kind: string; room?: Ref } }>;
  dialogues?: Record<string, { key: string; npc: Ref }>;
  facts?: Record<string, { key: string; value_type: { default?: unknown } }>;
};
const refString = (r: Ref) => `${r.cartridge_id}@${r.cartridge_version}:${r.kind}/${r.key}`;
type Ids = Readonly<Record<string, string>>;
const hereRef = (roomIds: Ids, id: string) =>
  Object.keys(roomIds).find((ref) => roomIds[ref] === id);
/** The key of the room whose entity id is `id`, as a go_to_room cheat names it (`c@1:room/r`: `r`). */
export const roomKey = (roomIds: Ids, id: string) => hereRef(roomIds, id)?.split(':room/')[1];

export function shown(
  view: GameView,
  text: (key: string) => string | undefined,
  canon: Canon,
  ids: Readonly<Record<string, string>>,
  roomIds: Readonly<Record<string, string>>,
) {
  const say = (key: string) => text(key) ?? key;
  return {
    room: say(view.place.title.key),
    here: hereRef(roomIds, view.place.id), // the editor's highlight
    visited: visited(view, roomIds),
    people: view.entities.filter((e) => e.kind === 'npc').map((e) => say(e.name)),
    held: view.inventory.map((e) => say(e.name)),
    quests: view.journal.map((q) => ({ quest: q.quest.key, state: q.state })),
    pools: (view.resources ?? []).map((r) => ({
      key: r.resource.key,
      current: r.current,
      maximum: r.maximum,
      band: bandPhrase(r, text),
      tone: r.tone,
    })),
    statuses: (view.conditions ?? []).map((c) => ({ label: say(c.label), ends_at: c.ends_at })),
    clock: { time: view.time, calendar: view.calendar_status },
    choice: view.choice && {
      prompt: say(view.choice.prompt.key),
      options: view.choice.choices.map((c) => say(c.label)),
    },
  };
}

/** The map's inked path: rooms this character has been in (the view lists them only with a layout). */
const visited = (view: GameView, roomIds: Readonly<Record<string, string>>) =>
  Object.keys(roomIds).filter((ref) => view.map?.rooms.some((r) => r.id === roomIds[ref]));

/** The clock in words: the calendar's day, hour and sky, else the logical time (seconds) as hours and minutes. */
export function clockWords({
  time,
  calendar,
}: {
  time: number;
  calendar?: GameView['calendar_status'];
}) {
  if (calendar?.day === undefined || calendar.hour === undefined)
    return `${Math.floor(time / 3600)}h ${String(Math.floor((time % 3600) / 60)).padStart(2, '0')}m`;
  const { day, hour, season, solar, lunar, tide, weather } = calendar;
  return [`day ${day}, hour ${hour}`, season, solar, lunar, tide, weather]
    .filter(Boolean)
    .join(', ');
}

/** `cellar_sampler@0.0.11:resource/hp` as `hp`: the name a writer typed. */
export const shortName = (id: string) => id.slice(id.indexOf('/') + 1);

/** Every held fact row by its short key (a per-subject one also names its subject), each declared fact
 * never held at its declared default, then held rows nothing declares. Held rows are keyed by JSON
 * `{fact: Ref, scope, subject_id?, with_id?}`; `id` is the full fact id, `row` keeps them apart; `start`: a declared
 * one's default, which it was at until its row was made (kernel/ts/play/step.ts `changedFacts`). */
export function factRows(held: Readonly<Record<string, unknown>>, declared: Canon['facts'] = {}) {
  const rows = Object.entries(held).map(([row, value]) => {
    const k = JSON.parse(row) as { fact: Ref; subject_id?: string; with_id?: string };
    const id = refString(k.fact);
    const of = [k.subject_id, k.with_id].filter(Boolean).join(', ');
    const start = declared[id]?.value_type.default;
    return { row, id, key: of ? `${k.fact.key} (${of})` : k.fact.key, value, set: true, start };
  });
  const order = Object.keys(declared);
  const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
  for (const [id, f] of Object.entries(declared))
    if (!rows.some((r) => r.id === id))
      rows.push({ row: id, id, key: f.key, value: f.value_type.default, set: false, start: undefined }); // prettier-ignore
  return rows.sort((a, b) => rank(a.id) - rank(b.id));
}
