import { describe, expect, it } from 'vitest';
import { joinWithAnd, wonCardsLine } from '@/core/listLabel';

describe('joinWithAnd', () => {
  it('joins the last item with "e" and the rest with commas', () => {
    expect(joinWithAnd(['Ricochete', 'Mira Calibrada', 'Escudo de Giz'])).toBe('Ricochete, Mira Calibrada e Escudo de Giz');
  });

  it('keeps a single item as it is', () => {
    expect(joinWithAnd(['Paradoxo'])).toBe('Paradoxo');
  });

  it('returns an empty text for an empty list', () => {
    expect(joinWithAnd([])).toBe('');
  });
});

describe('wonCardsLine', () => {
  it('tells the class every card it won', () => {
    expect(wonCardsLine(['Pés Leves', '+20 Notas'], 'Vocês ganharam: {cartas}.')).toBe('Vocês ganharam: Pés Leves e +20 Notas.');
  });

  it('says nothing when no card was won', () => {
    expect(wonCardsLine([], 'Vocês ganharam: {cartas}.')).toBe('');
  });
});
