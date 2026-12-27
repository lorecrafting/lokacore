// Changes to an array or object that something else holds and the translator gives no cell
// (elixir.test.ts): in Elixir each raises, where a changed copy would lose the change unseen.
export const kept = () => {
  const lists = new Map([['a', [3, 1]]]);
  lists.get('a')!.push(2);
  return lists.get('a');
};
export const sorted = () => {
  const lists = new Map([['a', [3, 1]]]);
  lists.get('a')!.sort();
  return lists.get('a');
};
export const either = () => {
  const lists = new Map([['a', [3, 1]]]);
  const list = lists.get('a') ?? [];
  list.push(2);
  return lists.get('a');
};
export const reversed = () => {
  const o = { a: [1, 2] };
  for (const list of Object.values(o)) list.reverse();
  return o;
};
export const assigned = () => {
  const rows: { x?: number }[] = JSON.parse('[{},{}]');
  for (const row of rows) Object.assign(row, { x: 1 });
  return rows;
};
type Box = { list: number[] };
const listOf = (b: Box) => b.list;
export const called = () => {
  const box: Box = JSON.parse('{"list":[1]}');
  const list = listOf(box);
  list.push(2);
  return box.list;
};
/** Either a new array or one a Map holds. */
export const perhaps = () => {
  const lists = new Map([['a', [3, 1]]]);
  const some = (n: number) => (n ? [n] : lists.get('a')!);
  const list = some(0);
  list.push(2);
  return lists.get('a');
};
/** A function put in place of one that makes a new array. */
export const swapped = () => {
  const box: Box = JSON.parse('{"list":[1]}');
  let some = () => [0];
  some = () => box.list;
  const list = some();
  list.push(2);
  return box.list;
};
/** A flag Elixir does not know. */
export const flagged = () => new RegExp('A', 'i').test('a');
/** What a WeakMap was given and still keeps. */
export const remembered = () => {
  const memo = new WeakMap<Box, number[]>();
  const box: Box = { list: [] };
  const list = [1];
  memo.set(box, list);
  list.push(2);
  return memo.get(box);
};
/** A `const` that a function returns after something else holds it too. */
export const stored = () => {
  const box: Box = { list: [] };
  const store = () => {
    const list = [1];
    box.list = list;
    return list;
  };
  const list = store();
  list.push(2);
  return box.list;
};
/** A `const` that a function may write to and returns, and did not make. */
export const passed = () => {
  const lists = new Map([['a', [3, 1]]]);
  const add = (n: number) => {
    const list = lists.get('a')!;
    if (n) list.push(n);
    return list;
  };
  const list = add(0);
  list.push(2);
  return lists.get('a');
};
