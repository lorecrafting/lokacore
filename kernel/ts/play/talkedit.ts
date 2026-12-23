// A conversation's gestures (kernel/ts/play/mapedit.ts runs them): a new one a person speaks, and a new line in one.
import type { Run } from './mapedit.ts';

const no = (why: string): never => {
  throw new Error(why);
};
/** New dialogue `name` (/new's starter; Build names it to open its sheet first, loka-hcnlh.163) spoken
 * by NPC `npc`, one gesture; resolves its file (not files[0]: a world without dialogue gets it in
 * cartridge.json first) and `on`, if it did so. */
export async function talk(s: Run, npc: string, name: string) {
  const told = await s.call('new', { kind: 'dialogues', name });
  const file = told.files?.find((f) => f.endsWith(`/${name}.json`)) ?? no(`${name} already exists`);
  // The speaker must be one of the roles (the compiler's unknown_kind), so the starter's roles go.
  const role = { role: 'npc', npc };
  await s.change(file, () => [
    { path: ['npc'], value: npc },
    { path: ['roles'], value: { [npc]: role } },
  ]);
  return { file, on: told.files!.includes('cartridge.json') };
}

/** The answer a new line follows: choice `choice` of dialogue `file`, by `then` or, on a failed test, `then_failed`. */
export type After = { file: string; choice: string; link: 'then' | 'then_failed' };
/** New dialogue `name`, a line answer `after` leads to and nothing else opens: the same speaker and roles. One gesture. */
export async function line(s: Run, after: After, name: string) {
  const { doc, was } = await s.read<{ npc: unknown; roles: unknown }>(after.file);
  const told = await s.call('new', { kind: 'dialogues', name });
  const file = told.files?.find((f) => f.endsWith(`/${name}.json`)) ?? no(`${name} already exists`);
  await s.change(file, () => [
    { path: ['npc'], value: doc.npc },
    { path: ['roles'], value: doc.roles },
    { path: ['entry'], value: false },
  ]);
  await s.change(
    after.file,
    () => [{ path: ['choices', after.choice, after.link], value: name }],
    was,
  );
  return file;
}
