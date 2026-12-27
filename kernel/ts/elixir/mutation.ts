// Which names the kernel changes in place. Elixir values never change, so a name that is assigned
// again, or an array or object that is written to, lives in a cell (lib/loka/rules/cell.ex).
import ts from 'typescript';
import { bare, fromLibrary, symbolOf, topOf, type FunctionNode, type Program } from './program.ts';
import { shapeOf } from './types.ts';

export type Mutation = {
  /** Variables assigned after their declaration. */
  readonly assigned: ReadonlySet<ts.Symbol>;
  /** Variables whose array or object is written to. */
  readonly written: ReadonlySet<ts.Symbol>;
  /** Property names that hold an array or object written to through the property. */
  readonly properties: ReadonlySet<string>;
  /** Object types with a value written to somewhere, which reaches its writer by any road. */
  readonly types: ReadonlySet<ts.Symbol>;
};

/** Array methods that change the array. */
export const WRITERS = new Set(['push', 'pop', 'shift', 'unshift', 'splice']);
export const REORDERS = new Set(['sort', 'reverse']);

export const isAssignment = (n: ts.Node): n is ts.BinaryExpression =>
  ts.isBinaryExpression(n) &&
  n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
  n.operatorToken.kind <= ts.SyntaxKind.LastAssignment;

export const isStep = (n: ts.Node): n is ts.PrefixUnaryExpression | ts.PostfixUnaryExpression =>
  (ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) &&
  (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken);

class Finder {
  readonly assigned = new Set<ts.Symbol>();
  readonly written = new Set<ts.Symbol>();
  readonly properties = new Set<string>();
  readonly types = new Set<ts.Symbol>();
  readonly program: Program;

  constructor(program: Program) {
    this.program = program;
  }

  size(): number {
    const { assigned, written, properties, types } = this;
    return assigned.size + written.size + properties.size + types.size;
  }

  /** The array or object `e` names is written to. */
  writes(e: ts.Expression): void {
    e = bare(e);
    const declared = this.program.checker.getNonNullableType(
      this.program.checker.getTypeAtLocation(e),
    ).symbol;
    if (declared && !fromLibrary(declared)) this.types.add(declared);
    if (ts.isIdentifier(e)) {
      const s = symbolOf(this.program, e);
      if (s) this.written.add(s);
      // `const { ops } = made`: the property holds what is written to.
      const from = s?.valueDeclaration;
      if (from && ts.isBindingElement(from) && ts.isObjectBindingPattern(from.parent))
        this.properties.add((from.propertyName ?? from.name).getText());
    } else if (ts.isPropertyAccessExpression(e)) this.properties.add(e.name.text);
    else if (ts.isElementAccessExpression(e)) {
      // `rows[id].push(x)`: the rows hold the cell, so they are written to as well.
      this.writes(e.expression);
    } else if (ts.isBinaryExpression(e)) this.writes(e.left);
    else if (ts.isConditionalExpression(e))
      [e.whenTrue, e.whenFalse].forEach((x) => this.writes(x));
  }

  assigns(target: ts.Expression): void {
    target = bare(target);
    if (ts.isIdentifier(target)) {
      const s = symbolOf(this.program, target);
      if (s) this.assigned.add(s);
    } else if (ts.isArrayLiteralExpression(target)) target.elements.forEach((e) => this.assigns(e));
    else if (ts.isPropertyAccessExpression(target) || ts.isElementAccessExpression(target))
      this.writes(target.expression);
  }

  call(n: ts.CallExpression): void {
    const callee = bare(n.expression);
    if (ts.isPropertyAccessExpression(callee)) {
      const array = () => shapeOf(this.program.checker, callee.expression) === 'array';
      const name = callee.name.text;
      if (WRITERS.has(name) && array()) this.writes(callee.expression);
      if (REORDERS.has(name)) this.writes(callee.expression);
      if (callee.getText() === 'Object.assign') this.writes(n.arguments[0]);
    }
    const top = topOf(this.program, callee);
    const node = top?.kind === 'function' ? top.node : this.local(callee);
    node?.parameters.forEach((p, i) => {
      if (n.arguments[i] && this.parameterWritten(p)) this.writes(n.arguments[i]);
    });
  }

  /** The function a local name was declared as. */
  local(e: ts.Expression): FunctionNode | undefined {
    const d = ts.isIdentifier(e) && symbolOf(this.program, e)?.valueDeclaration;
    if (!d) return undefined;
    if (ts.isFunctionDeclaration(d)) return d;
    const f = ts.isVariableDeclaration(d) && d.initializer && bare(d.initializer);
    return f && (ts.isArrowFunction(f) || ts.isFunctionExpression(f)) ? f : undefined;
  }

  parameterWritten(p: ts.ParameterDeclaration): boolean {
    return ts.isIdentifier(p.name) && this.written.has(symbolOf(this.program, p.name)!);
  }

  /** A name passed where a type written to somewhere is wanted: how it gets there does not matter. */
  passes(e: ts.Identifier | ts.PropertyAccessExpression): void {
    const { checker } = this.program;
    const wanted = checker.getContextualType(e);
    if (wanted && this.types.has(checker.getNonNullableType(wanted).symbol)) this.writes(e);
  }

  visit = (n: ts.Node): void => {
    if (isAssignment(n)) this.assigns(n.left);
    else if (isStep(n)) this.assigns(n.operand);
    else if (ts.isDeleteExpression(n)) this.assigns(n.expression);
    else if (ts.isCallExpression(n)) this.call(n);
    else if (ts.isPropertyAccessExpression(n)) this.passes(n);
    else if (ts.isIdentifier(n) && !ts.isPropertyAccessExpression(n.parent)) this.passes(n);
    ts.forEachChild(n, this.visit);
  };
}

/** Repeated until nothing new is found, since a caller's array is written to by a callee's parameter. */
export function findMutation(p: Program): Mutation {
  const found = new Finder(p);
  for (let before = -1; before !== found.size();) {
    before = found.size();
    p.files.forEach(found.visit);
  }
  return found;
}
