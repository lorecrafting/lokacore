// The gestures of `Rules and actions here` (mapedit.ts runs them): a new rule or action that lives where it was added.
import type { MapRoom } from './map.ts';
import type { Run } from './mapedit.ts';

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
 * other fields as `rest` has them, else its starter's. Resolves its file. */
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
  await s.change(file, () => [
    { path: ['on'], value: on },
    ...(zone ? [{ path: ['zone'], value: zone }] : []),
    ...Object.entries(rest).map(([k, value]) => ({ path: [k], value })),
  ]);
  return file;
}
