import { describe, expect, it } from 'vitest';
import {
  balloonOutline,
  MORAL_BALLOON_HEIGHT,
  MORAL_BALLOON_TAIL,
  MORAL_BALLOON_TIMING,
  MORAL_BALLOON_WIDTH,
  moralBalloonArtScale,
  moralBalloonTimeline,
  moralQuote,
  partialPath,
  scribbleFraction,
} from '@/core/moralBalloon';

describe('moral balloon', () => {
  it('shows the art at the 160 x 32 size whatever the art density', () => {
    expect(moralBalloonArtScale(160)).toBe(1);
    expect(moralBalloonArtScale(320)).toBe(0.5);
    expect(moralBalloonArtScale(0)).toBe(1);
  });

  it('quotes the moral name', () => {
    expect(moralQuote('A união faz a força')).toBe('"A união faz a força"');
  });

  it('writes after the scribble and fades only after the reading hold', () => {
    const t = moralBalloonTimeline(1000);
    expect(t.writeAtMs).toBe(MORAL_BALLOON_TIMING.scribbleMs);
    expect(t.fadeAtMs).toBe(MORAL_BALLOON_TIMING.scribbleMs + 1000 + MORAL_BALLOON_TIMING.holdAfterWritingMs);
    expect(t.endAtMs - t.fadeAtMs).toBe(MORAL_BALLOON_TIMING.fadeMs);
  });

  it('draws a closed balloon of the sheet size with a tail below', () => {
    const outline = balloonOutline();
    expect(outline[0]).toEqual(outline[outline.length - 1]);
    const xs = outline.map((p) => p.x);
    const ys = outline.map((p) => p.y);
    expect(Math.max(...xs) - Math.min(...xs)).toBe(MORAL_BALLOON_WIDTH);
    expect(Math.min(...ys)).toBe(-MORAL_BALLOON_HEIGHT / 2);
    expect(Math.max(...ys)).toBe(MORAL_BALLOON_HEIGHT / 2 + MORAL_BALLOON_TAIL.height);
  });

  it('traces the chalk line part by part', () => {
    const square = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ];
    expect(partialPath(square, 0)).toEqual([{ x: 0, y: 0 }]);
    expect(partialPath(square, 0.25)).toEqual([
      { x: 0, y: 0 },
      { x: 5, y: 0 },
    ]);
    expect(partialPath(square, 0.75)).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 5 },
    ]);
    expect(partialPath(square, 1)).toEqual(square);
  });

  it('splits the scribble in the five frames of the sheet', () => {
    expect(scribbleFraction(0)).toBe(0);
    expect(scribbleFraction(5)).toBe(1);
    expect(scribbleFraction(9)).toBe(1);
  });
});
