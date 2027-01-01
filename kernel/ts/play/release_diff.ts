// What an update may not do to a name or to a saved row, judged from the two releases alone: `bin/loka release`
// (release.ts) holds the app's own fit (mobile/authority/local-story/fit.ts) to it.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Cartridge, World } from '../src/index.ts';
import { refString } from '../src/runtime/decision.ts';

/** Inside a definition, the maps whose keys a save or the page may hold. */
const NAMED = ['choices', 'details', 'outcomes', 'roles'];

/** Every name of a cartridge that a save may hold: its definitions, their parts, a fact's values and its text keys. */
function names(cartridge: Cartridge): string[] {
  const { id, version } = cartridge.manifest;
  const out = [`cartridge ${id}`, `version ${version}`];
  const parts = (value: unknown, at: string) => {
    if (!value || typeof value !== 'object') return;
    for (const [key, part] of Object.entries(value)) {
      if (key === 'choice_id') out.push(`${at}, choices ${part}`);
      if (NAMED.includes(key) && part && !Array.isArray(part))
        out.push(...Object.keys(part).map((name) => `${at}, ${key} ${name}`));
      parts(part, at);
    }
  };
  for (const [section, defs] of Object.entries(cartridge))
    for (const [ref, def] of Object.entries(defs as Record<string, any>)) {
      if (section !== 'text' && !ref.includes('@')) continue;
      const at = `${section} ${ref.split('/').pop()}`;
      out.push(at);
      if (section !== 'text') parts(def, at);
      if (section === 'facts') out.push(...(def.value_type?.values ?? []).map((v: string) => `${at}, value ${v}`)); // prettier-ignore
    }
  return out;
}

export function removedNames(last: Cartridge, next: Cartridge): string[] {
  const has = new Set(names(next));
  return names(last).filter((name) => !has.has(name));
}

type Row = Record<string, string | number | null>;

/** What a save file holds: its tables, and its pin apart from them. */
export function rowsOf(save: Uint8Array) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-release-'));
  writeFileSync(join(dir, 'save.db'), save);
  const sql = new DatabaseSync(join(dir, 'save.db'));
  try {
    const all = (q: string) => sql.prepare(q).all() as Row[];
    const tables = all("SELECT name FROM sqlite_master WHERE type = 'table'").map(
      ({ name }) => name,
    );
    const rows = Object.fromEntries(tables.map((t) => [t, all(`SELECT * FROM ${t}`)]));
    const { pin, ...save } = rows.save![0]!;
    return {
      pin: JSON.parse(pin as string),
      rows: { ...rows, save: [save] } as Record<string, Row[]>,
    };
  } finally {
    sql.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

const AMOUNT: Record<string, string> = {
  resources: 'value',
  fuel: 'remaining',
  liquids: 'quantity',
};

/** What sets the most that a row may hold, as the cartridge writes it; `of` is whose row it is. */
function most(c: Cartridge, section: string, key: string, of: string): string {
  const npc = c.npcs?.[of];
  const item = c.items?.[of] as { fuel?: unknown; vessel?: unknown } | undefined;
  const spec =
    section === 'resources'
      ? [
          c.resources?.[refString(JSON.parse(key).resource)],
          npc ? npc.hp : c.world?.derived?.hp_max,
        ]
      : section === 'fuel'
        ? item?.fuel
        : item?.vessel;
  return JSON.stringify(spec ?? null);
}

/** Why a save opened in `world` is not the one it was: its names stand in their places (a name's place is its id), and
 * every row of `before` is there as it was, but for an amount whose limit differs from the one in `last`, and that did
 * not grow. Nothing when it is. */
// ponytail: an amount lowered by too much passes; fit_numbers.test.ts holds each to its new limit.
export function spoiled(before: Uint8Array, after: Uint8Array, last: Cartridge, world: World) {
  const [{ pin, rows: old }, { pin: to, rows: now }] = [rowsOf(before), rowsOf(after)];
  const moved = (pin.names as string[]).find((name, i) => name !== to.names[i]);
  if (moved) return `a saved name lost its place: ${moved}`;
  const owner = (key: string) => {
    const id = key.startsWith('{') ? JSON.parse(key).entity_id : key;
    const born = world.state.created?.[id as never]?.definition;
    return born
      ? refString(born)
      : (Object.entries(world.entityIds).find(([, at]) => at === id)?.[0] ?? '');
  };
  const lowered = ({ section, key, value }: Row, is: Row | undefined) => {
    const amount = AMOUNT[section as string];
    if (!amount || !is) return false;
    const [s, k] = [section as string, key as string];
    const at = (c: Cartridge) => most(c, s, k, owner(k));
    const [was, left] = [value, is.value].map((v) => JSON.parse(v as string)[amount]);
    return at(last) !== at(world.cartridge) && left <= was;
  };
  for (const [table, rows] of Object.entries(old)) {
    if (table === 'elapsed') continue; // the phone's clock, set again at each open
    const have = new Set((now[table] ?? []).map((row) => JSON.stringify(row)));
    for (const row of rows) {
      if (have.has(JSON.stringify(row))) continue;
      const is = now[table]?.find((r) => r.section === row.section && r.key === row.key);
      if (table === 'state_row' && lowered(row, is)) continue;
      const name = table === 'state_row' ? `${row.section} ${row.key}` : table;
      return `an old row was ${is ? 'changed, and no number of it was' : 'lost or changed'}: ${name}`;
    }
  }
  return undefined; // mutate-skip: what no return gives too
}
