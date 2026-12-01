import { describe, expect, it } from 'vitest';
import { locateKeyword } from '@/core/keywordLine';
import { lineupChange } from '@/systems/lineupPreview';
import { makeRun } from './helpers';

describe('locateKeyword', () => {
  it('finds the line and the text before the keyword', () => {
    const lines = ['…a fome falou mais alto! Kenji e Duda,', 'vocês trocaram as taças antes do brinde.'];
    expect(locateKeyword(lines, 'trocaram as taças')).toEqual({ line: 1, before: 'vocês ' });
  });

  it('gives up when the keyword is split between lines', () => {
    expect(locateKeyword(['descobrir o', 'segredo'], 'descobrir o segredo')).toBeNull();
  });

  it('ignores an empty keyword', () => {
    expect(locateKeyword(['qualquer coisa'], '')).toBeNull();
  });
});

describe('lineupChange', () => {
  it('changes nobody when the class stays the same', () => {
    expect(lineupChange(makeRun(), { kind: 'keep' }, false)).toEqual({ entering: [], leaving: [] });
  });

  it('lists who joins and who leaves for a new team', () => {
    const change = lineupChange(makeRun(), { kind: 'team', team: ['cida', 'kenji', 'livia', 'rafa'] }, false);
    expect(change).toEqual({ entering: ['rafa'], leaving: ['duda'] });
  });

  it('brings the called pair in and sends two students back to their desks', () => {
    const change = lineupChange(makeRun(), { kind: 'pair', pair: ['bene', 'tati'] }, false);
    expect(change.entering).toEqual(['bene', 'tati']);
    expect(change.leaving).toHaveLength(2);
    expect(change.leaving).not.toContain('bene');
  });

  it('sends the whole fallen party back when the bell saves them', () => {
    const change = lineupChange(makeRun(), { kind: 'pair', pair: ['bene', 'tati'] }, true);
    expect(change.leaving).toEqual(['cida', 'kenji', 'livia', 'duda']);
  });
});
