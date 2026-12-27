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
export const found = (rows: { id: string }[]) => new Set(rows).size;
