// What a cutscene is, in sentences (cutscene.tsx), as questsaid.ts says a quest: when it plays, what follows, how it looks.
import { kindOf, type On } from '../../../../kernel/ts/play/scene_trigger.ts';
import { nameOf } from './captions.ts';
import type { Obj } from './formwrite.ts';
import type { Piece } from './itemsaid.ts';
import { dreams, plays } from './trigger.tsx';

/** What it does once it has played. */
function follows(end: Obj, name: (kind: string, v: unknown) => string) {
  const facts = ((end.assign ?? []) as Obj[]).map(
    (a) => `${name('fact', a.fact)} becomes ${String(a.value)}`,
  );
  const kind = ['story_point', 'quest'].find((k) => end[k] !== undefined);
  return [...facts, ...(kind ? [plays({ [kind]: end[kind], outcome: end.outcome } as On)] : [])];
}
/** When it plays, what follows and how it looks, of `doc` with its parent's; `unread`: the game does not hold it yet, so not its parent's. */
export function said(doc: Obj, when: boolean, unread: boolean): Piece[][] {
  const v = (text: string, p: string): Piece => ({ path: [p], text });
  const on = (doc.on ?? {}) as On;
  const kind = kindOf(on);
  const set = Object.keys(on).length > 0 && (kind === 'start' || on[kind] !== undefined); // a child may write its ending alone
  const once = doc.abstract
    ? 'It is a pattern: what extends it plays once, when '
    : 'It plays once, when ';
  const never = doc.abstract
    ? 'It is a pattern: what extends it says when it plays, or '
    : unread
      ? 'When it plays shows once the game has it, or '
      : 'It does not play yet: ';
  const after = doc.on_end ? follows(doc.on_end as Obj, nameOf) : [];
  return [
    ...(when && set ? [[once, v(plays(on), 'on'), dreams(doc) ? '.' : '. The player cannot skip it.']] : []),
    ...(when && !set ? [[never, v('pick when', 'on'), '.']] : []),
    ...(doc.on_end ? [['Then ', v(after.join(' and ') || '…', 'on_end'), '.']] : []),
    ...(doc.treatment ? [['It is drawn as a ', v(String(doc.treatment), 'treatment'), '.']] : []),
  ]; // prettier-ignore
}
/** What `said` presses, but for what follows and its look where its parent wrote them: `Add…` gives it its own. */
export const own = (said: Piece[][], doc: Obj): Piece[][] =>
  said.map((s) =>
    s.map((p) =>
      typeof p !== 'string' && 'path' in p && p.path[0] !== 'on' && !doc[p.path[0]!] ? p.text : p,
    ),
  );
