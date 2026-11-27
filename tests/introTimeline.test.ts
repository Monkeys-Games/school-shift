import { describe, expect, it } from 'vitest';
import { INTRO_TIMING, chalkLineProgress, introStage, isIntroFinished } from '@/core/introTimeline';

const boardStart = INTRO_TIMING.splashMs;
const introEnd = INTRO_TIMING.splashMs + INTRO_TIMING.boardMs;

describe('introStage', () => {
  it('opens with the studio splash', () => {
    expect(introStage(0)).toBe('splash');
  });

  it('moves to the chalkboard after the splash', () => {
    expect(introStage(boardStart)).toBe('board');
  });
});

describe('chalkLineProgress', () => {
  it('stays empty during the splash', () => {
    expect(chalkLineProgress(boardStart / 2, 1)).toBe(0);
  });

  it('draws the line over the board time when loading is already done', () => {
    expect(chalkLineProgress(boardStart + INTRO_TIMING.boardMs / 2, 1)).toBeCloseTo(0.5);
  });

  it('never runs ahead of the real loading', () => {
    expect(chalkLineProgress(introEnd, 0.3)).toBe(0.3);
  });

  it('completes when both time and loading are done', () => {
    expect(chalkLineProgress(introEnd + 500, 1)).toBe(1);
  });
});

describe('isIntroFinished', () => {
  it('waits for the minimum time even if loading is done', () => {
    expect(isIntroFinished(introEnd - 1, true)).toBe(false);
  });

  it('waits for loading even after the minimum time', () => {
    expect(isIntroFinished(introEnd + 2000, false)).toBe(false);
  });

  it('ends once the time has passed and everything is loaded', () => {
    expect(isIntroFinished(introEnd, true)).toBe(true);
  });
});
