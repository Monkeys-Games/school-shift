import { describe, expect, it } from 'vitest';
import ponte from '@/data/scenes/passado_ponte.json';
import { Rng } from '@/core/Rng';
import type { HeroId, NarrativeScene } from '@/data/types';
import { NarrationSystem } from '@/systems/NarrationSystem';
import { SYNERGY_IDS, partyHasPair, possibleSynergyCount, teamComboWeight } from '@/systems/SynergySystem';
import { heroDef, makeRun } from './helpers';
import { SYNERGY_CATALOG, synergyHarness } from './synergyHarness';

const CATALOG = SYNERGY_CATALOG;
const setup = synergyHarness;

describe('SynergySystem pairs (GDD 3.3.5)', () => {
  it('fires Gelo Quebrado when Livia swaps to Duda within 2 s of her Entry', () => {
    const { swapTo, fired } = setup();
    swapTo('livia', 0);
    swapTo('duda', 1500);
    expect(fired()).toEqual([SYNERGY_IDS.brokenIce]);
  });

  it('reports the level and the heroes of the pair', () => {
    const { swapTo, bus } = setup();
    const payloads: unknown[] = [];
    bus.on('party:synergy', (payload) => payloads.push(payload));
    swapTo('livia', 0);
    swapTo('duda', 1000);
    expect(payloads).toEqual([{ id: SYNERGY_IDS.brokenIce, level: 'par', heroes: ['livia', 'duda'] }]);
  });

  it('does not fire when the outgoing hero acted more than 2 s before the swap', () => {
    const { swapTo, fired } = setup();
    swapTo('livia', 0);
    swapTo('duda', 2500);
    expect(fired()).toEqual([]);
  });

  it('accepts a Skill used after entering when the Entry is on cooldown', () => {
    const { swapTo, useSkill, fired } = setup();
    swapTo('livia', 0);
    swapTo('cida', 3000);
    swapTo('livia', 4000);
    useSkill(4500);
    swapTo('duda', 5000);
    expect(fired()).toEqual([SYNERGY_IDS.brokenIce]);
  });

  it('ignores a Skill used before the hero last entered', () => {
    const { swapTo, useSkill, fired } = setup();
    swapTo('livia', 0);
    useSkill(100);
    swapTo('cida', 3000);
    swapTo('livia', 4000);
    swapTo('duda', 5000);
    expect(fired()).toEqual([]);
  });

  it('respects the order of the pair', () => {
    const { swapTo, fired } = setup();
    swapTo('duda', 0);
    swapTo('livia', 1000);
    expect(fired()).toEqual([]);
  });

  it('chains consecutive pairs while each swap stays inside the window', () => {
    const { swapTo, fired } = setup();
    swapTo('livia', 0);
    swapTo('duda', 1000);
    swapTo('cida', 2000);
    swapTo('kenji', 3000);
    const pairs = fired().filter((id) => CATALOG.find((synergy) => synergy.id === id)?.nivel === 'par');
    expect(pairs).toEqual([SYNERGY_IDS.brokenIce, SYNERGY_IDS.cover, SYNERGY_IDS.markedTarget]);
  });

  it('keeps each synergy on a 4 s cooldown', () => {
    const { swapTo, useSkill, fired } = setup();
    swapTo('livia', 0);
    swapTo('duda', 1000);
    swapTo('livia', 2500);
    useSkill(3000);
    swapTo('duda', 3500);
    expect(fired()).toEqual([SYNERGY_IDS.brokenIce]);
    swapTo('livia', 5000);
    useSkill(5100);
    swapTo('duda', 6000);
    expect(fired()).toEqual([SYNERGY_IDS.brokenIce, SYNERGY_IDS.brokenIce]);
  });

  it('resets the chain on a forced swap', () => {
    const { run, party, swapTo, clock, fired } = setup();
    swapTo('livia', 0);
    run.heroes.livia.hp = 1;
    clock.now = 500;
    party.damageActive(10, 500);
    expect(run.party[run.ativo]).toBe('duda');
    expect(fired()).toEqual([]);
  });

  it('resets the chain when the party goes to the Present', () => {
    const { bus, swapTo, fired } = setup();
    swapTo('livia', 0);
    bus.emit('time:freezeStart');
    swapTo('duda', 1000);
    expect(fired()).toEqual([]);
  });
});

describe('SynergySystem wildcards (GDD 5.3)', () => {
  it('Bene and Rafa form a pair with any hero', () => {
    const { swapTo, fired } = setup(['cida', 'bene', 'rafa', 'tati']);
    swapTo('bene', 0);
    swapTo('tati', 1000);
    swapTo('rafa', 5000);
    swapTo('cida', 6000);
    expect(fired()).toEqual([SYNERGY_IDS.reinforcement, SYNERGY_IDS.tempo]);
  });

  it('a swap through a wildcard does not break the named pair', () => {
    const { swapTo, fired } = setup(['cida', 'livia', 'bene', 'duda']);
    swapTo('livia', 0);
    swapTo('bene', 1000);
    swapTo('duda', 2000);
    expect(fired()).toEqual([SYNERGY_IDS.reinforcement, SYNERGY_IDS.brokenIce]);
  });

  it('Bene then Rafa stacks both bonuses on the next hero', () => {
    const { swapTo, system, clock, fired } = setup(['cida', 'bene', 'rafa', 'kenji']);
    swapTo('bene', 0);
    swapTo('rafa', 1000);
    swapTo('kenji', 2000);
    expect(fired()).toEqual([SYNERGY_IDS.reinforcement, SYNERGY_IDS.tempo]);
    expect(system.isActive(SYNERGY_IDS.reinforcement, clock.now)).toBe(true);
    expect(system.bonusOwner(SYNERGY_IDS.reinforcement)).toBe('kenji');
    expect(system.attackSpeedMultiplier(clock.now, 'kenji')).toBeCloseTo(1.25);
    expect(system.beginSkill(clock.now, 'kenji')).toBe(true);
  });

  it('Reinforcement belongs to the hero who entered, not to whoever swaps in later', () => {
    const { swapTo, system, clock } = setup(['cida', 'bene', 'kenji', 'duda']);
    swapTo('bene', 0);
    swapTo('kenji', 1000);
    swapTo('cida', 2000);
    expect(system.beginSkill(clock.now, 'cida')).toBe(false);
    expect(system.beginSkill(clock.now, 'kenji')).toBe(true);
  });

  it('Compasso speeds up only the hero who entered', () => {
    const { swapTo, system, clock } = setup(['cida', 'rafa', 'kenji', 'duda']);
    swapTo('rafa', 0);
    swapTo('cida', 1000);
    expect(system.attackSpeedMultiplier(clock.now, 'cida')).toBeCloseTo(1.25);
    swapTo('kenji', 2000);
    expect(system.attackSpeedMultiplier(clock.now, 'kenji')).toBe(1);
  });

  it('the boosted Skill window ends when the hero swaps out, so the next Entry is not boosted', () => {
    const { swapTo, system, clock } = setup(['cida', 'bene', 'kenji', 'duda']);
    swapTo('bene', 0);
    swapTo('kenji', 1000);
    system.beginSkill(1100, 'kenji');
    swapTo('duda', 1900);
    swapTo('kenji', 2700);
    expect(system.skillDamageMultiplier(clock.now, 'kenji')).toBe(1);
  });

  it('Reinforcement boosts the next Skill once', () => {
    const { swapTo, system } = setup(['cida', 'bene', 'kenji', 'duda']);
    swapTo('bene', 0);
    swapTo('kenji', 1000);
    expect(system.beginSkill(1500, 'kenji')).toBe(true);
    expect(system.skillDamageMultiplier(1600, 'kenji')).toBeCloseTo(1.3);
    expect(system.beginSkill(1700, 'kenji')).toBe(false);
    expect(system.skillDamageMultiplier(4600, 'kenji')).toBe(1);
  });

  it('Reinforcement only boosts the hero who cast the Skill, not the next Entry', () => {
    const { swapTo, system } = setup(['cida', 'bene', 'kenji', 'duda']);
    swapTo('bene', 0);
    swapTo('kenji', 1000);
    system.beginSkill(1500, 'kenji');
    expect(system.skillDamageMultiplier(2600, 'duda')).toBe(1);
  });

  it('a failed Skill gives the Reinforcement back with its remaining time', () => {
    const { swapTo, system } = setup(['cida', 'bene', 'kenji', 'duda']);
    swapTo('bene', 0);
    swapTo('kenji', 1000);
    const reinforced = system.beginSkill(5000, 'kenji');
    system.refundSkill(reinforced);
    expect(system.skillDamageMultiplier(5100, 'kenji')).toBe(1);
    expect(system.isReinforced('kenji', 6900)).toBe(true);
    expect(system.isReinforced('kenji', 7100)).toBe(false);
  });

  it('Reinforcement expires after 6 s without a Skill', () => {
    const { swapTo, system } = setup(['cida', 'bene', 'kenji', 'duda']);
    swapTo('bene', 0);
    swapTo('kenji', 1000);
    expect(system.beginSkill(7500, 'kenji')).toBe(false);
  });
});

describe('partyHasPair', () => {
  it('is true when two heroes form a named pair or a wildcard is present', () => {
    expect(partyHasPair(['cida', 'kenji', 'tati'], CATALOG)).toBe(true);
    expect(partyHasPair(['cida', 'livia', 'rafa'], CATALOG)).toBe(true);
  });

  it('is false when no pair is possible', () => {
    expect(partyHasPair(['cida', 'livia', 'tati'], CATALOG)).toBe(false);
  });
});

describe('NarrationSystem pair guarantee (GDD 5.3)', () => {
  it('discards duos that would leave the party without a pair', () => {
    const run = makeRun();
    run.era = 'PASSADO';
    const requiresBene = (party: readonly HeroId[]) => party.includes('bene');
    const scene = new NarrationSystem([ponte] as NarrativeScene[], heroDef, requiresBene).build(run, new Rng('N').stream('narracao'));
    for (const option of scene.opcoes) expect(option.lineup.kind === 'pair' && option.lineup.pair).toContain('bene');
  });

  it('keeps every duo when none of them would keep a pair', () => {
    const run = makeRun();
    run.era = 'PASSADO';
    const scene = new NarrationSystem([ponte] as NarrativeScene[], heroDef, () => false).build(run, new Rng('N').stream('narracao'));
    expect(scene.opcoes).toHaveLength(3);
  });
});

describe('combo weight of a team (opening draw)', () => {
  it('counts every pair, trio and quartet the team can chain', () => {
    expect(possibleSynergyCount(['cida', 'kenji', 'livia', 'duda'], CATALOG)).toBe(9);
    expect(possibleSynergyCount(['bene', 'rafa', 'tati', 'jonas'], CATALOG)).toBe(5);
  });

  it('weighs a team by its combos on top of a base weight', () => {
    expect(teamComboWeight(['cida', 'kenji', 'livia', 'duda'], CATALOG)).toBe(10);
    expect(teamComboWeight(['bene', 'rafa', 'tati', 'jonas'], CATALOG)).toBe(6);
  });

  it('gives no weight to a team without any pair (GDD 5.3)', () => {
    expect(teamComboWeight(['cida', 'livia', 'tati'], CATALOG)).toBe(0);
  });
});
