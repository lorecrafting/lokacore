// A new definition's key and graph kind (mapedit.ts `create`, Build's New, a
// template's child): pure, no routes.

const minted = new Set<string>(); // `kind/key` handed out here: a second New before the recompile skips the first
/** A new definition's key, no name asked: the first `<base>_<n>` from 1 that no `kind` node in the graph,
 * no template and no key handed out before holds (a template's child: `<template>_<n>`). */
export function freeKey(
  base: string,
  kind: string,
  nodes: { kind: string; ref: string }[],
  templates: string[],
) {
  const taken = new Set([
    ...templates,
    ...nodes.filter((o) => o.kind === kind).map((o) => o.ref.split('/')[1]),
  ]);
  let n = 1;
  while (taken.has(`${base}_${n}`) || minted.has(`${kind}/${base}_${n}`)) n++;
  minted.add(`${kind}/${base}_${n}`);
  return `${base}_${n}`;
}

/** `words` as a key: their letters a to z and digits, `_` between them; `other` when none is left to begin one. */
export const keyOf = (words: string, other: string) => {
  const plain = words
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase(); // no accents: é is e
  const key = plain.replace(/[^a-z0-9]+/g, '_').replace(/^[_0-9]+/, '').slice(0, 28).replace(/_+$/, ''); // prettier-ignore
  return key || other;
};
/** `key`, or the first of `<key>_2`, `<key>_3`… that `taken` does not hold. */
export const untaken = (key: string, taken: string[]) => {
  let n = 1;
  while (taken.includes(n > 1 ? `${key}_${n}` : key)) n++;
  return n > 1 ? `${key}_${n}` : key;
};

const NODE: Record<string, string> = { cutscene: 'scene', areas: 'room', spell: 'action' };
/** The graph kind a starter compiles to (`rooms` → `room`, `statuses` → `status`, `cutscene` → `scene`). */
export const nodeOf = (kind: string) => NODE[kind] ?? kind.replace(/(us)es$|s$/, '$1');
/** Kinds whose key is the only name they have. */
export const KEYED = ['resources', 'attributes'];
/** Kinds the author names: no graph node holds the first two's keys (a reused one would merge silently), and a spell's is its word. */
export const NAMED = ['text', 'behaviours', 'spell', ...KEYED];

/** A dropped template's child key, `<template>_<n>`, free among the nodes of the template's kind. */
export const childKey = (
  dir: 'npcs' | 'items',
  template: string,
  nodes: { kind: string; ref: string }[],
  templates: string[],
) => freeKey(template, dir === 'npcs' ? 'npc' : 'item', nodes, templates);
