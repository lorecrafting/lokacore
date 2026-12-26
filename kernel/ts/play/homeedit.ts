// The gestures of `Rules and actions here` (mapedit.ts runs them): a new rule or action that lives where it was added.
import { declaring, lacking, turnOn } from './allowed.ts';
import type { MapRoom } from './map.ts';
import type { Run } from './mapedit.ts';

type Cart = { requires?: { capabilities?: object } };
const no = (why: string): never => {
  throw new Error(why);
};
const inArea = (area: string | null) => (area ? { area } : {});
const fileOf = (told: { files?: string[] }, at: string) =>
  told.files?.find((f) => f.endsWith(at)) ?? no(`no ${at} was made`);

/** New `kind` `name` in room `r`: a rule for whoever enters it, or an action on a new detail of it (their starters'). */
export const here = async (s: Run, kind: 'reactions' | 'actions', name: string, r: MapRoom) =>
  fileOf(
    await s.call('new', { kind, name, from: r.key, ...inArea(r.area) }),
    `${kind}/${name}.json`,
  );
/** New rule `name` in `area` that waits for `on`, so lives with what that names, or with every room of area `zone`; its
 * other fields as `rest` has them, else its starter's, with the modules their conditions need. Resolves its file. */
export async function rule(
  s: Run,
  name: string,
  area: string | null,
  on: object,
  zone?: string,
  rest: object = {},
) {
  const told = await s.call('new', { kind: 'reactions', name, ...inArea(area) });
  const file = fileOf(told, `reactions/${name}.json`);
  await s.change<Cart>('cartridge.json', (c) => [
    ...(declaring(lacking(rest, c.requires?.capabilities ?? {})) ?? []),
    ...Object.keys(rest).flatMap((f) => turnOn('reactions', f, c) ?? []),
  ]);
  await s.change(file, () => [
    { path: ['on'], value: on },
    ...(zone ? [{ path: ['zone'], value: zone }] : []),
    ...Object.entries(rest).map(([k, value]) => ({ path: [k], value })),
  ]);
  return file;
}

type Line = { room?: string; when?: object };
/** A blank line for room `r` of the person `file` holds (loka-a3juf): after those with a condition, tried first, and before
 * one for every room, which would keep it from ever showing. None when the room has one. `had`: they have lines, from
 * whatever file; a child's own list would replace its template's. Turns the lines on in a world that has none yet. */
export async function lineIn(s: Run, file: string, r: MapRoom, had: boolean) {
  const owner = 'description_variant';
  await s.change<Cart>('cartridge.json', (c) =>
    owner in (c.requires?.capabilities ?? {}) ? [] : (declaring([owner]) ?? []),
  );
  await s.change<{ room_line_variants?: Line[] }>(file, ({ room_line_variants: own }) => {
    if (had && !own) no('their other lines are in another file, a template: add this one there');
    const lines = own ?? [];
    if (lines.some((v) => v.room === r.key && !v.when)) return [];
    const every = lines.findIndex((v) => !v.room && !v.when);
    const at = every < 0 ? lines.length : every;
    const value = [
      ...lines.slice(0, at),
      { room: r.key, description: { prose: '~' } },
      ...lines.slice(at),
    ];
    return [{ path: ['room_line_variants'], value }];
  });
}
