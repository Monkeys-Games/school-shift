import { describe, expect, it } from 'vitest';
import { cursorAt, dustCursors, revealedLength, revealedText, totalChars, writingDurationMs } from '@/core/chalkWriting';

describe('chalk writing', () => {
  const lines = ['Era uma vez', 'um reino'];

  it('writes nothing before it starts and stops at the full text', () => {
    expect(revealedLength(10, 0, 60)).toBe(0);
    expect(revealedLength(10, -50, 60)).toBe(0);
    expect(revealedLength(10, 100, 60)).toBe(6);
    expect(revealedLength(10, 5000, 60)).toBe(10);
  });

  it('takes as long as the text needs at the given pace', () => {
    expect(writingDurationMs(60, 60)).toBe(1000);
    expect(writingDurationMs(0, 60)).toBe(0);
  });

  it('counts the characters of every line without the line breaks', () => {
    expect(totalChars(lines)).toBe(19);
  });

  it('keeps the final layout while the text is being written, so centred text does not slide', () => {
    expect(revealedText(lines, 0)).toBe('           \n        ');
    expect(revealedText(lines, 3)).toBe('Era        \n        ');
    expect(revealedText(lines, 13)).toBe('Era uma vez\num      ');
    expect(revealedText(lines, 99)).toBe('Era uma vez\num reino');
  });

  it('puts the chalk tip right after the last written character', () => {
    expect(cursorAt(lines, 0)).toEqual({ line: 0, column: 0 });
    expect(cursorAt(lines, 11)).toEqual({ line: 0, column: 11 });
    expect(cursorAt(lines, 12)).toEqual({ line: 1, column: 1 });
    expect(cursorAt(lines, 99)).toEqual({ line: 1, column: 8 });
  });

  it('puffs chalk dust every few letters and never on a blank', () => {
    const puffs = dustCursors(['a b c d'], 0, 7, 3);
    expect(puffs).toEqual([
      { line: 0, column: 1 },
      { line: 0, column: 7 },
    ]);
  });

  it('only puffs dust for the letters written in this step', () => {
    expect(dustCursors(['abcdef'], 2, 4, 3)).toEqual([{ line: 0, column: 4 }]);
    expect(dustCursors(['abcdef'], 4, 4, 3)).toEqual([]);
  });
});
