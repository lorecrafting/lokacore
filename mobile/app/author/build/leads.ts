// A thing a sentence names leads to its own page, where the sentence is only read (quiet.tsx `sentence`).
import type { Named } from './itemsaid.ts';
import { known } from './known.ts';

const PAGES = ['npc', 'item', 'room', 'quest']; // the kinds with a page called by their key
export type Leads = (text: string) => (() => void) | undefined;
/** The page of `kind`'s `key`, where it has one. */
const pageOf = (kind: string, key: unknown) =>
  typeof key === 'string' && PAGES.includes(kind) ? `${kind}:${key}` : undefined;
/** The way there. */
export const leadTo = (kind: string, key: unknown) => {
  const id = pageOf(kind, key);
  return id ? () => known.open(id) : undefined;
};
/** `named`, which also keeps what each of its words leads to: a value that is all one thing's name is a way to it. */
export function leading(named: Named): { named: Named; leads: Leads } {
  const to = new Map<string, string | undefined>(); // no page for what two things are called: which it is, no one can say
  return {
    named: (kind, v) => {
      const said = named(kind, v);
      const id = pageOf(kind, typeof v === 'string' ? v : (v as { key?: string } | undefined)?.key);
      if (id) to.set(said, to.has(said) && to.get(said) !== id ? undefined : id);
      return said;
    },
    leads: (text) => {
      const id = to.get(text);
      return id ? () => known.open(id) : undefined;
    },
  };
}
