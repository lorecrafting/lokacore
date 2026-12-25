// A person's or a thing's own line in its room (book-ui.md Room page anatomy; loka-a3juf).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes, words } from './__tests__/polish-book.test.ts';
import { tagged } from '../author/prose_rules.ts';

const { Here } = await import('./people.tsx');
const SAY: Record<string, string> = {
  'line.hob': '[Hob] wipes the bar.',
  'line.letter': 'A [letter](letter) lies by the [bell](bell).',
  'line.mist': 'Something breathes in the mist.',
  'line.wolf': 'A [wolf] watches you.',
  'line.log': 'A [log] lies by the fire.',
  'line.egg': ' ~ ',
  wolves: 'wolves',
};
const thing = (id: string, kind = 'npc', room_line?: string, plural?: string) => ({
  id,
  kind,
  name: id,
  actions: [],
  words: { bare: id.replace(/\d$/, ''), article: 'a', ...(plural && { plural }) },
  ...(room_line && { room_line: `line.${room_line}` }),
});
const pressed: string[] = [];
/** Each paragraph as its words, then what its links open. */
const lines = (entities: object[], text = (k: string) => SAY[k] ?? k) => {
  const drawn = nodes(
    Here({
      view: { place: { id: 'r' }, entities } as any,
      text,
      open: (id) => pressed.push(id),
      links: new Map([['bell', () => pressed.push('the bell')]]),
    }),
  );
  return drawn
    .filter(
      (n) =>
        n.type === 'Text' &&
        !n.props.onPress &&
        nodes(n.props.children).some((c) => c.props?.onPress),
    )
    .map((n) => {
      pressed.length = 0;
      for (const c of nodes(n.props.children)) c.props?.onPress?.();
      return [words(n), ...pressed].join(' | ');
    });
};

// Breaks: own lines run together, drawn after the rest of their group or with the items before the people; a bracket drawn;
// the name opening another thing, or a line that names a fixture not opening it; a line with no name not pressed at all.
test('each own line stands alone, its name the link, and the rest are gathered after them', () => {
  assert.deepEqual(
    lines([
      thing('letter', 'item', 'letter'),
      thing('cook'),
      thing('hob', 'npc', 'hob'),
      thing('egg1', 'item', 'egg'),
      thing('mist', 'npc', 'mist'),
    ]),
    [
      'Hob wipes the bar. | hob',
      'Something breathes in the mist. | mist',
      'A cook is here. | cook',
      'A letter lies by the bell. | letter | the bell',
      'A egg is here. | egg1',
    ],
  );
});

// Breaks: three wolves told one by one; eight logs repeating the line they share; one alone counted instead of told.
test('several of a kind, or that share a line, are counted and gathered; one alone is told', () => {
  const wolf = (n: number) => thing(`wolf${n}`, 'npc', ['wolf', 'mist', 'hob'][n - 1], 'wolves'); // each its own line
  assert.deepEqual(lines([wolf(1), wolf(2), wolf(3)]), ['Three wolves are here. | wolf1']);
  assert.deepEqual(lines([wolf(1)]), ['A wolf watches you. | wolf1']);
  const log = (n: number) => thing(`log${n}`, 'item', 'log');
  assert.deepEqual(lines([log(1), log(2)]), ['A log and a log are here. | log1 | log2']);
});

// Breaks: a line still to write drawn as a gap of its own in the author's preview, where its `~` carries the builder's marks.
test('a line still to write is no line, in the preview too', () => {
  const marked = (k: string) => tagged(k, k === 'line.egg' ? '~' : (SAY[k] ?? k));
  assert.deepEqual(lines([thing('egg1', 'item', 'egg')], marked), ['A egg is here. | egg1']);
});
