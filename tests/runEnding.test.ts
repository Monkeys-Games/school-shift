import { describe, expect, it } from 'vitest';
import { endingFor, isFinalChapter } from '@/core/runEnding';
import { ENDINGS } from '@/data/content';

describe('endingFor', () => {
  it('shows Final A after beating the last boss', () => {
    expect(endingFor(true)).toBe('fimDaAula');
  });

  it('shows the defeat screen when the party falls', () => {
    expect(endingFor(false)).toBe('derrota');
  });

  it('has text for every ending it can choose', () => {
    for (const victory of [true, false]) expect(ENDINGS.some((e) => e.id === endingFor(victory))).toBe(true);
  });
});

describe('isFinalChapter', () => {
  it('treats chapter 3 as the last one', () => {
    expect(isFinalChapter(3)).toBe(true);
  });

  it('keeps going after chapters 1 and 2', () => {
    expect(isFinalChapter(1)).toBe(false);
    expect(isFinalChapter(2)).toBe(false);
  });
});
