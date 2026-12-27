// JavaScript keeps an object's keys in the order they were added (whole numbers first, ascending).
// An Elixir map keeps none, so an object whose order is not the plain sorted one carries it under
// `:order`, newest first (lib/loka/rules/obj.ex).
import ts from 'typescript';
import { text } from './writer.ts';

const isIndex = (k: string) => /^(0|[1-9]\d{0,9})$/.test(k) && Number(k) < 2 ** 32 - 1;

/** The order JavaScript gives sorted keys: whole numbers ascending, then the rest. */
function byDefault(a: string, b: string): number {
  if (isIndex(a) && isIndex(b)) return Number(a) - Number(b);
  if (isIndex(a) !== isIndex(b)) return isIndex(a) ? -1 : 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

/** The key a property name is written as, unless it is computed. */
export function literalKeys(name: ts.PropertyName): string | undefined {
  if (ts.isIdentifier(name) || ts.isStringLiteralLike(name)) return name.text;
  return ts.isNumericLiteral(name) ? String(Number(name.text)) : undefined;
}

type Entry = readonly [key: string, value: string, fixed: string | undefined];

/** A map literal; a repeated key keeps its first place and its last value. */
export function ordered(entries: readonly Entry[]): string {
  const values = new Map(entries.map(([key, value]) => [key, value]));
  const pairs = [...values].map(([key, value]) => `${key} => ${value}`);
  const keys = [...new Set(entries.map(([, , fixed]) => fixed))];
  if (keys.every((k) => k !== undefined)) {
    const named = keys.filter((k) => !isIndex(k));
    const sorted = [...named].sort(byDefault);
    if (named.some((k, i) => k !== sorted[i]))
      pairs.push(`:order => [${named.reverse().map(text).join(', ')}]`);
  }
  return `%{${pairs.join(', ')}}`;
}
