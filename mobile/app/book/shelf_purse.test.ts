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
import { reasonSentence } from './reasons.ts';
import { reason } from './words.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));

// Breaks: the Shelf drops the cause (Shelf.tsx buys) or buyReason ranks the code's "can't afford"
// above it, so the 10p buyer is told they cannot afford the 4p cob Nell's 100p purse refuses.
test("a cob Nell's full purse refuses reads her purse, not the buyer's", () => {
  const scratch = mkdtempSync(join(tmpdir(), 'loka-shelf-'));
  try {
    const dir = join(scratch, 'c');
    cpSync(join(root, 'cartridges/toolbox_showcase'), dir, { recursive: true });
    const nell = join(dir, 'areas/low_wardle/npcs/nell.json');
    writeFileSync(nell, readFileSync(nell, 'utf8').replace('"pennies": 0', '"pennies": 100'));
    const b = book(compiled(dir) as never);
    b.go('south');
    for (const c of ['Nell, open', LABEL.trade]) b.tap(c);
    assert.ok(b.text().includes('You have 10p.'), JSON.stringify(b.text()));
    b.refuse('A cob of bread, 4p. Buy for 4 pennies.');
    const shown = b.text();
    assert.ok(!shown.includes("You can't afford it."), JSON.stringify(shown));
    assert.ok(shown.includes(reasonSentence(reason('', 'purse_full'))), JSON.stringify(shown));
  } finally {
    rmSync(scratch, { recursive: true });
  }
});
