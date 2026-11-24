import { describe, expect, it } from 'vitest';
import { discoveryStars, recordSynergyDiscovery } from '@/core/synergyJournal';

describe('synergy discovery journal (GDD 8.2)', () => {
  it('gives 3, 5 and 10 stars for a pair, a trio and a quartet', () => {
    expect(discoveryStars('par')).toBe(3);
    expect(discoveryStars('trio')).toBe(5);
    expect(discoveryStars('quarteto')).toBe(10);
  });

  it('records a synergy the first time it fires and rewards it once', () => {
    const journal = { sinergias: [] as string[] };
    expect(recordSynergyDiscovery(journal, 'S14', 'quarteto')).toBe(10);
    expect(recordSynergyDiscovery(journal, 'S14', 'quarteto')).toBe(0);
    expect(journal.sinergias).toEqual(['S14']);
  });
});
