// Statements. Elixir has no early exit, so what follows a statement that can leave is written
// inside the branch that stays (`rest`), and a loop's body says how it ended.
import ts from 'typescript';
import { bare } from './program.ts';
import { expression } from './expression.ts';
import { bind, declaration, parts } from './function.ts';
import { condition, equal } from './operator.ts';
import { always } from './types.ts';
import type { Writer } from './writer.ts';

/** What each way out of a statement list is written as. */
export type Exits = {
  readonly returned: (value: string) => string;
  /** Falling off the end. */
  readonly done: string;
  readonly broken?: string;
  readonly continued?: string;
};

const LOOP: Exits = {
  returned: (value) => `{:return, ${value}}`,
  done: ':next',
  broken: ':break',
  continued: ':next',
};

const listOf = (s: ts.Statement) => (ts.isBlock(s) ? s.statements : [s]);

export function block(w: Writer, s: ts.Statement, exits: Exits): string {
  return statements(w, listOf(s), exits);
}

/** Function declarations are bound first, as JavaScript hoists them. */
function statements(w: Writer, all: readonly ts.Statement[], exits: Exits): string {
  const hoisted = all.filter(ts.isFunctionDeclaration);
  const cells = hoisted.map((f) => `${w.declare(f.name!, true).code} = Cell.new(nil)`);
  const written = hoisted.map((f) => {
    const { params, body } = parts(w, f);
    return `Cell.write(${w.local(f.name!)!.code}, fn ${params.join(', ')} ->\n${body}\nend)`;
  });
  return [...cells, ...written, from(w, all, 0, exits)].join('\n');
}

function from(w: Writer, all: readonly ts.Statement[], i: number, exits: Exits): string {
  if (i >= all.length) return exits.done;
  const s = all[i];
  const rest = () => from(w, all, i + 1, exits);
  if (ts.isFunctionDeclaration(s) || ts.isEmptyStatement(s) || isType(s)) return rest();
  if (ts.isVariableStatement(s))
    return [...s.declarationList.declarations.flatMap((d) => declaration(w, d)), rest()].join('\n');
  if (ts.isExpressionStatement(s)) return `${expression(w, s.expression)}\n${rest()}`;
  if (ts.isReturnStatement(s))
    return exits.returned(s.expression ? expression(w, s.expression) : ':undefined');
  if (ts.isThrowStatement(s)) return `Value.throw(${expression(w, s.expression)})`;
  if (ts.isBreakStatement(s)) return exits.broken ?? w.problem(s, 'break outside a loop');
  if (ts.isContinueStatement(s)) return exits.continued ?? w.problem(s, 'continue outside a loop');
  if (ts.isBlock(s)) return block(w, s, { ...exits, done: rest() });
  if (ts.isIfStatement(s)) return branch(w, s, exits, rest);
  if (ts.isSwitchStatement(s)) return choose(w, s, exits, rest);
  if (ts.isTryStatement(s)) return attempt(w, s, exits, rest);
  if (ts.isForOfStatement(s) || ts.isForInStatement(s)) return each(w, s, exits, rest);
  if (ts.isForStatement(s) || ts.isWhileStatement(s) || ts.isDoStatement(s))
    return repeat(w, s, exits, rest);
  return w.problem(s, `no Elixir for ${ts.SyntaxKind[s.kind]}`);
}

const isType = (s: ts.Statement) => ts.isTypeAliasDeclaration(s) || ts.isInterfaceDeclaration(s);

/** Whether control never reaches the statement after `s`. */
function leaves(s: ts.Statement | undefined): boolean {
  if (!s) return false;
  if (ts.isBlock(s)) return s.statements.some(leaves);
  if (ts.isIfStatement(s)) return leaves(s.thenStatement) && leaves(s.elseStatement);
  return (
    ts.isReturnStatement(s) ||
    ts.isThrowStatement(s) ||
    ts.isBreakStatement(s) ||
    ts.isContinueStatement(s)
  );
}

/** Whether some path through `n` returns, or breaks or continues a loop around it. */
function canLeave(n: ts.Node, inLoop = false): boolean {
  if (ts.isFunctionLike(n)) return false;
  if (ts.isReturnStatement(n)) return true;
  if (!inLoop && (ts.isBreakStatement(n) || ts.isContinueStatement(n))) return true;
  const loop = inLoop || ts.isIterationStatement(n, false);
  return ts.forEachChild(n, (x) => canLeave(x, loop) || undefined) ?? false;
}

function branch(w: Writer, s: ts.IfStatement, exits: Exits, rest: () => string): string {
  const test = condition(w, s.expression);
  const write = (b: ts.Statement | undefined, done: string) =>
    b ? block(w, b, { ...exits, done }) : done;
  const whole = (yes: string, no: string) => `if ${test} do\n${yes}\nelse\n${no}\nend`;
  if (!canLeave(s) && !leaves(s.thenStatement) && !leaves(s.elseStatement))
    return `${whole(write(s.thenStatement, ':ok'), write(s.elseStatement, ':ok'))}\n${rest()}`;
  if (leaves(s.thenStatement)) {
    const yes = write(s.thenStatement, ':unreachable');
    return whole(yes, write(s.elseStatement, rest()));
  }
  if (leaves(s.elseStatement))
    return whole(write(s.thenStatement, rest()), write(s.elseStatement, ':unreachable'));
  const next = w.fresh('next');
  const both = whole(write(s.thenStatement, `${next}.()`), write(s.elseStatement, `${next}.()`));
  return `${next} = fn -> ${rest()} end\n${both}`;
}

function choose(w: Writer, s: ts.SwitchStatement, exits: Exits, rest: () => string): string {
  const next = w.fresh('next');
  const value = w.fresh('s');
  const inside = { ...exits, broken: `${next}.()`, done: `${next}.()` };
  const { clauses } = s.caseBlock;
  const body = (i: number) => {
    const all: ts.Statement[] = [];
    for (const c of clauses.slice(i)) {
      all.push(...c.statements);
      if (c.statements.some(leaves)) break;
    }
    return statements(w, all, inside);
  };
  const head = `${next} = fn -> ${rest()} end\n${value} = ${expression(w, s.expression)}`;
  let tests: string[] = [];
  const cases: string[] = [];
  let fallback = `${next}.()`;
  clauses.forEach((c, i) => {
    if (ts.isDefaultClause(c)) {
      if (i < clauses.length - 1) w.problem(c, 'default is not the last case');
      fallback = body(i);
      return;
    }
    tests.push(equal(w, [s.expression, value], [c.expression, expression(w, c.expression)]));
    if (!c.statements.length) return;
    cases.push(`${tests.join(' or ')} ->\n${body(i)}`);
    tests = [];
  });
  return `${head}\ncond do\n${[...cases, `true ->\n${fallback}`].join('\n')}\nend`;
}

/** What follows a loop or a `try`, whose own value says whether it returned. */
function after(w: Writer, code: string, exits: Exits, rest: () => string): string {
  const value = w.fresh('r');
  const returned = `{:return, ${value}} -> ${exits.returned(value)}`;
  return `case ${code} do\n${returned}\n_ ->\n${rest()}\nend`;
}

function attempt(w: Writer, s: ts.TryStatement, exits: Exits, rest: () => string): string {
  const c = s.catchClause;
  if (s.finallyBlock || !c) return w.problem(s, 'no Elixir for finally');
  const jumps = (n: ts.Node): boolean =>
    ts.isBreakStatement(n) || ts.isContinueStatement(n) || (ts.forEachChild(n, jumps) ?? false);
  if (jumps(s)) return w.problem(s, 'no Elixir for a try that leaves a loop');
  const body = block(w, s.tryBlock, LOOP);
  const error = w.fresh('e');
  const name = c.variableDeclaration?.name;
  const caught = [...(name ? bind(w, name, error) : []), block(w, c.block, LOOP)].join('\n');
  const code = `Value.attempt(fn ->\n${body}\nend, fn ${error} ->\n${caught}\nend)`;
  return after(w, code, exits, rest);
}

function each(
  w: Writer,
  s: ts.ForOfStatement | ts.ForInStatement,
  exits: Exits,
  rest: () => string,
): string {
  const over = expression(w, s.expression);
  const item = w.fresh('i');
  const { name } = (s.initializer as ts.VariableDeclarationList).declarations[0];
  const lines = [...bind(w, name, item), block(w, s.statement, LOOP)].join('\n');
  const items = ts.isForInStatement(s) ? `Obj.keys(${over})` : over;
  const code = `Loop.each(${items}, fn ${item} ->\n${lines}\nend)`;
  return canLeave(s.statement) ? after(w, code, exits, rest) : `${code}\n${rest()}`;
}

function repeat(
  w: Writer,
  s: ts.ForStatement | ts.WhileStatement | ts.DoStatement,
  exits: Exits,
  rest: () => string,
): string {
  const start = ts.isForStatement(s) ? s.initializer : undefined;
  const lines =
    start && ts.isVariableDeclarationList(start)
      ? start.declarations.flatMap((d) => declaration(w, d))
      : start
        ? [expression(w, start)]
        : [];
  const test = ts.isForStatement(s) ? s.condition : s.expression;
  const go = `fn -> ${test ? condition(w, test) : 'true'} end`;
  const next = ts.isForStatement(s) && s.incrementor ? expression(w, s.incrementor) : ':ok';
  const body = `fn ->\n${block(w, s.statement, LOOP)}\nend`;
  const kind = ts.isDoStatement(s) ? 'at_least_once' : 'while';
  const code = `Loop.${kind}(${go}, ${body}, fn -> ${next} end)`;
  const all = canLeave(s.statement) || endless(w, test) ? after(w, code, exits, rest) : undefined;
  return [...lines, all ?? `${code}\n${rest()}`].join('\n');
}

const endless = (w: Writer, test: ts.Expression | undefined) =>
  !test || (bare(test).kind === ts.SyntaxKind.TrueKeyword && always(w.checker, test, 'boolean'));
