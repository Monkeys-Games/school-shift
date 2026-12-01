import { describe, expect, it } from 'vitest';
import { locateKeyword } from '@/core/keywordLine';

describe('locateKeyword', () => {
  it('finds the line and the text before the keyword', () => {
    const lines = ['…a fome falou mais alto! Kenji e Duda,', 'vocês trocaram as taças antes do brinde.'];
    expect(locateKeyword(lines, 'trocaram as taças')).toEqual([{ line: 1, before: 'vocês ', text: 'trocaram as taças' }]);
  });

  it('marks one piece per line when the keyword breaks between lines', () => {
    const lines = ['…you jumped off the bike. And jumped again,', 'and again.'];
    expect(locateKeyword(lines, 'again, and again')).toEqual([
      { line: 0, before: '…you jumped off the bike. And jumped ', text: 'again,' },
      { line: 1, before: '', text: 'and again' },
    ]);
  });

  it('ignores the trailing space the wrap leaves at the end of a line', () => {
    expect(locateKeyword(['descobrir o ', 'segredo agora'], 'descobrir o segredo')).toEqual([
      { line: 0, before: '', text: 'descobrir o' },
      { line: 1, before: '', text: 'segredo' },
    ]);
  });

  it('finds nothing for a missing or empty keyword', () => {
    expect(locateKeyword(['qualquer coisa'], 'outra')).toEqual([]);
    expect(locateKeyword(['qualquer coisa'], '')).toEqual([]);
  });
});
