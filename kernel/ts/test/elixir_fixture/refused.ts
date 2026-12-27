// What the translator has no Elixir for (elixir.test.ts): it names each line and fails.
let calls = 0;
export const counted = () => ++calls;
export function tidy(f: () => void) {
  try {
    f();
  } finally {
    f();
  }
}
export const dated = () => Date.now();
export const localized = (s: string) => s.normalize();
export const flipped = (n: number) => ~n;
export const powered = (n: number) => (n **= 2);
export const parsed = () => new Date();
const ROWS = [{ id: 'a' }];
export const first = (row: { id: string }) => row === ROWS[0];
export const listed = (rows: { id: string }[]) => rows.includes(ROWS[0]);
export const pi = () => Math.PI;
export const cubed = (n: number) => n ** 3;
export function labelled() {
  out: for (;;) break out;
}
export function both(f: () => void) {
  try {
    f();
  } catch {
    f();
  } finally {
    f();
  }
}
export function tries(f: () => void) {
  for (;;) {
    try {
      f();
      break;
    } catch {
      f();
    }
  }
}
export const chosen = (n: number) => {
  switch (n) {
    default:
      return 1;
    case 2:
      return 2;
  }
};
const SEEN = new Set<string>();
SEEN.add('a');
for (const word of ['b']) SEEN.add(word);
export const seen = () => SEEN.has('a');
export class Coded extends Error {
  code: string;
  constructor(path: string, code: string) {
    super(path);
    this.code = code;
  }
}
export const matched = (s: string) => s.match(/(a)(b)?/)!.length;
export const placed = (s: string) => s.match(/b/)!.index;
