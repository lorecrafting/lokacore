// Assignments, `x++` and `delete`: names write their cell, members write the object's.
import ts from 'typescript';
import { bare } from './program.ts';
import { expression, member, owned, type Access } from './expression.ts';
import { always } from './types.ts';
import type { Writer } from './writer.ts';

const K = ts.SyntaxKind;

export function assignment(w: Writer, e: ts.BinaryExpression): string {
  const op = e.operatorToken.kind;
  const target = bare(e.left);
  if (op !== K.EqualsToken) return update(w, target, (old) => combined(w, e, old));
  if (ts.isArrayLiteralExpression(target)) return destructure(w, target, e.right);
  return store(w, target, stores(w, target) ? owned(w, e.right) : expression(w, e.right));
}

/** Whether the kernel later writes to the array or object `target` holds. */
function stores(w: Writer, target: ts.Expression): boolean {
  if (ts.isIdentifier(target)) return w.written(target);
  return ts.isPropertyAccessExpression(target) && w.mutation.properties.has(target.name.text);
}

function store(w: Writer, target: ts.Expression, value: string): string {
  target = bare(target);
  if (ts.isIdentifier(target)) {
    const local = w.local(target);
    if (!local?.cell) return w.problem(target, 'assigned but not a local variable');
    return `Cell.write(${local.code}, ${value})`;
  }
  const at = target as Access;
  return `Obj.put(${expression(w, at.expression)}, ${member(w, at)}, ${value})`;
}

function update(w: Writer, target: ts.Expression, next: (old: string) => string): string {
  if (ts.isIdentifier(target)) return store(w, target, next(expression(w, target)));
  const at = target as Access;
  const old = w.fresh('old');
  const change = `fn ${old} -> ${next(old)} end`;
  return `Obj.update(${expression(w, at.expression)}, ${member(w, at)}, ${change})`;
}

function combined(w: Writer, e: ts.BinaryExpression, old: string): string {
  const value = () => expression(w, e.right);
  switch (e.operatorToken.kind) {
    case K.PlusEqualsToken:
      return always(w.checker, e.left, 'number') && always(w.checker, e.right, 'number')
        ? `Num.add(${old}, ${value()})`
        : `Value.add(${old}, ${value()})`;
    case K.MinusEqualsToken:
      return `Num.subtract(${old}, ${value()})`;
    case K.AsteriskEqualsToken:
      return `Num.multiply(${old}, ${value()})`;
    case K.QuestionQuestionEqualsToken:
      return `Value.coalesce(${old}, fn -> ${owned(w, e.right)} end)`;
    case K.BarBarEqualsToken:
      return `(if Value.truthy(${old}), do: ${old}, else: ${owned(w, e.right)})`;
    case K.AmpersandAmpersandEqualsToken:
      return `(if Value.truthy(${old}), do: ${owned(w, e.right)}, else: ${old})`;
  }
  return w.problem(e, 'no Elixir for this assignment');
}

function destructure(w: Writer, target: ts.ArrayLiteralExpression, from: ts.Expression): string {
  const x = w.fresh('t');
  const parts = target.elements.flatMap((e, i) =>
    ts.isOmittedExpression(e) ? [] : [store(w, e, `Arr.at(${x}, ${i})`)],
  );
  return `(${x} = ${expression(w, from)}\n${parts.join('\n')}\n${x})`;
}

export function step(w: Writer, e: ts.PrefixUnaryExpression | ts.PostfixUnaryExpression): string {
  const up = e.operator === K.PlusPlusToken;
  const code = update(w, bare(e.operand), (old) => `(${old} ${up ? '+' : '-'} 1)`);
  const p = e.parent;
  const unused = ts.isExpressionStatement(p) || (ts.isForStatement(p) && p.incrementor === e);
  return ts.isPrefixUnaryExpression(e) || unused ? code : `(${code} ${up ? '-' : '+'} 1)`;
}
