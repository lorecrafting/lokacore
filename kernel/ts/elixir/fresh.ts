// Which expressions make a new array or object. Only one of those may be given a cell: one that
// something else holds stays plain, so a write to it raises instead of changing a copy.
import ts from 'typescript';
import { REORDERS, type Mutation } from './mutation.ts';
import {
  bare,
  functionOf,
  globalOf,
  isFunction,
  symbolOf,
  type FunctionNode,
  type Program,
} from './program.ts';
import { plain, shapeOf } from './types.ts';

const MAKERS: ReadonlySet<string> = new Set([
  ...['Array.from', 'JSON.parse'],
  ...['Object.entries', 'Object.fromEntries', 'Object.keys', 'Object.values'],
]);
const ARRAY_MAKERS: ReadonlySet<string> = new Set([
  ...['concat', 'filter', 'flat', 'flatMap', 'map', 'slice', 'splice'],
]);

type Scope = { readonly program: Program; readonly mutation: Mutation };

/** Whether `e` is an array or object it just made, or a value that cannot be written to at all. */
export function fresh(w: Scope, e: ts.Expression): boolean {
  const p = w.program;
  e = bare(e);
  if (plain(p.checker, e)) return true;
  if (ts.isArrayLiteralExpression(e) || ts.isObjectLiteralExpression(e)) return true;
  if (ts.isConditionalExpression(e)) return fresh(w, e.whenTrue) && fresh(w, e.whenFalse);
  if (ts.isIdentifier(e)) return celled(w, e);
  if (!ts.isCallExpression(e)) return false;
  const callee = bare(e.expression);
  const called = functionOf(p, callee);
  if (called) return returns(w, called);
  if (!ts.isPropertyAccessExpression(callee)) return false;
  const owner = globalOf(p, bare(callee.expression));
  const name = callee.name.text;
  if (owner) return MAKERS.has(`${owner}.${name}`);
  if (REORDERS.has(name)) return fresh(w, callee.expression);
  const shape = shapeOf(p.checker, callee.expression);
  return shape === 'array' ? ARRAY_MAKERS.has(name) : shape === 'string' && name === 'split';
}

/** Whether `e` is a `const` that made its own array or object and writes to it, so it names a cell already. */
function celled(w: Scope, e: ts.Identifier): boolean {
  const s = symbolOf(w.program, e);
  const d = s?.valueDeclaration;
  if (!s || !w.mutation.written.has(s) || !d || !ts.isVariableDeclaration(d)) return false;
  const local = d.parent.flags & ts.NodeFlags.Const && !ts.isSourceFile(d.parent.parent.parent);
  return Boolean(local) && d.initializer !== undefined && fresh(w, d.initializer);
}

const known = new WeakMap<FunctionNode, boolean>();

/** Whether every answer of `f` is one it just made. */
function returns(w: Scope, f: FunctionNode): boolean {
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
  const all = answers.length > 0 && answers.every((a) => !a || fresh(w, a));
  known.set(f, all);
  return all;
}
