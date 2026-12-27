// The one thing open in place on the room's page: a side of the cross (ways.tsx), a person or item, or the
// room's Add (here.tsx). Its id starts with the room's key, so it stays shut on every other page.
import { known } from './known.ts';
import { at, lastRefusal, NEWS } from './refused.tsx';
import { running } from './roomedit.tsx';

const KEPT = 'loka-build-way'; // stored: a write's compile reloads the Book
export const opened = () => globalThis.sessionStorage?.getItem(KEPT) ?? '';
export function opens(id: string) {
  if (running() || lastRefusal().at) at(NEWS); // where it would be said is shut (roomedit.tsx `left`)
  globalThis.sessionStorage?.setItem(KEPT, id);
  known.redraw();
}
/** Opens `id`, closing what was open; shuts it when it is the one. */
export const turn = (id: string) => opens(opened() === id ? '' : id);
/** `opened()` within `room`: `north`, `npc:<key>`, `add`; '' when none is. */
export const openIn = (room: string) =>
  opened().startsWith(`${room}:`) ? opened().slice(room.length + 1) : '';
/** Shuts person or item `id` (`npc:<key>`): it was deleted, or its making refused. */
export const shutOne = (id: string) => void (openIn(known.here() ?? '') === id && opens(''));
