// What TypeScript knows of a value, reduced to what the Elixir runtime needs to pick an operation.
import ts from 'typescript';

export type Shape =
  | 'string'
  | 'number'
  | 'boolean'
  | 'array'
  | 'map'
  | 'set'
  | 'weakmap'
  | 'regexp'
  | 'dataview'
  | 'function'
  | 'object'
  | 'nullish'
  | 'unknown';

const NAMED: Readonly<Record<string, Shape>> = {
  Map: 'map',
  ReadonlyMap: 'map',
  Set: 'set',
  ReadonlySet: 'set',
  WeakMap: 'weakmap',
  RegExp: 'regexp',
  Uint8Array: 'array',
  DataView: 'dataview',
};

const FLAGS: readonly [ts.TypeFlags, Shape][] = [
  [ts.TypeFlags.StringLike, 'string'],
  [ts.TypeFlags.NumberLike, 'number'],
  [ts.TypeFlags.BooleanLike, 'boolean'],
  [ts.TypeFlags.Null | ts.TypeFlags.Undefined | ts.TypeFlags.Void, 'nullish'],
  [ts.TypeFlags.NonPrimitive, 'object'],
];

/** Every shape a value of type `t` can have. */
export function shapes(c: ts.TypeChecker, t: ts.Type): ReadonlySet<Shape> {
  const out = new Set<Shape>();
  const add = (x: ts.Type): void => {
    if (x.isUnion()) return x.types.forEach(add);
    if (x.flags & ts.TypeFlags.Never) return;
    out.add(one(c, x));
  };
  add(t);
  return out;
}

function one(c: ts.TypeChecker, t: ts.Type): Shape {
  const flag = FLAGS.find(([f]) => t.flags & f);
  if (flag) return flag[1];
  if (t.isIntersection()) {
    // A branded scalar (`string & { brand }`) is its scalar.
    const parts = t.types.map((x) => one(c, x));
    return parts.find((s) => s !== 'object' && s !== 'unknown') ?? parts[0];
  }
  if (t.flags & (ts.TypeFlags.TypeParameter | ts.TypeFlags.Instantiable)) {
    const base = c.getBaseConstraintOfType(t);
    if (!base || base === t) return 'unknown';
    const all = [...shapes(c, base)];
    return all.length === 1 ? all[0] : 'unknown';
  }
  if (!(t.flags & ts.TypeFlags.Object)) return 'unknown';
  if (c.isArrayType(t) || c.isTupleType(t)) return 'array';
  const named = t.symbol && NAMED[t.symbol.name];
  if (named) return named;
  return t.getCallSignatures().length ? 'function' : 'object';
}

/** The one shape a value has once it is neither null nor undefined, or 'unknown'. */
export function shapeOf(c: ts.TypeChecker, e: ts.Expression): Shape {
  const all = [...shapes(c, c.getTypeAtLocation(e))].filter((s) => s !== 'nullish');
  return all.length === 1 ? all[0] : 'unknown';
}

const REFERENCES: ReadonlySet<Shape> = new Set<Shape>([
  'array',
  'map',
  'set',
  'object',
  'function',
]);

/** Whether `a === b` compares two objects, so by identity and not by contents. */
export function comparesIdentity(c: ts.TypeChecker, a: ts.Expression, b: ts.Expression): boolean {
  const only = (e: ts.Expression) => {
    const all = [...shapes(c, c.getTypeAtLocation(e))].filter((s) => s !== 'nullish');
    return all.length > 0 && all.every((s) => REFERENCES.has(s));
  };
  return only(a) && only(b);
}

/** Whether every value of `e` has shape `s` (never null or undefined). */
export function always(c: ts.TypeChecker, e: ts.Expression, s: Shape): boolean {
  const all = shapes(c, c.getTypeAtLocation(e));
  return all.size === 1 && all.has(s);
}
