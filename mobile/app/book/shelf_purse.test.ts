// A shelf row the shopkeeper's full purse refuses (loka-hcnlh.115): the Shelf reads the ShopAction's
// cause, so the greyed line names the purse_full cause, not the buyer's "can't afford".
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compiled } from '../../authority/local-story/__tests__/compiled.ts';
import { book } from './__tests__/polish-book.test.ts';
import { LABEL } from './labels.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));

// Nell's cob refused on toolbox_showcase with nell.json edited by `edit`; returns the page text.
const refused = (edit: (json: string) => string, line: string) => {
  const scratch = mkdtempSync(join(tmpdir(), 'loka-shelf-'));
  try {
    const dir = join(scratch, 'c');
    cpSync(join(root, 'cartridges/toolbox_showcase'), dir, { recursive: true });
    const nell = join(dir, 'areas/low_wardle/npcs/nell.json');
    writeFileSync(nell, edit(readFileSync(nell, 'utf8')));
    const b = book(compiled(dir) as never);
    b.go('south');
    for (const c of ['Nell, open', LABEL.trade]) b.tap(c);
    assert.ok(b.text().includes('You have 10p.'), JSON.stringify(b.text()));
    b.refuse(line);
    return b.text();
  } finally {
    rmSync(scratch, { recursive: true });
  }
};

// Breaks: the Shelf drops the cause (Shelf.tsx buys) or buyReason ranks the code's "can't afford"
// above it, so the 10p buyer is told they cannot afford the 4p cob Nell's 100p purse refuses.
test("a cob Nell's full purse refuses reads her purse, not the buyer's", () => {
  const shown = refused(
    (j) => j.replace('"pennies": 0', '"pennies": 100'),
    'A cob of bread, 4p. Buy for 4 pennies.',
  );
  assert.ok(!shown.includes("You can't afford it."), JSON.stringify(shown));
  // the owner's '~' placeholder (words.ts CAUSE.purse_full) draws as a ruled gap, never `~` (owner 2026-12-10,
  // book/Text.tsx): this literal changes when the owner writes the word
  assert.ok(shown.includes("You can't do that—\u00a0\u00a0\u00a0\u00a0."), JSON.stringify(shown));
  assert.ok(!shown.includes('~'), JSON.stringify(shown));
});

// Breaks: buyReason reads a cause word for every insufficient_resource, so a buyer who really is
// short (a 20p cob, 10p in hand, no cause) is told about the shopkeeper's purse.
test("a cob the buyer's 10p cannot cover still reads can't afford", () => {
  const shown = refused(
    (j) => j.replace('"buy": 4', '"buy": 20'),
    'A cob of bread, 20p. Buy for 20 pennies.',
  );
  assert.ok(shown.includes("You can't afford it."), JSON.stringify(shown));
});
