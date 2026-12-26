// What Build holds back, over presses, Undos and edits made elsewhere in any order (held.ts; docs/system/book-ui.md
// "Author mode"): each word is a token of its own, so one that goes unasked is seen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { change } from '../../../kernel/ts/play/edit_model.ts';
import type { Ops, Step } from './build/formwrite.ts';
import '../book/__tests__/combat-book.test.ts'; // reads .tsx
const { drafts, holding } = await import('./build/formwrite.ts');
const { overlaid, settle, whole } = await import('./build/held.ts');
const { lacks } = await import('./build/lacks.ts');

const row = { type: 'object', required: ['to'], properties: { to: {}, by: {}, tags: { type: 'array', items: { type: 'string' }, minItems: 1 } } }; // prettier-ignore
const ROOT = { type: 'object', properties: { rows: { type: 'array', items: row } } };
const FILE = 'a/b.json';
type Row = { to?: string; by?: string; tags?: string[] };
type Doc = { rows?: Row[] };
/** The same numbers for a seed on every run, from 0 up to 1. */
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const words = (v: unknown) => new Set(JSON.stringify(v ?? null).match(/w\d+/g) ?? []);
const at = (doc: unknown, path: Step[]) => path.reduce<any>((d, s) => d?.[s], doc);

function play(seed: number, steps: number) {
  const next = random(seed);
  const pick = (n: number) => Math.floor(next() * n);
  let n = 0;
  const word = () => `w${++n}`;
  let disk: Doc = { rows: [{ to: word() }, { to: word() }] };
  const undos: Doc[] = [];
  const may = new Set<string>(); // the words the author took out or wrote over
  const log: string[] = [];
  (holding.splice(0), drafts.clear());
  settle(FILE, disk);
  const say = () => `seed ${seed}:\n${log.join('\n')}\ndisk ${JSON.stringify(disk)}\nheld ${JSON.stringify(holding)}`; // prettier-ignore
  /** The file as an Undo or another program leaves it: what comes back is no longer the author's to lose. */
  const read = (now: Doc) => {
    const was = words(disk);
    words(now).forEach((w) => was.has(w) || may.delete(w));
    was.forEach((w) => words(now).has(w) || may.add(w));
    settle(FILE, (disk = structuredClone(now)));
  };
  function send(o: Ops) {
    log.push(`press ${JSON.stringify(o)}`);
    const drawn = overlaid(FILE, { doc: disk as unknown }).doc;
    const path = o[0]!.path as Step[];
    let out: Ops | undefined;
    const kept = structuredClone(holding);
    try {
      out = whole(FILE, disk, ROOT, {}, o);
    } catch (e) {
      assert.match(String(e), /Finish or remove|At least one/, say());
      assert.deepEqual(holding, kept, say());
      words(o).forEach((w) => may.add(w)); // refused, so its box keeps it (form.tsx)
      return;
    }
    for (const doc of [drawn, disk]) words(at(doc, path)).forEach((w) => may.add(w));
    if (!out) return;
    const after = structuredClone(disk);
    change(after, out as never);
    undos.push(disk);
    settle(FILE, (disk = after));
  }
  const acts = (rows: Row[]): (() => void)[] => {
    const [i, r] = [pick(rows.length), pick(3)];
    const its = rows[i] ?? {};
    const press = (path: Step[], value: unknown) => send([{ path: ['rows', ...path], value }]);
    const drop = (path: Step[]) => send([{ path: ['rows', ...path], delete: true }]);
    return [
      () => press([rows.length], { by: word() }),
      () => rows.length && press([i, 'tags'], []),
      () => rows.length && press([i], { by: word() }),
      () => rows.length && press([i, 'by'], word()),
      () => rows.length && press([i, 'to'], word()),
      () => its.tags && press([i, 'tags', pick(its.tags.length + 1)], word()),
      () => rows.length && drop([i]),
      () => its.by && drop([i, 'by']),
      () => its.tags?.length && drop([i, 'tags', pick(its.tags.length)]),
      () => r === 0 && at(overlaid(FILE, { doc: disk }).doc, ['rows']) && drop([]),
      () => undos.length && (log.push('undo'), read(undos.pop()!)),
      () => {
        const own = structuredClone(disk.rows ?? []);
        if (r === 0) own.splice(pick(own.length + 1), 0, { to: word() });
        else if (r === 1) own.splice(pick(own.length), 1);
        else if (own.length) own[pick(own.length)]!.by = word();
        log.push(`elsewhere ${JSON.stringify(own)}`);
        read({ rows: own });
      },
    ];
  };
  for (let k = 0; k < steps; k++) {
    const all = acts((overlaid(FILE, { doc: disk }).doc as Doc).rows ?? []);
    all[pick(all.length)]!();
    assert.deepEqual(lacks(ROOT, disk, {}), [], `half a thing is written\n${say()}`);
    const there = new Set([disk, holding, [...drafts]].flatMap((v) => [...words(v)]));
    for (let w = 1; w <= n; w++)
      assert.ok(there.has(`w${w}`) || may.has(`w${w}`), `w${w} went unasked\n${say()}`);
  }
}

// Breaks: words on the disk written over by an older list or a part begun before they came (B1, B6), words typed in a part
// that waits dropped, or a part written before it is whole (B3), after some order of presses nobody thought of.
test('no order of presses, Undos and edits elsewhere loses a word or writes half a thing', () => {
  for (let seed = 1; seed <= 4000; seed++) play(seed, 16);
});
