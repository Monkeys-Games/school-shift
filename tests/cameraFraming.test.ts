import { describe, expect, it } from 'vitest';
import { cameraCenterY } from '@/core/displayLayout';

const ARENA = { top: -48, bottom: 272 };

function visible(viewHeight: number) {
  const center = cameraCenterY(viewHeight, ARENA);
  return { top: center - viewHeight / 2, bottom: center + viewHeight / 2 };
}

describe('world camera framing', () => {
  it('never crops the bottom wall of the room', () => {
    for (const view of [270, 289, 300]) expect(visible(view).bottom).toBeCloseTo(ARENA.bottom);
  });

  it('spends extra height on the raised back wall', () => {
    expect(visible(289).top).toBeLessThan(visible(270).top);
    expect(visible(289).top).toBeCloseTo(-17);
  });

  it('centers the whole arena when the window is tall enough', () => {
    const view = visible(400);
    expect(view.top).toBeLessThan(ARENA.top);
    expect(view.bottom).toBeGreaterThan(ARENA.bottom);
    expect(view.top - ARENA.top).toBeCloseTo(ARENA.bottom - view.bottom);
  });
});
