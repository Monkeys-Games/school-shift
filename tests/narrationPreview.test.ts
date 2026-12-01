import { describe, expect, it } from 'vitest';
import { lineupChange } from '@/systems/lineupPreview';
import { makeRun } from './helpers';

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
