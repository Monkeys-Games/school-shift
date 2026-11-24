import { describe, expect, it } from 'vitest';
import { synergyChimeNotes } from '@/core/synergyChime';
import { isWildcardExtra, isWildcardPair, SYNERGY_IDS } from '@/systems/SynergySystem';
import { SYNERGY_CATALOG } from './synergyHarness';

describe('synergy catalog (GDD 5.3)', () => {
  it('has 8 pairs, 5 trios, 2 named quartets and 2 wildcard extras', () => {
    const count = (level: string) => SYNERGY_CATALOG.filter((synergy) => synergy.nivel === level).length;
    expect(SYNERGY_CATALOG).toHaveLength(17);
    expect(count('par')).toBe(8);
    expect(count('trio')).toBe(5);
    expect(count('quarteto')).toBe(4);
    expect(SYNERGY_CATALOG.filter(isWildcardPair).map((synergy) => synergy.id)).toEqual([SYNERGY_IDS.reinforcement, SYNERGY_IDS.tempo]);
    expect(SYNERGY_CATALOG.filter(isWildcardExtra).map((synergy) => synergy.id)).toEqual([SYNERGY_IDS.totalReinforcement, SYNERGY_IDS.totalTempo]);
  });

  it('every id in SYNERGY_IDS exists in the data', () => {
    for (const id of Object.values(SYNERGY_IDS)) expect(SYNERGY_CATALOG.some((synergy) => synergy.id === id)).toBe(true);
  });

  it('the chime grows with the synergy level', () => {
    expect(synergyChimeNotes('par').length).toBeLessThan(synergyChimeNotes('trio').length);
    expect(synergyChimeNotes('trio').length).toBeLessThan(synergyChimeNotes('quarteto').length);
  });
});
