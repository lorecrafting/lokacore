// Calls: kernel functions directly, JavaScript's own through the runtime.
import ts from 'typescript';
import { fresh } from './fresh.ts';
import { REORDERS, WRITERS } from './mutation.ts';
import {
  bare,
  fromLibrary,
  functionName,
  globalOf,
  isFunction,
  topOf,
  type FunctionNode,
  type Top,
} from './program.ts';
import { chain, expression, list, optional, owned } from './expression.ts';
import { floorOfDivision } from './operator.ts';
import { isReference, shapeOf, type Shape } from './types.ts';
import type { Writer } from './writer.ts';

type Method = readonly [fun: string, fixed?: number];

/** `fixed`: the arguments before a variable-length rest, which the runtime takes as one list. */
const ARRAY: { readonly [name: string]: Method } = {
  at: ['Arr.from_end'],
  concat: ['Arr.concat', 0],
  entries: ['Arr.entries'],
  every: ['Arr.every?'],
  filter: ['Arr.filter'],
  find: ['Arr.find'],
  findIndex: ['Arr.find_index'],
  flat: ['Arr.flat'],
  flatMap: ['Arr.flat_map'],
  forEach: ['Arr.each'],
  includes: ['Arr.member?'],
  indexOf: ['Arr.index_of'],
  join: ['Arr.join'],
  map: ['Arr.map'],
  pop: ['Arr.pop'],
  push: ['Arr.push', 0],
  reduce: ['Arr.reduce'],
  reverse: ['Arr.reverse'],
  shift: ['Arr.shift'],
  slice: ['Arr.slice'],
  some: ['Arr.some?'],
  sort: ['Arr.sort'],
  splice: ['Arr.splice', 2],
  unshift: ['Arr.unshift', 0],
};

// Methods only an array has, so an untyped receiver of one is an array.
const { every, filter, find, forEach, map, some } = ARRAY;
const arrayOnly = { every, filter, find, forEach, map, some };

const STRING: { readonly [name: string]: Method } = {
  codePointAt: ['Text.code_point'],
  includes: ['Untyped.member?'],
  match: ['Text.match'],
  padStart: ['Text.pad_start'],
  replaceAll: ['Text.replace_all'],
  slice: ['Text.slice'],
  split: ['Text.split'],
  startsWith: ['Text.starts?'],
  toLowerCase: ['Text.lower'],
  toUpperCase: ['Text.upper'],
  trim: ['Text.trim'],
};

/** The array methods that look for a value, for one that is known by identity. */
const FOR_THE_SAME: { readonly [name: string]: Method } = {
  includes: ['Arr.holds?'],
  indexOf: ['Arr.place'],
};

const collection = (names: readonly string[]): { [name: string]: Method } =>
  Object.fromEntries(names.map((n): [string, Method] => [n, [`Coll.${n === 'has' ? 'has?' : n}`]]));

const METHODS: { readonly [S in Shape]?: { readonly [name: string]: Method } } = {
  array: ARRAY,
  string: STRING,
  map: collection(['get', 'has', 'set', 'delete', 'keys', 'values', 'entries', 'forEach']),
  set: collection(['has', 'add', 'delete', 'values', 'forEach']),
  weakmap: collection(['get', 'has', 'set']),
  regexp: { test: ['Text.test?'] },
  dataview: { getUint32: ['Native.uint32'] },
  number: { toString: ['Num.to_text'] as Method },
  // An untyped value: a method only arrays have, or one the runtime picks by the value.
  unknown: {
    ...arrayOnly,
    includes: ['Untyped.member?'],
  },
};

const GLOBALS: { readonly [name: string]: Method } = {
  'Array.from': ['Arr.from'],
  'Array.isArray': ['Arr.array?'],
  'JSON.parse': ['Native.parse'],
  'JSON.stringify': ['Native.stringify'],
  'Math.abs': ['Num.magnitude'],
  'Math.ceil': ['Num.ceiling'],
  'Math.floor': ['Num.floor'],
  'Math.imul': ['Num.multiply_32'],
  'Math.max': ['Num.largest', 0],
  'Math.min': ['Num.smallest', 0],
  'Math.sign': ['Num.sign'],
  'Number.isFinite': ['Num.finite?'],
  'Number.isInteger': ['Num.integer?'],
  'Number.isSafeInteger': ['Num.safe_integer?'],
  'Object.entries': ['Obj.entries'],
  'Object.fromEntries': ['Obj.from_entries'],
  'Object.hasOwn': ['Obj.has?'],
  'Object.keys': ['Obj.keys'],
  'Object.values': ['Obj.values'],
  Boolean: ['Value.truthy'],
  Number: ['Text.number'],
  String: ['Value.str'],
};

export function call(w: Writer, e: ts.CallExpression, then: (code: string) => string): string {
  const callee = bare(e.expression);
  const top = topOf(w.program, callee);
  if (top?.kind === 'function') return then(direct(w, e, top));
  const floor = floorOfDivision(w, e);
  if (floor) return then(floor);
  const global = globalName(w, callee);
  if (global) {
    if (global === 'Object.assign') {
      const [into, ...sources] = e.arguments;
      return then(`Obj.assign(${owned(w, into)}, ${list(w, sources)})`);
    }
    if (Object.hasOwn(GLOBALS, global)) return then(apply(w, GLOBALS[global], [], e.arguments));
    return w.problem(e, 'no Elixir for this global');
  }
  const known = ts.isPropertyAccessExpression(callee) && method(w, e, callee, then);
  if (known) return known;
  // `list[name](f)` names a method; `list[0](x)` calls a function the list holds.
  const { checker } = w;
  if (
    ts.isElementAccessExpression(callee) &&
    shapeOf(checker, callee.expression) === 'array' &&
    shapeOf(checker, callee.argumentExpression) === 'string'
  ) {
    const parts = [callee.expression, callee.argumentExpression, ...e.arguments];
    return then(`Arr.method(${parts.map((x) => expression(w, x)).join(', ')})`);
  }
  if (ts.isIdentifier(callee)) {
    const node = localFunction(w, callee);
    if (node && !node.parameters.some((p) => p.dotDotDotToken) && !spreads(e.arguments))
      return then(`${expression(w, callee)}.(${padded(w, e, node).join(', ')})`);
  }
  return chain(w, callee, (f) =>
    optional(w, e, f, (x) => then(`Value.call(${x}, ${list(w, e.arguments)})`)),
  );
}

/** A method JavaScript gives the receiver, or undefined for a function the kernel put there. */
function method(
  w: Writer,
  e: ts.CallExpression,
  at: ts.PropertyAccessExpression,
  then: (code: string) => string,
): string | undefined {
  const shape = shapeOf(w.checker, at.expression);
  const looked = e.arguments[0] && w.checker.getTypeAtLocation(e.arguments[0]);
  const same = shape === 'array' && !!looked && isReference(w.checker, looked);
  const methods = { ...METHODS[shape], ...(same && FOR_THE_SAME) };
  const name = at.name.text;
  if (Object.hasOwn(methods, name)) {
    // `ops.filter(f).pop()` changes an array no one else has.
    const changes = shape === 'array' && (WRITERS.has(name) || REORDERS.has(name));
    const own = changes && fresh(w.program, at.expression);
    const held = (x: string) => (own ? `Cell.own(${x})` : x);
    return chain(w, at.expression, (o) =>
      optional(w, at, o, (x) => then(apply(w, methods[name], [held(x)], e.arguments))),
    );
  }
  const kernels = shape === 'object' && !fromLibrary(w.checker.getSymbolAtLocation(at.name));
  return kernels ? undefined : w.problem(e, `no Elixir for ${shape}.${name}`);
}

const spreads = (args: readonly ts.Expression[]) => args.some(ts.isSpreadElement);

function globalName(w: Writer, callee: ts.Expression): string | undefined {
  if (!ts.isPropertyAccessExpression(callee)) return globalOf(w.program, callee);
  const owner = globalOf(w.program, bare(callee.expression));
  return owner && `${owner}.${callee.name.text}`;
}

function apply(
  w: Writer,
  [fun, fixed]: Method,
  receiver: readonly string[],
  args: ts.NodeArray<ts.Expression>,
): string {
  if (fixed === undefined)
    return `${fun}(${[...receiver, ...args.map((a) => expression(w, a))].join(', ')})`;
  const head = args.slice(0, fixed).map((a) => expression(w, a));
  while (head.length < fixed) head.push(':undefined');
  return `${fun}(${[...receiver, ...head, list(w, args.slice(fixed))].join(', ')})`;
}

/** A kernel function's call: a missing argument is undefined, a rest parameter one list. */
function direct(w: Writer, e: ts.CallExpression, top: Top & { kind: 'function' }): string {
  const at = `${top.module}.${functionName(top.name)}`;
  const { parameters } = top.node;
  if (parameters.at(-1)?.dotDotDotToken) {
    const fixed = parameters.length - 1;
    const args = [...e.arguments.slice(0, fixed).map((a) => expression(w, a))];
    while (args.length < fixed) args.push(':undefined');
    return `${at}(${[...args, list(w, e.arguments.slice(fixed))].join(', ')})`;
  }
  if (spreads(e.arguments))
    return `Value.call(&${at}/${parameters.length}, ${list(w, e.arguments)})`;
  return `${at}(${padded(w, e, top.node).join(', ')})`;
}

/** The arguments as exactly those `f` names; one it writes to is made where it can be. */
function padded(w: Writer, e: ts.CallExpression, f: FunctionNode): string[] {
  const args = f.parameters
    .slice(0, e.arguments.length)
    .map(({ name }, i) =>
      (ts.isIdentifier(name) && w.written(name) ? owned : expression)(w, e.arguments[i]),
    );
  while (args.length < f.parameters.length) args.push(':undefined');
  return args;
}

/** The function a local name always holds, so its arity is known. */
function localFunction(w: Writer, id: ts.Identifier) {
  const d = w.symbol(id)?.valueDeclaration;
  if (!d || w.mutation.assigned.has(w.symbol(id))) return undefined;
  if (ts.isFunctionDeclaration(d)) return d;
  const f = ts.isVariableDeclaration(d) && d.initializer && bare(d.initializer);
  return f && isFunction(f) ? f : undefined;
}
