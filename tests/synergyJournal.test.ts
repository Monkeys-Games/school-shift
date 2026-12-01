import { describe, expect, it } from 'vitest';
import { discoveryStars, discoveryToastText, highestDiscoveryLevel, recordSynergyDiscovery } from '@/core/synergyJournal';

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

  it('names the synergy when a swap discovers only one', () => {
    expect(discoveryToastText([{ name: 'Gelo Quebrado', level: 'par', stars: 3 }])).toBe('Sinergia descoberta: Gelo Quebrado (+3 estrelas)');
  });

  it('says star in the singular when the discovery is worth one', () => {
    expect(discoveryToastText([{ name: 'Gelo Quebrado', level: 'par', stars: 1 }])).toBe('Sinergia descoberta: Gelo Quebrado (+1 estrela)');
  });

  it('sums every discovery of the same swap into one message in the color of the highest level', () => {
    const tutorialChain = [
      { name: 'Gelo Quebrado', level: 'par', stars: 3 },
      { name: 'Cobertura', level: 'par', stars: 3 },
      { name: 'Muralha de Gelo', level: 'trio', stars: 5 },
      { name: 'Alvo Marcado', level: 'par', stars: 3 },
      { name: 'Cerco Fechado', level: 'trio', stars: 5 },
      { name: 'Ciclo Completo', level: 'quarteto', stars: 10 },
    ] as const;
    expect(discoveryToastText(tutorialChain)).toBe('6 sinergias descobertas (+29 estrelas)');
    expect(highestDiscoveryLevel(tutorialChain)).toBe('quarteto');
    expect(highestDiscoveryLevel(tutorialChain.slice(0, 2))).toBe('par');
  });
});
