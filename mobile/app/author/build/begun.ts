// What a sentence's pieces read as together (quiet.tsx `sentence`).
import type { Value } from './quiet.tsx';

export const textOf = (p: string | Value) => (typeof p === 'string' ? p : p.text);
/** `said`, a range from a number to itself as that number: only being changed has it two. */
export const once = (said: (string | Value)[]) =>
  said.filter((p, i) => {
    const to = p === ' to ' ? i : said[i - 1] === ' to ' ? i - 1 : 0;
    const [a, b] = to ? [textOf(said[to - 1]!), textOf(said[to + 1] ?? '')] : [];
    return !(a !== undefined && a === b && /^\d+$/.test(a));
  });
/** `said`, a value that a sentence begins with in a capital. */
export function begun(said: (string | Value)[]) {
  let before = '';
  return said.map((p) => {
    const starts = typeof p !== 'string' && /[.!?]”? $/.test(before);
    before = (before + textOf(p)).slice(-4);
    return starts ? { ...p, text: p.text.slice(0, 1).toUpperCase() + p.text.slice(1) } : p;
  });
}
