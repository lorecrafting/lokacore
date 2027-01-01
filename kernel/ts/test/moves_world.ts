// The cartridge the tests of "Moves" (mechanics.md) share: win_world.ts's without `initiative`, so a fight's first
// round comes 150 after the Attack, the player strikes first in odd rounds and the foe in even ones. The blade makes
// three swings for 2 each; the wolf has 60 health and always hits for 1. A queue holds three of five moves:
//   blow   one swing, 1 harder, in the blade's place: 3. It costs an arrow of two, and waits 300.
//   guard  the player takes no harm from the round.
//   trip   the foe loses its turn.
//   reel   the player may not attack, in this round or the next.
//   gamble a blow after a check that fails; then the guard.
import { at, winCartridge } from './win_world.ts';

export { at };
const ref = (kind: string, key: string) => ({
  cartridge_id: 'ranged_sampler',
  cartridge_version: '0.0.1',
  kind,
  key,
});
const apply = (key: string) => ({ op: 'status.apply', status: ref('status', key) });

/** That cartridge, changed by `change`, loaded again. */
export const movesCartridge = (change: (c: any) => void = () => {}) =>
  winCartridge((c) => {
    delete c.world.combat.initiative;
    c.world.combat.queue = 3;
    c.items[`${at}:item/bow`].weapon.attack.attacks = 3;
    const wolf = c.npcs[`${at}:npc/wolf`];
    Object.assign(wolf.attack, { chance: 100, kind: 'physical' });
    wolf.hp.maximum = wolf.hp.start = 60;
    const held = c.statuses[`${at}:status/held`];
    const status = (key: string, rest: object) =>
      (c.statuses[`${at}:status/${key}`] = { ...held, key, ...rest });
    status('guarded', { duration: 149, tick_every: 148, resistances: { physical: 100 } });
    delete c.statuses[`${at}:status/guarded`].blocks;
    const narration = {
      ...held.narration,
      applied: 'trip.on',
      observed: 'trip.on',
      skipped: 'trip.skipped',
    };
    status('tripped', { duration: 149, tick_every: 148, narration });
    for (const k of ['trip.on', 'trip.skipped']) c.text[k] = `${k}.`;
    status('reeling', { duration: 200 });
    const move = (key: string, target: object, steps: object[], rest: object = {}) => {
      const said = `move.${key}`;
      for (const k of [said, `${said}.no`]) c.text[k] = `${k}.`;
      c.scripted_actions[`${at}:action/${key}`] = {
        ...c.scripted_actions[`${at}:action/hold`],
        key,
        aliases: [key],
        reason: `${said}.no`,
        target: { kind: 'move', ...target },
        outcomes: { success: { steps, narration: { actor: said } } },
        ...rest,
      };
    };
    const strike = { attacks: 1, chance: 0, damage: 1 };
    move('blow', { strike }, [], {
      cooldown: 300,
      costs: [{ resource: ref('resource', 'arrows'), amount: 1 }],
    });
    move('guard', {}, [apply('guarded')]);
    move('trip', { at: 'foe' }, [apply('tripped')]);
    move('reel', {}, [apply('reeling')]);
    move('gamble', { strike }, [], {
      check: {
        key: 'gamble',
        kind: 'threshold',
        resource: ref('resource', 'hp'),
        difficulty: 1000,
      },
    });
    const { success } = c.scripted_actions[`${at}:action/gamble`].outcomes;
    const failure = { steps: [apply('guarded')], narration: { actor: 'move.gamble.no' } };
    c.scripted_actions[`${at}:action/gamble`].outcomes = { success, failure };
    change(c);
  });
