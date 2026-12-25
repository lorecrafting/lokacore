// A length of game time as an author types and reads it (lasting.tsx): days, hours, minutes and seconds.
const MARK = / \(game seconds\)$/; // ends the caption of a field that is one (captions.ts and the rest)
export const isLength = (caption: string) => MARK.test(caption);
/** Whether the field called `name` says when, not how long: no real time is its own. */
export const isMoment = (name: string) => /\b(at|from|until)$/i.test(name);
export const unmarked = (caption: string) => caption.replace(MARK, '');

export type Units = [name: string, seconds: number][];
/** The game seconds `text` says: `2 days`, `1 hour 30 minutes`, `3h`, or a bare number of them; NaN for anything else. */
export function seconds(text: string, units: Units) {
  const t = text.trim().toLowerCase();
  if (/^\d+$/.test(t)) return Number(t);
  const parts = [...t.matchAll(/(\d+(?:\.\d+)?)\s*([a-z]+)/g)];
  if (!parts.length || t.replace(/(\d+(?:\.\d+)?)\s*([a-z]+)/g, '').replace(/,|\band\b/g, '').trim()) return NaN; // prettier-ignore
  const all = parts.map(([, n, word]) => {
    const long = { hr: 'hour', min: 'minute', sec: 'second' }[word!.replace(/s$/, '')] ?? word!;
    const unit = units.find(([name]) => [name, `${name}s`, name[0]].includes(long));
    return unit ? Number(n) * unit[1] : NaN;
  });
  const sum = all.reduce((a, b) => a + b, 0);
  const whole = Math.round(sum);
  return Math.abs(sum - whole) < 1e-6 ? whole : NaN; // 1.1 hours come to 3960.0000000000005
}
/** `n` game seconds as `seconds` reads them back, the greatest units first. */
export function spelled(n: number, units: Units) {
  let left = n;
  const said = units.flatMap(([name, long]) => {
    const many = Math.floor(left / long);
    left -= many * long;
    return many ? [`${many} ${name}${many === 1 ? '' : 's'}`] : [];
  });
  return said.join(' ') || '0 seconds';
}
