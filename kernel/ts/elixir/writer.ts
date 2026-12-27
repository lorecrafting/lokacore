// What the writers of one module share: its names, a counter for fresh ones, and what it could not write.
import ts from 'typescript';
import { symbolOf, type Program } from './program.ts';
import type { Mutation } from './mutation.ts';

/** An Elixir variable; `cell` when it names a cell that holds the value. */
type Local = { readonly code: string; readonly cell: boolean };

export class Writer {
  readonly program: Program;
  readonly mutation: Mutation;
  readonly module: string;
  readonly problems: string[] = [];
  private readonly locals = new Map<ts.Symbol, Local>();
  private count = 0;

  constructor(program: Program, mutation: Mutation, module: string) {
    this.program = program;
    this.mutation = mutation;
    this.module = module;
  }

  get checker(): ts.TypeChecker {
    return this.program.checker;
  }

  fresh(prefix: string): string {
    return `${prefix}_${++this.count}`;
  }

  symbol(id: ts.Identifier): ts.Symbol {
    return symbolOf(this.program, id)!;
  }

  local(id: ts.Identifier): Local | undefined {
    return this.locals.get(this.symbol(id));
  }

  declare(id: ts.Identifier, cell = this.mutation.assigned.has(this.symbol(id))): Local {
    const local = { code: this.fresh(`v_${id.text.replaceAll('$', '_d')}`), cell };
    this.locals.set(this.symbol(id), local);
    return local;
  }

  written(id: ts.Identifier): boolean {
    return this.mutation.written.has(this.symbol(id));
  }

  /** Records what the translator cannot write; main.ts fails the run on any. */
  problem(n: ts.Node, why: string): string {
    const file = n.getSourceFile();
    const { line } = file.getLineAndCharacterOfPosition(n.getStart());
    const text = n.getText().replace(/\s+/g, ' ').slice(0, 80);
    this.problems.push(`${this.program.rel(file)}:${line + 1} ${why}: ${text}`);
    return ':untranslated';
  }
}

/** An Elixir string literal. Elixir refuses line breaks and text direction marks written as themselves. */
export const text = (s: string) =>
  JSON.stringify(s)
    .replaceAll('#{', '\\#{')
    .replace(/\\\\|\\u([0-9a-f]{4})/g, (all, hex) => (hex ? `\\u{${hex}}` : all))
    .replace(
      /[\u007f-\u009f\p{Cf}\u2028\u2029]/gu,
      (c) => `\\u{${c.codePointAt(0)!.toString(16)}}`,
    );
