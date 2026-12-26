// Typed fields left one after another (final review F18): each is written after the one before, over the hash that one left.
const newer = new Map<string, string>(); // a file at a hash, and its hash since a typed field was written over that
/** A gesture that waited for none starts: what a page drew is what it writes over. */
export const anew = () => newer.clear();
type Sent = { file?: string; was?: string; ops?: { delete?: true }[] };
/** A typed field's `/change` was written: `told` has the file's new hash. One that takes a thing out may move what the next is in. */
export function moved(sent: object, told: unknown) {
  const { file, was, ops } = sent as Sent;
  const since = (told as { sha256?: string } | null)?.sha256;
  if (!since || ops?.some((op) => op.delete)) return;
  newer.set(`${file} ${was}`, since);
  newer.delete(`${file} ${since}`); // changed and changed back: it is at that hash again
}
/** The hash to write `file` over, read at `was`. */
export const latest = (file: string, was: string): string => {
  const next = newer.get(`${file} ${was}`);
  return next ? latest(file, next) : was;
};
