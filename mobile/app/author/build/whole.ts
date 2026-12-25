// A thing that extends another, whole: what its page says is true of both files (quest.tsx, cutscene.tsx).
import type { Obj } from './formwrite.ts';

/** Compiled references written as a source file does: by key. */
export const byKey = (v: unknown) =>
  JSON.parse(JSON.stringify(v ?? null), (_, x) => (x?.cartridge_id && x.key) || x);
/** Definition `doc` with what its parent gives it, once the game holds it: a child is compiled whole. */
export function wholeOf(doc: Obj, made?: object): Obj {
  if (doc.extends === undefined || !made) return doc;
  const map = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);
  /** Map by map, as the compiler does it (lib/loka/content/extends.ex `merge`). */
  const over = (theirs: unknown, mine: unknown): unknown =>
    map(theirs) && map(mine)
      ? { ...theirs, ...Object.fromEntries(Object.entries(mine).map(([k, v]) => [k, over(theirs[k], v)])) } // prettier-ignore
      : mine;
  return over(byKey(made), doc) as Obj;
}
