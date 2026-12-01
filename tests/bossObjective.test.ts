import { describe, expect, it } from 'vitest';
import { setLocale } from '@/core/i18n';
import { bannersObjective } from '@/core/bossObjective';

describe('boss objective', () => {
  it('counts the banners already knocked down', () => {
    setLocale('pt');
    expect(bannersObjective(2, 2)).toBe('Derrube os estandartes: 0/2');
    expect(bannersObjective(1, 2)).toBe('Derrube os estandartes: 1/2');
  });
});
