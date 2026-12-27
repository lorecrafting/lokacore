// Which expressions make a new array or object. Only one of those may be given a cell: one that
// something else holds stays plain, so a write to it raises instead of changing a copy.
import ts from 'typescript';
import { REORDERS } from './mutation.ts';
import { bare, globalOf, isFunction, topOf, type FunctionNode, type Program } from './program.ts';
import { shapeOf, shapes, type Shape } from './types.ts';

const MAKERS: ReadonlySet<string> = new Set([
  ...['Array.from', 'JSON.parse'],
  ...['Object.entries', 'Object.fromEntries', 'Object.keys', 'Object.values'],
]);
const ARRAY_MAKERS: ReadonlySet<string> = new Set([
  ...['concat', 'filter', 'flat', 'flatMap', 'map', 'slice', 'splice'],
]);

const PLAIN: ReadonlySet<Shape> = new Set<Shape>(['string', 'number', 'boolean', 'nullish']);

/** Whether `e` is an array or object it just made, or a value that cannot be written to at all. */
export function fresh(p: Program, e: ts.Expression): boolean {
  e = bare(e);
  if ([...shapes(p.checker, p.checker.getTypeAtLocation(e))].every((s) => PLAIN.has(s)))
    return true;
  if (ts.isArrayLiteralExpression(e) || ts.isObjectLiteralExpression(e)) return true;
  if (ts.isConditionalExpression(e)) return fresh(p, e.whenTrue) && fresh(p, e.whenFalse);
  if (!ts.isCallExpression(e)) return false;
  const callee = bare(e.expression);
  const top = topOf(p, callee);
  if (top) return top.kind === 'function' && returns(p, top.node);
  if (!ts.isPropertyAccessExpression(callee)) return false;
  const owner = globalOf(p, bare(callee.expression));
  const name = callee.name.text;
  if (owner) return MAKERS.has(`${owner}.${name}`);
  if (REORDERS.has(name)) return fresh(p, callee.expression);
  const shape = shapeOf(p.checker, callee.expression);
  return shape === 'array' ? ARRAY_MAKERS.has(name) : shape === 'string' && name === 'split';
}

const known = new WeakMap<FunctionNode, boolean>();

/** Whether every answer of `f` is one it just made. */
function returns(p: Program, f: FunctionNode): boolean {
  const before = known.get(f);
  if (before !== undefined) return before;
  known.set(f, false); // while it is worked out: a function that calls itself
  const answers: (ts.Expression | undefined)[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isReturnStatement(n)) answers.push(n.expression);
    else if (!isFunction(n) && !ts.isFunctionDeclaration(n)) ts.forEachChild(n, visit);
  };
  if (ts.isBlock(f.body!)) visit(f.body);
  else answers.push(f.body);
  const all = answers.length > 0 && answers.every((a) => !a || fresh(p, a));
  known.set(f, all);
  return all;
}
