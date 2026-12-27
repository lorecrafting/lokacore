// The kernel's typed syntax trees, and what a name in them stands for.
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

export const KERNEL = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Modules the Elixir runtime implements itself (lib/loka/rules/native.ex): bytes and text parsing. */
export const NATIVE: ReadonlySet<string> = new Set([
  'foundation/sha256.ts',
  'foundation/canonical.ts',
]);

/** Kernel functions the runtime implements beside them: `cmp`, which Elixir's own `<` answers. */
const NATIVE_FUNCTIONS: ReadonlySet<string> = new Set(['foundation/validate.ts cmp']);

export type FunctionNode = ts.FunctionDeclaration | ts.ArrowFunction | ts.FunctionExpression;

/** A name declared at the top of a kernel module. */
export type Top = { readonly module: string; readonly name: string } & (
  | { readonly kind: 'function'; readonly node: FunctionNode }
  | { readonly kind: 'const'; readonly node: ts.VariableDeclaration; readonly id: ts.Identifier }
  | { readonly kind: 'class'; readonly node: ts.ClassDeclaration }
);

export type Program = {
  readonly checker: ts.TypeChecker;
  readonly files: readonly ts.SourceFile[];
  /** The path under `root`, such as `runtime/world.ts`. */
  readonly rel: (file: ts.SourceFile) => string;
  readonly tops: ReadonlyMap<ts.Symbol, Top>;
};

/** `runtime/quest_board.ts` is `Loka.Rules.Gen.RuntimeQuestBoard`; a native module has one home. */
export function moduleName(rel: string): string {
  if (NATIVE.has(rel)) return 'Loka.Rules.Native';
  const words = rel.replace(/\.ts$/, '').split(/[/._-]/);
  return `Loka.Rules.Gen.${words.map((w) => w[0].toUpperCase() + w.slice(1)).join('')}`;
}

const homeOf = (rel: string, name: string) =>
  NATIVE_FUNCTIONS.has(`${rel} ${name}`) ? moduleName([...NATIVE][0]) : moduleName(rel);

export const functionName = (name: string) => `f_${name.replaceAll('$', '_d')}`;

/** Every .ts file under `root`, type-checked with the kernel's own options. */
export function load(root: string): Program {
  const config = ts.readConfigFile(join(KERNEL, 'tsconfig.json'), ts.sys.readFile).config;
  const { options } = ts.parseJsonConfigFileContent({ ...config, include: [] }, ts.sys, KERNEL);
  const names = ts.sys.readDirectory(root, ['.ts']).sort();
  const program = ts.createProgram(names, options);
  const files = names.map((n) => program.getSourceFile(n)!);
  const checker = program.getTypeChecker();
  const rel = (f: ts.SourceFile) => relative(root, f.fileName).replaceAll('\\', '/');
  const tops = new Map<ts.Symbol, Top>();
  for (const f of files) for (const s of f.statements) declare(s, rel(f), checker, tops);
  return { checker, files, rel, tops };
}

function declare(s: ts.Statement, rel: string, c: ts.TypeChecker, out: Map<ts.Symbol, Top>) {
  const module = moduleName(rel);
  const at = (id: ts.Identifier) => c.getSymbolAtLocation(id)!;
  if (ts.isFunctionDeclaration(s) && s.body)
    out.set(at(s.name!), {
      module: homeOf(rel, s.name!.text),
      name: s.name!.text,
      kind: 'function',
      node: s,
    });
  if (ts.isClassDeclaration(s))
    out.set(at(s.name!), { module, name: s.name!.text, kind: 'class', node: s });
  if (!ts.isVariableStatement(s)) return;
  for (const node of s.declarationList.declarations) {
    if (!node.initializer) continue; // `declare const` names a type
    const f = bare(node.initializer);
    if (ts.isIdentifier(node.name) && isFunction(f))
      out.set(at(node.name), { module, name: node.name.text, kind: 'function', node: f });
    else
      for (const id of boundNames(node.name))
        out.set(at(id), { module, name: id.text, kind: 'const', node, id });
  }
}

export const isFunction = (n: ts.Node): n is ts.ArrowFunction | ts.FunctionExpression =>
  ts.isArrowFunction(n) || ts.isFunctionExpression(n);

/** Every name a binding pattern introduces. */
export function boundNames(name: ts.BindingName): ts.Identifier[] {
  if (ts.isIdentifier(name)) return [name];
  return name.elements.flatMap((e) => (ts.isOmittedExpression(e) ? [] : boundNames(e.name)));
}

/** The expression without parentheses and type-only wrappers (`as`, `!`, `satisfies`). */
export function bare(e: ts.Expression): ts.Expression {
  while (
    ts.isParenthesizedExpression(e) ||
    ts.isAsExpression(e) ||
    ts.isNonNullExpression(e) ||
    ts.isSatisfiesExpression(e) ||
    ts.isTypeAssertionExpression(e)
  )
    e = e.expression;
  return e;
}

/** What the name `id` refers to, through imports. */
export function symbolOf(p: Program, id: ts.Identifier): ts.Symbol | undefined {
  const parent = id.parent;
  const s =
    ts.isShorthandPropertyAssignment(parent) && parent.name === id
      ? p.checker.getShorthandAssignmentValueSymbol(parent)
      : p.checker.getSymbolAtLocation(id);
  return s && s.flags & ts.SymbolFlags.Alias ? p.checker.getAliasedSymbol(s) : s;
}

/** The top-level declaration an identifier or a namespace member (`light.decide`) names. */
export function topOf(p: Program, e: ts.Expression): Top | undefined {
  e = bare(e);
  if (ts.isIdentifier(e)) return p.tops.get(symbolOf(p, e)!);
  if (!ts.isPropertyAccessExpression(e) || !ts.isIdentifier(e.expression)) return undefined;
  if (!((symbolOf(p, e.expression)?.flags ?? 0) & ts.SymbolFlags.ValueModule)) return undefined;
  let s = p.checker.getSymbolAtLocation(e.name);
  if (s && s.flags & ts.SymbolFlags.Alias) s = p.checker.getAliasedSymbol(s);
  return s && p.tops.get(s);
}

/** Whether JavaScript itself declares the name, and not the kernel. */
export function fromLibrary(s: ts.Symbol | undefined): boolean {
  const at = s?.declarations?.[0]?.getSourceFile();
  return !!at && /\/lib\.[^/]*\.d\.ts$/.test(at.fileName);
}

/** The JavaScript global an identifier names (`Object`, `Math`), if the kernel does not declare it. */
export function globalOf(p: Program, e: ts.Expression): string | undefined {
  if (!ts.isIdentifier(e)) return undefined;
  const s = symbolOf(p, e);
  return !s?.declarations?.length || fromLibrary(s) ? e.text : undefined;
}

/** The function a call names: a kernel one, or a local one its name always holds. */
export function functionOf(p: Program, callee: ts.Expression): FunctionNode | undefined {
  const top = topOf(p, callee);
  if (top) return top.kind === 'function' ? top.node : undefined;
  const d = ts.isIdentifier(callee) ? symbolOf(p, callee)?.valueDeclaration : undefined;
  if (d && ts.isFunctionDeclaration(d)) return d;
  if (!d || !ts.isVariableDeclaration(d) || !(d.parent.flags & ts.NodeFlags.Const))
    return undefined;
  const f = d.initializer && bare(d.initializer);
  return f && isFunction(f) ? f : undefined;
}

/** Whether `e` reads from a constant of a module, which Elixir keeps as a copy of its own. */
export function fromConstant(p: Program, e: ts.Expression): boolean {
  e = bare(e);
  while (ts.isPropertyAccessExpression(e) || ts.isElementAccessExpression(e))
    e = bare(e.expression);
  return topOf(p, e)?.kind === 'const';
}
