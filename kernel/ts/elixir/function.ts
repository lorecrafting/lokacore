// Functions, their parameters, and what a declaration binds.
import ts from 'typescript';
import { bare, isFunction, type FunctionNode } from './program.ts';
import { expression, owned } from './expression.ts';
import { block, type Exits } from './statement.ts';
import { text, type Writer } from './writer.ts';
import { literalKeys } from './order.ts';

const RETURNS: Exits = { returned: (value) => value, done: ':undefined' };

/** Parameters and body lines, for a `def` or a `fn`. */
export function parts(w: Writer, f: FunctionNode): { params: string[]; body: string } {
  const params: string[] = [];
  const lines: string[] = [];
  for (const p of f.parameters) {
    const name = w.fresh('p');
    params.push(name);
    lines.push(...bind(w, p.name, fallback(w, name, p.initializer)));
  }
  const body = ts.isBlock(f.body!) ? block(w, f.body, RETURNS) : expression(w, f.body!);
  return { params, body: [...lines, body].join('\n') };
}

export function lambda(w: Writer, f: ts.ArrowFunction | ts.FunctionExpression): string {
  const { params, body } = parts(w, f);
  return `fn ${params.join(', ')} ->\n${body}\nend`;
}

const fallback = (w: Writer, code: string, e: ts.Expression | undefined) =>
  e ? `Value.default(${code}, fn -> ${expression(w, e)} end)` : code;

/**
 * The lines that bind a name or a pattern to `code`. `made`: the value was just made, so a part the
 * kernel writes to is no one else's and gets its cell here.
 */
export function bind(w: Writer, name: ts.BindingName, code: string, made = false): string[] {
  if (ts.isIdentifier(name)) {
    const local = w.declare(name);
    if (made && w.written(name)) code = `Cell.own(${code})`;
    return [`${local.code} = ${local.cell ? `Cell.new(${code})` : code}`];
  }
  const from = w.fresh('d');
  if (ts.isArrayBindingPattern(name)) {
    const lines = name.elements.flatMap((e, i) => {
      if (ts.isOmittedExpression(e)) return [];
      if (e.dotDotDotToken) return bind(w, e.name, `Enum.drop(${from}, ${i})`, made);
      return bind(w, e.name, fallback(w, `Arr.at(${from}, ${i})`, e.initializer), made);
    });
    return [`${from} = Arr.items(${code})`, ...lines];
  }
  const taken: string[] = [];
  const lines = name.elements.flatMap((e) => {
    if (e.dotDotDotToken)
      return bind(w, e.name, `Obj.without(${from}, [${taken.join(', ')}])`, made);
    const key = propertyKey(w, e);
    taken.push(key);
    return bind(w, e.name, fallback(w, `Obj.get(${from}, ${key})`, e.initializer), made);
  });
  return [`${from} = ${code}`, ...lines];
}

function propertyKey(w: Writer, e: ts.BindingElement): string {
  const name = e.propertyName ?? (e.name as ts.Identifier);
  const fixed = literalKeys(name);
  if (fixed !== undefined) return text(fixed);
  if (!ts.isComputedPropertyName(name)) return w.problem(name, 'no Elixir for this key');
  return `Value.str(${expression(w, name.expression)})`;
}

/** One `const` or `let`. A function that calls itself is reached through a cell. */
export function declaration(w: Writer, d: ts.VariableDeclaration): string[] {
  const f = d.initializer && bare(d.initializer);
  if (!ts.isIdentifier(d.name)) {
    const made = [ts.isArrayLiteralExpression, ts.isObjectLiteralExpression, ts.isCallExpression];
    return bind(
      w,
      d.name,
      expression(w, f!),
      made.some((is) => is(f!)),
    );
  }
  if (!f) return bind(w, d.name, ':undefined');
  if (isFunction(f) && mentions(w, f.body, d.name)) {
    const { code } = w.declare(d.name, true);
    return [`${code} = Cell.new(nil)`, `Cell.write(${code}, ${lambda(w, f)})`];
  }
  return bind(w, d.name, w.written(d.name) ? owned(w, f) : expression(w, f));
}

function mentions(w: Writer, n: ts.Node, id: ts.Identifier): boolean {
  if (ts.isIdentifier(n) && n.text === id.text && w.symbol(n) === w.symbol(id)) return true;
  return ts.forEachChild(n, (x) => mentions(w, x, id) || undefined) ?? false;
}
