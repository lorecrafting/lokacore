// What a path file adds to a script (`bin/loka play --path`; docs/guides/writing-the-game.md#keep-the-paths-you-play):
// `#` comments, and `expect <text>`, which the command before it must have printed.
import type { Cartridge } from '../src/index.ts';

/** The cartridge with each line's key as its words, so a path holds while the words change. */
export const keyed = (c: Cartridge): Cartridge => ({
  ...c,
  text: Object.fromEntries(Object.keys(c.text).map((k) => [k, k])),
});

/** Reads along with the script on stdout; `stop` ends the run at the current line. */
export function follow(path: string, fail: (message: string) => never) {
  let at = 0;
  let said = '';
  const write = process.stdout.write.bind(process.stdout);
  process.stdout.write = ((s: string) => {
    said += s;
    return write(s);
  }) as typeof write;
  const stop = (why: string) => fail(`${path}:${at}: ${why}`);
  return {
    stop,
    /** Whether the next line is no command: blank, a comment, or an `expect`, which it checks. */
    skips(text: string): boolean {
      at++;
      if (/^\s*(#|$)/.test(text)) return true;
      const wanted = /^\s*expect\s+(.*\S)/.exec(text)?.[1];
      const printed = said.replace(/^> .*\n/, ''); // without the command itself
      if (!wanted) said = '';
      else if (!printed.includes(wanted)) stop(`not printed: ${wanted}`);
      return !!wanted;
    },
  };
}
