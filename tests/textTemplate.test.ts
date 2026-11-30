import { describe, expect, it } from 'vitest';
import { fillTemplate } from '@/core/textTemplate';

describe('fillTemplate', () => {
  it('replaces every named placeholder', () => {
    expect(fillTemplate('Valeu, {x}. Senta aí, {y}.', { x: 'Kenji', y: 'Duda' })).toBe('Valeu, Kenji. Senta aí, Duda.');
  });

  it('writes decimal numbers the Brazilian way', () => {
    expect(fillTemplate('Regeneram {v}% do HP por segundo', { v: 1.5 })).toBe('Regeneram 1,5% do HP por segundo');
  });

  it('leaves unknown placeholders visible so missing data is easy to spot', () => {
    expect(fillTemplate('+{v}% de dano', {})).toBe('+{v}% de dano');
  });
});
