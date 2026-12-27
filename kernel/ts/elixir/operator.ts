// Binary operators and conditions.
import ts from 'typescript';
import { bare, fromLibrary, globalOf } from './program.ts';
import { expression } from './expression.ts';
import { always, isReference, shapes } from './types.ts';
import type { Writer } from './writer.ts';

const K = ts.SyntaxKind;

/** Operators whose Elixir form is one runtime call on both values, in the order they are evaluated. */
const CALLS: { readonly [kind: number]: string } = {
  [K.EqualsEqualsToken]: 'Value.loosely_equal?',
  [K.LessThanToken]: 'Value.less?',
  [K.GreaterThanToken]: 'Value.more?',
  [K.LessThanEqualsToken]: 'Value.at_most?',
  [K.GreaterThanEqualsToken]: 'Value.at_least?',
  [K.PlusToken]: 'Value.add',
  [K.SlashToken]: 'Num.divide',
  [K.PercentToken]: 'Num.remainder',
  [K.AmpersandToken]: 'Num.bit_and',
  [K.BarToken]: 'Num.bit_or',
  [K.CaretToken]: 'Num.bit_xor',
  [K.LessThanLessThanToken]: 'Num.shift_left',
  [K.GreaterThanGreaterThanGreaterThanToken]: 'Num.shift_right_zero',
};

const COMPARES: ReadonlySet<ts.SyntaxKind> = new Set([
  K.EqualsEqualsEqualsToken,
  K.ExclamationEqualsEqualsToken,
  K.EqualsEqualsToken,
  K.ExclamationEqualsToken,
  K.LessThanToken,
  K.GreaterThanToken,
  K.LessThanEqualsToken,
  K.GreaterThanEqualsToken,
  K.InKeyword,
  K.InstanceOfKeyword,
]);

export function binary(w: Writer, e: ts.BinaryExpression): string {
  const op = e.operatorToken.kind;
  const c = w.checker;
  const right = () => expression(w, e.right);
  const left = expression(w, e.left);
  if (op === K.QuestionQuestionToken) return `Value.coalesce(${left}, fn -> ${right()} end)`;
  if (op === K.AmpersandAmpersandToken || op === K.BarBarToken) return shortCircuit(w, e, left);
  if (op === K.EqualsEqualsEqualsToken || op === K.ExclamationEqualsEqualsToken) {
    const not = op === K.ExclamationEqualsEqualsToken;
    if ([e.left, e.right].every((x) => isReference(c, c.getTypeAtLocation(x))))
      return `${not ? 'not ' : ''}Value.same?(${left}, ${right()})`;
    // Two NaNs are not equal, and a number written out is not NaN.
    if (
      [e.left, e.right].every(
        (x) => shapes(c, c.getTypeAtLocation(x)).has('number') && !ts.isNumericLiteral(bare(x)),
      )
    )
      return `${not ? 'not ' : ''}Num.equal?(${left}, ${right()})`;
    return `(${left} ${not ? '!=' : '=='} ${right()})`;
  }
  if (op === K.ExclamationEqualsToken) return `not Value.loosely_equal?(${left}, ${right()})`;
  if (op === K.CommaToken) return `(${left}\n${right()})`;
  if (op === K.InKeyword) return `Obj.key_in?(${left}, ${right()})`;
  if (op === K.InstanceOfKeyword) return `Value.instance?(${left}, ${right()})`;
  const numbers = always(c, e.left, 'number') && always(c, e.right, 'number');
  if (op === K.PlusToken && numbers) return `Num.add(${left}, ${right()})`;
  if (op === K.MinusToken) return `Num.subtract(${left}, ${right()})`;
  if (op === K.AsteriskToken) return `Num.multiply(${left}, ${right()})`;
  if (Object.hasOwn(CALLS, op)) return `${CALLS[op]}(${left}, ${right()})`;
  return w.problem(e, `no Elixir for ${K[op]}`);
}

/** `a && b` and `a || b` as values: the left one when it decides. */
function shortCircuit(w: Writer, e: ts.BinaryExpression, left: string): string {
  const and = e.operatorToken.kind === K.AmpersandAmpersandToken;
  const right = expression(w, e.right);
  if (decided(w, e.left))
    return and
      ? `(if ${left}, do: ${right}, else: false)`
      : `(if ${left}, do: true, else: ${right})`;
  const x = w.fresh('b');
  const [yes, no] = and ? [right, x] : [x, right];
  return `(${x} = ${left}\nif Value.truthy(${x}), do: ${yes}, else: ${no})`;
}

/** `e` as an Elixir boolean, by JavaScript's truthiness. */
export function condition(w: Writer, e: ts.Expression): string {
  e = bare(e);
  if (ts.isPrefixUnaryExpression(e) && e.operator === K.ExclamationToken)
    return `not ${paren(condition(w, e.operand))}`;
  if (ts.isBinaryExpression(e)) {
    const op = e.operatorToken.kind;
    if (op === K.AmpersandAmpersandToken || op === K.BarBarToken) {
      const word = op === K.BarBarToken ? 'or' : 'and';
      return `(${condition(w, e.left)} ${word} ${condition(w, e.right)})`;
    }
    if (COMPARES.has(op)) return binary(w, e);
  }
  if (decided(w, e)) return expression(w, e);
  const code = expression(w, e);
  return always(w.checker, e, 'boolean') ? `(${code} == true)` : `Value.truthy(${code})`;
}

/** Whether `e` is true or false, and not a `flags[key]` typed boolean that may be missing. */
function decided(w: Writer, e: ts.Expression): boolean {
  e = bare(e);
  if (e.kind === K.TrueKeyword || e.kind === K.FalseKeyword) return true;
  if (ts.isPrefixUnaryExpression(e)) return e.operator === K.ExclamationToken;
  if (ts.isBinaryExpression(e)) return COMPARES.has(e.operatorToken.kind);
  if (!ts.isCallExpression(e) || !always(w.checker, e, 'boolean')) return false;
  const callee = bare(e.expression);
  return (
    ts.isPropertyAccessExpression(callee) && fromLibrary(w.checker.getSymbolAtLocation(callee.name))
  );
}

const paren = (code: string) => (/^[(\w.?]+\([^()]*\)$/.test(code) ? code : `(${code})`);

/** `Math.floor(a / b)` divides whole numbers exactly. */
export function floorOfDivision(w: Writer, e: ts.CallExpression): string | undefined {
  const at = bare(e.expression);
  if (!ts.isPropertyAccessExpression(at) || at.name.text !== 'floor') return undefined;
  if (globalOf(w.program, at.expression) !== 'Math') return undefined;
  const d = bare(e.arguments[0]);
  if (!ts.isBinaryExpression(d) || d.operatorToken.kind !== K.SlashToken) return undefined;
  return `Num.floor_divide(${expression(w, d.left)}, ${expression(w, d.right)})`;
}
