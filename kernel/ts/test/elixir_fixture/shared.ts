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
