import { describe, expect, it } from 'vitest';
import type { HeroId } from '@/data/types';
import { SYNERGY_IDS } from '@/systems/SynergySystem';
import { synergyHarness } from './synergyHarness';

const TUTORIAL_CHAIN: HeroId[] = ['livia', 'duda', 'cida', 'kenji'];

describe('SynergySystem trios (GDD 5.3)', () => {
  it.each([
    ['Muralha de Gelo', ['cida', 'kenji', 'livia', 'duda'], ['livia', 'duda', 'cida'], SYNERGY_IDS.iceWall],
    ['Cerco Fechado', ['cida', 'kenji', 'livia', 'duda'], ['duda', 'cida', 'kenji'], SYNERGY_IDS.closedSiege],
    ['Zona de Abate', ['duda', 'kenji', 'livia', 'cida'], ['cida', 'kenji', 'livia'], SYNERGY_IDS.killZone],
    ['Estilhaço', ['cida', 'kenji', 'livia', 'duda'], ['kenji', 'livia', 'duda'], SYNERGY_IDS.shatter],
    ['Linha de Montagem', ['cida', 'tati', 'jonas', 'kenji'], ['tati', 'jonas', 'kenji'], SYNERGY_IDS.assemblyLine],
  ] as [string, HeroId[], HeroId[], string][])('fires %s after its two pairs', (_name, party, order, trioId) => {
    const { swapInOrder, fired, system, clock } = synergyHarness(party);
    swapInOrder(order);
    expect(fired()).toHaveLength(3);
    expect(fired().at(-1)).toBe(trioId);
    expect(system.isActive(trioId, clock.now)).toBe(true);
  });

  it('reports the three heroes and the trio level', () => {
    const { swapInOrder, bus } = synergyHarness();
    const reports: string[] = [];
    bus.on('party:synergy', ({ level, heroes }) => reports.push(`${level}:${heroes.join('>')}`));
    swapInOrder(['livia', 'duda', 'cida']);
    expect(reports).toEqual(['par:livia>duda', 'par:duda>cida', 'trio:livia>duda>cida']);
  });

  it('does not fire the trio when the same three heroes swap in another order', () => {
    const { swapInOrder, fired } = synergyHarness();
    swapInOrder(['cida', 'duda', 'livia']);
    expect(fired()).not.toContain(SYNERGY_IDS.iceWall);
  });

  it('breaks the chain when a swap comes more than 2 s after the previous one', () => {
    const { swapTo, useSkill, fired } = synergyHarness();
    swapTo('livia', 0);
    swapTo('duda', 1000);
    useSkill(2800);
    swapTo('cida', 3500);
    expect(fired()).toEqual([SYNERGY_IDS.brokenIce, SYNERGY_IDS.cover]);
  });

  it('breaks the chain when the outgoing hero did not act after entering', () => {
    const { run, swapTo, fired } = synergyHarness();
    swapTo('livia', 0);
    run.heroes.duda.entradaProntaEm = Number.POSITIVE_INFINITY;
    swapTo('duda', 1000);
    swapTo('cida', 2000);
    expect(fired()).toEqual([SYNERGY_IDS.brokenIce]);
  });

  it('a wildcard swap inside the chain does not break the trio', () => {
    const { swapInOrder, fired } = synergyHarness(['cida', 'livia', 'duda', 'bene']);
    swapInOrder(['livia', 'duda', 'bene', 'cida']);
    expect(fired()).toContain(SYNERGY_IDS.iceWall);
  });

  it('keeps the trio on its own 4 s cooldown', () => {
    const { swapInOrder, fired } = synergyHarness();
    swapInOrder(['livia', 'duda', 'cida']);
    swapInOrder(['kenji', 'livia', 'duda', 'cida'], 2500, 500);
    expect(fired().filter((id) => id === SYNERGY_IDS.iceWall)).toHaveLength(1);
  });
});

describe('SynergySystem quartets (GDD 5.3)', () => {
  it('the tutorial party fires Ciclo Completo after every pair and trio, in order', () => {
    const { swapInOrder, fired } = synergyHarness();
    swapInOrder(TUTORIAL_CHAIN);
    expect(fired()).toEqual([
      SYNERGY_IDS.brokenIce,
      SYNERGY_IDS.cover,
      SYNERGY_IDS.iceWall,
      SYNERGY_IDS.markedTarget,
      SYNERGY_IDS.closedSiege,
      SYNERGY_IDS.fullCycle,
    ]);
  });

  it('reports the quartet with its four heroes', () => {
    const { swapInOrder, bus } = synergyHarness();
    const quartets: unknown[] = [];
    bus.on('party:synergy', (payload) => payload.level === 'quarteto' && quartets.push(payload));
    swapInOrder(TUTORIAL_CHAIN);
    expect(quartets).toEqual([{ id: SYNERGY_IDS.fullCycle, level: 'quarteto', heroes: TUTORIAL_CHAIN }]);
  });

  it('the plain Right Shift cycle of the tutorial party also reaches Ciclo Completo', () => {
    const { run, party, clock, fired } = synergyHarness();
    [0, 1000, 2000, 3000, 4000].forEach((at) => {
      clock.now = at;
      party.swapNext(at);
    });
    expect(run.party[run.ativo]).toBe('kenji');
    expect(fired()).toContain(SYNERGY_IDS.shatter);
    expect(fired()).toContain(SYNERGY_IDS.fullCycle);
  });

  it('fires Reação em Cadeia after the pairs and the trio it contains', () => {
    const { swapInOrder, fired } = synergyHarness(['livia', 'tati', 'jonas', 'kenji']);
    swapInOrder(['tati', 'jonas', 'kenji', 'livia']);
    expect(fired()).toEqual([
      SYNERGY_IDS.ringCocktail,
      SYNERGY_IDS.stillTarget,
      SYNERGY_IDS.assemblyLine,
      SYNERGY_IDS.minefield,
      SYNERGY_IDS.chainReaction,
    ]);
  });

  it('Ciclo Completo waives the global swap cooldown for 6 s', () => {
    const { swapInOrder, system, clock } = synergyHarness();
    swapInOrder(TUTORIAL_CHAIN);
    const firedAt = clock.now;
    clock.now = firedAt + 500;
    expect(system.swapCooldownWaived()).toBe(true);
    clock.now = firedAt + 6000;
    expect(system.swapCooldownWaived()).toBe(false);
  });

  it('the swap that closes Ciclo Completo already skips the global cooldown', () => {
    const { swapInOrder, swapTo, denied, run } = synergyHarness();
    swapInOrder(TUTORIAL_CHAIN);
    expect(swapTo('livia', 3100)).toBe(true);
    expect(denied()).toEqual([]);
    expect(run.party[run.ativo]).toBe('livia');
  });

  it('a regular swap still pays the global cooldown', () => {
    const { swapTo, denied } = synergyHarness();
    swapTo('livia', 0);
    expect(swapTo('duda', 100)).toBe(false);
    expect(denied()).toEqual(['cooldown']);
  });

  it('each named synergy fires at most once per chain', () => {
    const { swapInOrder, fired } = synergyHarness();
    swapInOrder([...TUTORIAL_CHAIN, ...TUTORIAL_CHAIN], 0, 900);
    const counts = new Map<string, number>();
    for (const id of fired()) counts.set(id, (counts.get(id) ?? 0) + 1);
    expect([...counts.values()].every((count) => count === 1)).toBe(true);
  });
});

describe('SynergySystem wildcard extras (GDD 5.3)', () => {
  it('Bene in the chain turns a completed trio into Reforço Total', () => {
    const { swapInOrder, fired } = synergyHarness(['cida', 'livia', 'duda', 'bene']);
    swapInOrder(['livia', 'duda', 'bene', 'cida']);
    expect(fired()).toEqual([
      SYNERGY_IDS.brokenIce,
      SYNERGY_IDS.reinforcement,
      SYNERGY_IDS.cover,
      SYNERGY_IDS.iceWall,
      SYNERGY_IDS.totalReinforcement,
    ]);
  });

  it('Reforço Total reinforces every hero of the party and doubles the trio duration', () => {
    const { swapInOrder, system, run, clock } = synergyHarness(['cida', 'livia', 'duda', 'bene']);
    swapInOrder(['livia', 'duda', 'bene', 'cida']);
    for (const heroId of run.party) expect(system.isReinforced(heroId, clock.now)).toBe(true);
    const doubled = system.definition(SYNERGY_IDS.iceWall)!.duracaoMs * 2;
    expect(system.isActive(SYNERGY_IDS.iceWall, clock.now + doubled - 1)).toBe(true);
    expect(system.isActive(SYNERGY_IDS.iceWall, clock.now + doubled)).toBe(false);
  });

  it('Rafa in the chain turns a completed trio into Compasso Total', () => {
    const { swapInOrder, system, fired, clock } = synergyHarness(['rafa', 'tati', 'jonas', 'kenji']);
    swapInOrder(['tati', 'rafa', 'jonas', 'kenji']);
    expect(fired()).toContain(SYNERGY_IDS.assemblyLine);
    expect(fired().at(-1)).toBe(SYNERGY_IDS.totalTempo);
    expect(system.attackSpeedMultiplier(clock.now, 'tati')).toBeCloseTo(1.25);
    expect(system.rangeMultiplier(SYNERGY_IDS.assemblyLine, clock.now)).toBeCloseTo(1.5);
  });

  it('Compasso Total adds up with the Compasso of the hero who entered', () => {
    const { swapInOrder, system, clock } = synergyHarness(['cida', 'livia', 'duda', 'rafa']);
    swapInOrder(['livia', 'duda', 'rafa', 'cida']);
    expect(system.attackSpeedMultiplier(clock.now, 'cida')).toBeCloseTo(1.5);
    expect(system.attackSpeedMultiplier(clock.now, 'livia')).toBeCloseTo(1.25);
  });

  it('a trio completed without the wildcard in the chain fires no extra', () => {
    const { swapInOrder, fired } = synergyHarness(['cida', 'livia', 'duda', 'bene']);
    swapInOrder(['livia', 'duda', 'cida']);
    expect(fired()).not.toContain(SYNERGY_IDS.totalReinforcement);
  });

  it('two wildcards in the party leave no trio and fire no extra', () => {
    const { swapInOrder, fired } = synergyHarness(['bene', 'rafa', 'livia', 'duda']);
    swapInOrder(['livia', 'bene', 'rafa', 'duda']);
    expect(fired()).not.toContain(SYNERGY_IDS.totalReinforcement);
    expect(fired()).not.toContain(SYNERGY_IDS.totalTempo);
  });

  it('the trio boost is dropped when the trio fires again without a wildcard', () => {
    const { swapInOrder, system, clock } = synergyHarness(['rafa', 'tati', 'jonas', 'kenji']);
    swapInOrder(['tati', 'rafa', 'jonas', 'kenji']);
    swapInOrder(['tati', 'jonas', 'kenji'], 10000);
    expect(system.isActive(SYNERGY_IDS.assemblyLine, clock.now)).toBe(true);
    expect(system.rangeMultiplier(SYNERGY_IDS.assemblyLine, clock.now)).toBe(1);
  });
});
