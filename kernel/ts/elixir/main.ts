// Writes the kernel's rules as Elixir modules (docs/system/architecture.md, "Rules in Elixir").
//   node kernel/ts/elixir/main.ts OUT_DIR [ROOT ENTRY...]
// Exits 1, naming each line, when the kernel uses JavaScript this has no Elixir for.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';
import { bind, parts } from './function.ts';
import { findMutation, type Mutation } from './mutation.ts';
import { functionName, KERNEL, load, moduleName, NATIVE, type Program } from './program.ts';
import { expression } from './expression.ts';
import { Writer } from './writer.ts';

const ALIASES =
  'alias Loka.Rules.{Arr, Cell, Coll, Loop, Native, Num, Obj, Text, Untyped, Value}, warn: false';

const K = ts.SyntaxKind;
/** The statements of a module that only name something. */
const DECLARES: ReadonlySet<ts.SyntaxKind> = new Set([
  ...[K.ImportDeclaration, K.ExportDeclaration, K.InterfaceDeclaration, K.TypeAliasDeclaration],
  ...[K.VariableStatement, K.FunctionDeclaration, K.ClassDeclaration],
]);

/** The files `entries` reach through imports that carry values. */
function reached(p: Program, entries: readonly string[]): ts.SourceFile[] {
  const byName = new Map(p.files.map((f) => [f.fileName, f]));
  const seen = new Set<ts.SourceFile>();
  const visit = (f: ts.SourceFile | undefined): void => {
    if (!f || seen.has(f)) return;
    seen.add(f);
    for (const s of f.statements) {
      const from = (ts.isImportDeclaration(s) || ts.isExportDeclaration(s)) && s.moduleSpecifier;
      if (!from || (ts.isImportDeclaration(s) ? s.importClause?.isTypeOnly : s.isTypeOnly))
        continue;
      visit(byName.get(resolve(f.fileName, '..', (from as ts.StringLiteral).text)));
    }
  };
  for (const e of entries) visit(p.files.find((f) => p.rel(f) === e));
  return p.files.filter((f) => seen.has(f));
}

/** Whether `c` is `class X extends Error` made from a code, as `Value.error/2` makes it. */
function isCoded(c: ts.ClassDeclaration): boolean {
  const [field, make, ...more] = c.members;
  if (more.length || !field || !make || !ts.isConstructorDeclaration(make)) return false;
  const [code] = make.parameters.map((p) => p.name.getText());
  const does = make.body?.statements.map((s) => s.getText()).join(' ');
  return make.parameters.length === 1 && does === `super(${code}); this.code = ${code};`;
}

function translate(p: Program, m: Mutation, f: ts.SourceFile): Writer & { source?: string } {
  const w: Writer & { source?: string } = new Writer(p, m, moduleName(p.rel(f)));
  for (const s of f.statements)
    if (!DECLARES.has(s.kind)) w.problem(s, 'no Elixir for what a module does as it loads');
  const lines = [`defmodule ${w.module} do`, `@moduledoc false`, ALIASES];
  for (const top of p.tops.values()) {
    if (top.module !== w.module) continue;
    if (top.kind === 'class') {
      if (!isCoded(top.node)) w.problem(top.node, 'no Elixir for a class but an error of one code');
      continue;
    }
    const name = functionName(top.name);
    if (top.kind === 'function') {
      const { params, body } = parts(w, top.node);
      lines.push(`def ${name}(${params.join(', ')}) do\n${body}\nend`);
      continue;
    }
    if (w.written(top.id) || m.assigned.has(w.symbol(top.id)))
      w.problem(top.id, 'a module variable is changed, and a rule keeps nothing between calls');
    const code = ts.isIdentifier(top.node.name)
      ? expression(w, top.node.initializer!)
      : [
          ...bind(w, top.node.name, expression(w, top.node.initializer!)),
          w.local(top.id)!.code,
        ].join('\n');
    lines.push(`def ${name}(), do: Cell.constant({__MODULE__, :${name}}, fn ->\n${code}\nend)`);
  }
  w.source = [...lines, 'end', ''].join('\n');
  return w;
}

const [out, root = join(KERNEL, 'src'), ...entries] = process.argv.slice(2);
const program = load(resolve(root));
const mutation = findMutation(program);
const problems: string[] = [];
mkdirSync(out, { recursive: true });
let count = 0;
for (const f of reached(program, entries.length ? entries : ['index.ts'])) {
  const rel = program.rel(f);
  if (NATIVE.has(rel)) continue;
  const w = translate(program, mutation, f);
  problems.push(...w.problems);
  writeFileSync(join(out, `${rel.replace(/\.ts$/, '').replaceAll('/', '.')}.ex`), w.source!);
  count++;
}
for (const line of problems) console.error(line);
console.log(`${count} rule modules written, ${problems.length} problems`);
if (problems.length) process.exitCode = 1;
