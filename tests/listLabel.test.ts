import { describe, expect, it } from 'vitest';
import { joinWithAnd, lineupSummary, wonCardsLine } from '@/core/listLabel';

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

describe('lineupSummary', () => {
  const texts = {
    previaEntra: 'entra {nomes}',
    previaEntram: 'entram {nomes}',
    previaSai: 'sai {nomes}',
    previaSaem: 'saem {nomes}',
    previaMesmaTurma: 'a turma continua a mesma',
  };

  it('names who enters and who leaves the party', () => {
    expect(lineupSummary(['Jonas'], ['Kenji'], texts)).toBe('entra Jonas · sai Kenji');
  });

  it('uses the plural when more than one student moves', () => {
    expect(lineupSummary(['Tati', 'Jonas'], ['Dona Cida', 'Duda'], texts)).toBe('entram Tati e Jonas · saem Dona Cida e Duda');
  });

  it('says the party stays when nobody moves', () => {
    expect(lineupSummary([], [], texts)).toBe('a turma continua a mesma');
  });

  it('shows only the entering group when nobody leaves', () => {
    expect(lineupSummary(['Bené'], [], texts)).toBe('entra Bené');
  });
});
