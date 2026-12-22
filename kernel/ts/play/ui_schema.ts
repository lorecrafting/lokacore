// The names an `anyOf`'s branches are picked by (docs/rnd/gui-editor-design-2026-11-04.md §11).
type Node = Record<string, any>;
const named = (ref: string) => ref.slice(ref.lastIndexOf('/') + 1);

/**
 * A union picker's branch names (docs/design/editor-chrome-rulings.md §7): each branch's title (a
 * `$ref` is titled by its definition), else its value of the key that is a distinct `const` in every
 * branch, else its single required key, else `option n`; a JSON type only when the branches differ
 * only by type. A name two branches share falls back to `option n`.
 */
export function titles(branches: Node[], defs: Record<string, Node>): string[] {
  const at = branches.map((b) => (b.$ref ? (defs[named(b.$ref)] ?? {}) : b));
  const consts = (k: string) => at.map((b) => b.properties?.[k]?.const);
  const key = Object.keys(at[0]?.properties ?? {}).find(
    (k) => consts(k).every((c) => typeof c === 'string') && new Set(consts(k)).size === at.length,
  );
  const types = at.map((b) => b.type);
  const byType = types.every((t) => typeof t === 'string') && new Set(types).size === at.length;
  const names = branches.map(
    (b, i): string | undefined =>
      b.title ??
      at[i].title ??
      (b.$ref ? named(b.$ref) : undefined) ??
      (key && at[i].properties[key].const) ??
      (at[i].required?.length === 1 ? at[i].required[0] : undefined) ??
      (byType ? types[i] : undefined) ??
      // the branch's own tag when its siblings share none (a steps item's `wait` beside `Step`)
      Object.values<Node>(at[i].properties ?? {}).find((p) => typeof p.const === 'string')?.const,
  );
  return names.map((n, i) =>
    n && names.indexOf(n) === names.lastIndexOf(n) ? n : `option ${i + 1}`,
  );
}
