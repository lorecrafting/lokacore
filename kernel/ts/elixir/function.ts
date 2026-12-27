// Functions, their parameters, and what a declaration binds.
import ts from 'typescript';
import { bare, isFunction, type FunctionNode } from './program.ts';
import { expression, owned } from './expression.ts';
import { fresh } from './fresh.ts';
import { block, type Exits } from './statement.ts';
import { text, type Writer } from './writer.ts';
import { literalKeys } from './order.ts';
import { plain } from './types.ts';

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

/** The lines that bind a name or a pattern to `code`. */
export function bind(w: Writer, name: ts.BindingName, code: string): string[] {
  if (ts.isIdentifier(name)) {
    const local = w.declare(name);
    return [`${local.code} = ${local.cell ? `Cell.new(${code})` : code}`];
  }
  const from = w.fresh('d');
  if (ts.isArrayBindingPattern(name)) {
    const lines = name.elements.flatMap((e, i) => {
      if (ts.isOmittedExpression(e)) return [];
      if (e.dotDotDotToken) return bind(w, e.name, `Enum.drop(${from}, ${i})`);
      return bind(w, e.name, fallback(w, `Arr.at(${from}, ${i})`, e.initializer));
    });
    return [`${from} = Arr.items(${code})`, ...lines];
  }
  const taken: string[] = [];
  const lines = name.elements.flatMap((e) => {
    if (e.dotDotDotToken) return bind(w, e.name, `Obj.without(${from}, [${taken.join(', ')}])`);
    const key = propertyKey(w, e);
    taken.push(key);
    return bind(w, e.name, fallback(w, `Obj.get(${from}, ${key})`, e.initializer));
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
  if (!ts.isIdentifier(d.name)) return bind(w, d.name, source(w, d.name, f!));
  if (!f) return bind(w, d.name, ':undefined');
  if (isFunction(f) && mentions(w, f.body, d.name)) {
    const { code } = w.declare(d.name, true);
    return [`${code} = Cell.new(nil)`, `Cell.write(${code}, ${lambda(w, f)})`];
  }
  if (w.written(d.name)) return bind(w, d.name, owned(w, f));
  const code = expression(w, f);
  const made = !plain(w.checker, f) && fresh(w.program, f);
  return bind(w, d.name, made ? `Value.once(${code})` : code);
}

/** What a pattern takes apart: in `const [ops, events] = [[], []]`, an array written to is a cell. */
function source(w: Writer, name: ts.BindingPattern, e: ts.Expression): string {
  const simple = ts.isArrayBindingPattern(name) && ts.isArrayLiteralExpression(e);
  if (!simple || e.elements.some(ts.isSpreadElement)) return expression(w, e);
  const parts = e.elements.map((x, i) => {
    const to = name.elements[i];
    const written = to && ts.isBindingElement(to) && ts.isIdentifier(to.name) && w.written(to.name);
    return (written ? owned : expression)(w, x);
  });
  return `[${parts.join(', ')}]`;
}

function mentions(w: Writer, n: ts.Node, id: ts.Identifier): boolean {
  if (ts.isIdentifier(n) && n.text === id.text && w.symbol(n) === w.symbol(id)) return true;
  return ts.forEachChild(n, (x) => mentions(w, x, id) || undefined) ?? false;
}
