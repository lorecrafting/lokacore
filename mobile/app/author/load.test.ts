// Breaks (loka-sfmwc): a Build module using, while it loads, a constant of another in the import cycle, so
// the author page dies at load once some import is added or moved. Each is loaded first, on its own.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { test } from 'node:test';
import { promisify } from 'node:util';

const run = promisify(execFile);
const SETUP = `await import('./book/__tests__/combat-book.test.ts');
Object.assign(globalThis, { localStorage: { getItem: () => null, setItem() {} }, addEventListener() {} });`;
// ponytail: the files that crashed, the two whose constants others spread, and the seam's newest; all 61 take 87 s of CPU
const files = ['sheet.tsx', 'seeas.tsx', 'map.tsx', 'form.tsx', 'roomedit.tsx', 'here.tsx'];

test('Build loads whichever of its modules comes first', async () => {
  const failed: string[] = [];
  await Promise.all(
    files.map((f) =>
      run(
        process.execPath,
        [
          '--input-type=module',
          '-e',
          `${SETUP} await import('./author/build/${f}'); process.exit(0);`,
        ],
        { cwd: new URL('..', import.meta.url) },
      ).catch((e: { stderr: string }) =>
        failed.push(`${f}: ${/^\w*Error.*$/m.exec(e.stderr)?.[0] ?? e.stderr}`),
      ),
    ),
  );
  assert.deepEqual(failed, []);
});
