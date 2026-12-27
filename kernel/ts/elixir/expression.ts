// JavaScript expressions as Elixir expressions over the runtime in lib/loka/rules/.
import ts from 'typescript';
import { bare, functionName, globalOf, isFunction, topOf } from './program.ts';
import { isAssignment, isStep } from './mutation.ts';
import { always, isReference, shapeOf } from './types.ts';
import { assignment, step } from './assignment.ts';
import { binary, condition } from './operator.ts';
import { call } from './call.ts';
import { fresh } from './fresh.ts';
import { lambda } from './function.ts';
import { literalKeys, ordered } from './order.ts';
import { text, type Writer } from './writer.ts';

const K = ts.SyntaxKind;
const CONSTANTS: { readonly [name: string]: string } = {
  undefined: ':undefined',
  Infinity: ':infinity',
  NaN: ':nan',
  Boolean: '&Value.truthy/1',
  String: '&Value.str/1',
  Number: '&Text.number/1',
};

export function expression(w: Writer, e: ts.Expression): string {
  e = bare(e);
  const literal = constant(e);
  if (literal !== undefined) return literal;
  if (ts.isIdentifier(e)) return identifier(w, e);
  if (isLink(e)) return chain(w, e, (x) => x);
  if (isAssignment(e)) return assignment(w, e);
  if (isStep(e)) return step(w, e);
  if (ts.isBinaryExpression(e)) return binary(w, e);
  if (ts.isArrayLiteralExpression(e))
    return changeable(w, e) ? `Cell.own(${list(w, e.elements)})` : list(w, e.elements);
  if (ts.isObjectLiteralExpression(e))
    return changeable(w, e) ? `Cell.own(${object(w, e)})` : object(w, e);
  if (isFunction(e)) return lambda(w, e);
  if (ts.isTemplateExpression(e)) return template(w, e);
  if (ts.isConditionalExpression(e)) {
    const [yes, no] = [e.whenTrue, e.whenFalse].map((x) => expression(w, x));
    return `if(${condition(w, e.condition)}, do: ${yes}, else: ${no})`;
  }
  if (ts.isNewExpression(e)) return construct(w, e);
  return operator(w, e);
}

/** Whether a literal goes where its type lets the kernel write to it later. */
function changeable(w: Writer, e: ts.ArrayLiteralExpression | ts.ObjectLiteralExpression): boolean {
  const wanted = w.checker.getContextualType(e);
  const as = wanted && w.checker.getNonNullableType(wanted);
  if (ts.isArrayLiteralExpression(e))
    return !!as?.symbol && as.symbol.name === 'Array' && ts.isCallExpression(e.parent);
  const own = w.checker.getTypeAtLocation(e).symbol;
  return [as?.symbol, own].some((s) => s && w.mutation.types.has(s));
}

function constant(e: ts.Expression): string | undefined {
  if (ts.isNumericLiteral(e)) return String(Number(e.text));
  if (ts.isStringLiteralLike(e)) return text(e.text);
  if (e.kind === K.TrueKeyword) return 'true';
  if (e.kind === K.FalseKeyword) return 'false';
  if (e.kind === K.NullKeyword) return 'nil';
  if (!ts.isRegularExpressionLiteral(e)) return undefined;
  const end = e.text.lastIndexOf('/');
  return `Text.regex(${text(e.text.slice(1, end))}, ${text(e.text.slice(end + 1))})`;
}

function operator(w: Writer, e: ts.Expression): string {
  if (ts.isPrefixUnaryExpression(e)) {
    if (e.operator === K.ExclamationToken) return condition(w, e);
    if (e.operator === K.MinusToken && ts.isNumericLiteral(e.operand)) return `-${e.operand.text}`;
    if (e.operator === K.MinusToken) return `Num.negate(${expression(w, e.operand)})`;
    if (e.operator === K.PlusToken) return `Text.number(${expression(w, e.operand)})`;
  }
  if (ts.isTypeOfExpression(e)) return `Value.typeof(${expression(w, e.expression)})`;
  if (ts.isVoidExpression(e)) return `Value.void(${expression(w, e.expression)})`;
  if (ts.isDeleteExpression(e)) {
    const at = bare(e.expression) as Access;
    return `Obj.delete(${expression(w, at.expression)}, ${member(w, at)})`;
  }
  return w.problem(e, `no Elixir for ${K[e.kind]}`);
}

function identifier(w: Writer, id: ts.Identifier): string {
  const top = topOf(w.program, id);
  if (top) return reference(top);
  const local = w.local(id);
  if (local) return local.cell ? `Cell.read(${local.code})` : local.code;
  const name = globalOf(w.program, id);
  const known = name !== undefined && Object.hasOwn(CONSTANTS, name) && CONSTANTS[name];
  return known || w.problem(id, 'unknown name');
}

/** A top-level name used as a value. */
export function reference(top: NonNullable<ReturnType<typeof topOf>>): string {
  if (top.kind === 'class') return text(top.name);
  const at = `${top.module}.${functionName(top.name)}`;
  return top.kind === 'function' ? `(&${at}/${top.node.parameters.length})` : `${at}()`;
}

/** The elements as a list; a spread's own elements join it. */
export function list(w: Writer, elements: readonly ts.Expression[]): string {
  const parts: string[] = [];
  let run: string[] = [];
  const close = () => {
    if (run.length) parts.push(`[${run.join(', ')}]`);
    run = [];
  };
  for (const e of elements) {
    if (ts.isSpreadElement(e)) {
      close();
      const from = bare(e.expression);
      // `...new Set(rows)`: each row once.
      const once = ts.isNewExpression(from) && findsObjects(w, from) && from.arguments?.[0];
      parts.push(
        once ? `Arr.distinct(${expression(w, once)})` : `Arr.items(${expression(w, from)})`,
      );
    } else run.push(ts.isOmittedExpression(e) ? ':undefined' : expression(w, e));
  }
  close();
  return parts.length > 1 ? `(${parts.join(' ++ ')})` : (parts[0] ?? '[]');
}

/** A value about to be stored where the kernel writes to it in place: one it just made gets a cell. */
export function owned(w: Writer, e: ts.Expression): string {
  e = bare(e);
  if (ts.isConditionalExpression(e)) {
    const [yes, no] = [e.whenTrue, e.whenFalse].map((x) => owned(w, x));
    return `if(${condition(w, e.condition)}, do: ${yes}, else: ${no})`;
  }
  if (ts.isBinaryExpression(e) && e.operatorToken.kind === K.QuestionQuestionToken)
    return `Value.coalesce(${owned(w, e.left)}, fn -> ${owned(w, e.right)} end)`;
  const code = expression(w, e);
  return fresh(w.program, e) && !code.startsWith('Cell.own(') ? `Cell.own(${code})` : code;
}

function object(w: Writer, e: ts.ObjectLiteralExpression): string {
  const parts: string[] = [];
  let run: [key: string, value: string, fixed: string | undefined][] = [];
  const close = () => {
    if (run.length) parts.push(ordered(run));
    run = [];
  };
  for (const p of e.properties) {
    if (ts.isSpreadAssignment(p)) {
      close();
      parts.push(expression(w, p.expression));
    } else if (ts.isShorthandPropertyAssignment(p))
      run.push([text(p.name.text), identifier(w, p.name), p.name.text]);
    else if (ts.isPropertyAssignment(p)) {
      const fixed = literalKeys(p.name);
      const key = fixed !== undefined ? text(fixed) : computed(w, p.name);
      if (fixed === undefined) close();
      const stored = fixed !== undefined && w.mutation.properties.has(fixed);
      run.push([key, stored ? owned(w, p.initializer) : expression(w, p.initializer), fixed]);
      if (fixed === undefined) close();
    } else w.problem(p, 'no Elixir for this property');
  }
  close();
  if (parts.length === 1 && e.properties.length === 1 && ts.isSpreadAssignment(e.properties[0]))
    return `Obj.copy(${parts[0]})`;
  return parts.length ? parts.reduce((a, b) => `Obj.merge(${a}, ${b})`) : '%{}';
}

function computed(w: Writer, name: ts.PropertyName): string {
  if (!ts.isComputedPropertyName(name)) return w.problem(name, 'no Elixir for this key');
  return key(w, name.expression);
}

function template(w: Writer, e: ts.TemplateExpression): string {
  const parts = [text(e.head.text)];
  for (const s of e.templateSpans)
    parts.push(`Value.str(${expression(w, s.expression)})`, text(s.literal.text));
  return `(${parts.filter((p) => p !== '""').join(' <> ')})`;
}

/** Whether `e` makes a Map or a Set whose keys are objects, which it would find by identity. */
function findsObjects(w: Writer, e: ts.NewExpression): boolean {
  if (!['Map', 'Set'].includes(globalOf(w.program, e.expression) ?? '')) return false;
  const [kept] = w.checker.getTypeArguments(w.checker.getTypeAtLocation(e) as ts.TypeReference);
  return !!kept && isReference(w.checker, kept);
}

function construct(w: Writer, e: ts.NewExpression): string {
  const args = e.arguments ?? ts.factory.createNodeArray<ts.Expression>();
  const first = args.length ? expression(w, args[0]) : '[]';
  const top = topOf(w.program, e.expression);
  if (top?.kind === 'class') return `Value.error(${text(top.name)}, ${list(w, args)})`;
  const global = globalOf(w.program, e.expression);
  if (findsObjects(w, e)) return w.problem(e, `no Elixir for a ${global} that finds objects`);
  switch (global) {
    case 'Map':
      return `Coll.map(${first})`;
    case 'Set':
      return `Coll.set(${first})`;
    case 'WeakMap':
      return `Coll.weak({__MODULE__, ${w.fresh('0').slice(2)}})`;
    case 'Error':
      return `Value.error("Error", ${list(w, args)})`;
    case 'RegExp':
      return `Text.regex(${first}, ${args[1] ? expression(w, args[1]) : '""'})`;
    case 'DataView':
      return first;
  }
  return w.problem(e, 'no Elixir for this class');
}

// ---- a.b, a[b], a(b) and their ?. forms ----

export type Access = ts.PropertyAccessExpression | ts.ElementAccessExpression;
type Link = Access | ts.CallExpression;

const isLink = (e: ts.Node): e is Link =>
  ts.isPropertyAccessExpression(e) || ts.isElementAccessExpression(e) || ts.isCallExpression(e);

/** `then` is the rest of the chain: a `?.` on null or undefined skips all of it. */
export function chain(w: Writer, e: ts.Expression, then: (code: string) => string): string {
  // Parentheses end a chain, and `!` does not.
  while (ts.isNonNullExpression(e)) e = e.expression;
  if (!isLink(e)) return then(expression(w, e));
  if (ts.isCallExpression(e)) return call(w, e, then);
  const top = topOf(w.program, e);
  if (top) return then(reference(top));
  const global = ts.isPropertyAccessExpression(e) && globalOf(w.program, e.expression);
  if (global) return then(globalMember(w, e, global));
  return chain(w, e.expression, (o) => optional(w, e, o, (x) => then(read(w, e, x))));
}

export function optional(w: Writer, e: Link, code: string, then: (code: string) => string) {
  if (!e.questionDotToken) return then(code);
  const x = w.fresh('o');
  return `(case ${code} do\nnil -> :undefined\n:undefined -> :undefined\n${x} -> ${then(x)}\nend)`;
}

function globalMember(w: Writer, e: Access, global: string): string {
  const name = ts.isPropertyAccessExpression(e) ? e.name.text : '';
  if (global === 'Number' && name === 'MAX_SAFE_INTEGER') return '9007199254740991';
  if (global === 'Number' && name === 'isInteger') return '&Num.integer?/1';
  if (global === 'Object' && name === 'keys') return '&Obj.keys/1';
  if (global === 'Array' && name === 'isArray') return '&Arr.array?/1';
  return w.problem(e, 'no Elixir for this global');
}

function read(w: Writer, e: Access, object: string): string {
  const shape = shapeOf(w.checker, e.expression);
  if (ts.isPropertyAccessExpression(e)) {
    const size = { array: 'Arr.size', string: 'Text.size', map: 'Coll.size', set: 'Coll.size' };
    if (e.name.text === (shape === 'map' || shape === 'set' ? 'size' : 'length'))
      if (shape in size) return `${size[shape as keyof typeof size]}(${object})`;
    if (shape === 'array' && e.name.text === 'buffer') return object; // of a Uint8Array
    if (shape === 'unknown' && e.name.text === 'length') return `Untyped.size(${object})`;
    return `Obj.get(${object}, ${text(e.name.text)})`;
  }
  const index = expression(w, e.argumentExpression);
  if (shape === 'array') return `Arr.at(${object}, ${index})`;
  if (shape === 'string') return `Text.at(${object}, ${index})`;
  if (shape === 'unknown') return `Untyped.member(${object}, ${index})`;
  return `Obj.get(${object}, ${member(w, e)})`;
}

/** The property an access names, as a string (or an array's index). */
export function member(w: Writer, e: Access): string {
  if (ts.isPropertyAccessExpression(e)) return text(e.name.text);
  if (shapeOf(w.checker, e.expression) === 'array') return expression(w, e.argumentExpression);
  return key(w, e.argumentExpression);
}

const key = (w: Writer, e: ts.Expression) =>
  always(w.checker, e, 'string') ? expression(w, e) : `Value.str(${expression(w, e)})`;
