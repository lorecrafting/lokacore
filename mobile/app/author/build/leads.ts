// A thing a sentence names leads to its own page, where the sentence is only read (quiet.tsx `sentence`).
import type { Named } from './itemsaid.ts';
import { known } from './known.ts';

const PAGES = ['npc', 'item', 'room', 'quest']; // the kinds with a page called by their key
export type Leads = (text: string) => (() => void) | undefined;
/** `named`, which also keeps what each of its words leads to: a value that is all one thing's name is a way to it. */
export function leading(named: Named): { named: Named; leads: Leads } {
  const to = new Map<string, () => void>();
  return {
    named: (kind, v) => {
      const said = named(kind, v);
      const key = typeof v === 'string' ? v : (v as { key?: string } | undefined)?.key;
      if (key && PAGES.includes(kind)) to.set(said, () => known.open(`${kind}:${key}`));
      return said;
    },
    leads: (text) => to.get(text),
  };
}
