// A thing a sentence names leads to its own page, where the sentence is only read (quiet.tsx `sentence`).
import type { Named } from './itemsaid.ts';
import { known } from './known.ts';
import { oneName, sheetFor, stem } from './refs.ts';

const PAGES = ['npc', 'item', 'room', 'quest']; // the kinds whose page is called by their key
export type Leads = (text: string) => (() => void) | undefined;
/** The page of `kind`'s `key`, where it has one. */
function pageOf(kind: string, key: unknown) {
  if (typeof key !== 'string') return;
  if (PAGES.includes(kind)) return `${kind}:${key}`;
  const { facts, behaviours } = known.story ?? {};
  if (kind === 'fact') {
    const fact = facts?.find((f) => f.key === key);
    return fact && `facts:${fact.ref}`;
  }
  if (kind === 'behaviour') {
    const all = behaviours?.filter((file) => stem(file) === key) ?? [];
    return all.length === 1 ? `def:${all[0]}` : undefined; // two of one name, each in its area: which, no one can say
  }
  const ref = Object.keys(known.files).find((r) => r.endsWith(`:${kind}/${key}`));
  return ref && sheetFor(known.files[ref]!, known.files); // a spawn's, a liquid's, a status's: its file's
}
/** The door or lid at `ref` by its name; `none` for one whose name is not written. */
export const doorNamed = (ref: string, none: string) =>
  known.story?.names?.[ref] ? oneName(ref, known.files, known.story, known.rooms) : none;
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
