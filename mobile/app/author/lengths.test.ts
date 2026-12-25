// A length of game time typed in words (build/lengths.ts, lasting.tsx; loka-jh7pl).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isMoment, seconds, spelled, type Units } from './build/lengths.ts';

const DAY: Units = [['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]]; // prettier-ignore
const SHORT: Units = [['day', 20000], ['hour', 1000], ['minute', 60], ['second', 1]]; // prettier-ignore

// Breaks: a length read by the wrong unit or by a day of 24 of our hours in a world whose day is not; a bare number no longer
// game seconds; two parts not added; nonsense, or part of a second, written as a number.
test('a length is typed in words, by the calendar’s own day and hour', () => {
  const read = (t: string, by = DAY) => seconds(t, by);
  assert.deepEqual(
    ['2 days', '3h', '3 hrs', '90 minutes', '1 hour 30 min', '1 day, 2 hours and 5 seconds', '1.5 hours', '1.1 hours', '2.2 days', ' 45 ', '0'].map((t) => read(t)), // prettier-ignore
    [172800, 10800, 10800, 5400, 5400, 93605, 5400, 3960, 190080, 45, 0],
  );
  assert.deepEqual([read('2 days', SHORT), read('3 hours', SHORT)], [40000, 3000]);
  for (const t of ['', 'soon', '2 fortnights', '3 hours or so', '-5', '0.5 seconds', 'h'])
    assert.ok(Number.isNaN(read(t)), t);
});

// Breaks: a length shown so that leaving the box unchanged writes another.
test('a length is shown as it is read back', () => {
  assert.deepEqual([172800, 5400, 1, 0, 93605].map((n) => spelled(n, DAY)), ['2 days', '1 hour 30 minutes', '1 second', '0 seconds', '1 day 2 hours 5 seconds']); // prettier-ignore
  for (const by of [DAY, SHORT])
    for (const n of [1, 59, 61, 999, 3601, 86399, 100001])
      assert.equal(seconds(spelled(n, by), by), n);
});

// Breaks: a moment (`Runs out at`) said to last so long in real time; or how long said to be one.
test('a moment is told from a length', () => {
  assert.ok(['Runs out at', 'Counted from', 'Until'].every(isMoment));
  assert.ok(!['Lasts', 'Runs out after', 'Not again for', 'Takes effect every'].some(isMoment));
});
