import { describe, expect, it } from 'vitest';
import { arenaMood, BOSS_DEPTH, moodTier } from '@/core/arenaMood';

const DEPTHS = [0, 1, 2, 3, 4, 5, BOSS_DEPTH];

describe('arena mood by depth', () => {
  it('walks from guard rooms to the throne room as the chapter goes deeper', () => {
    expect(DEPTHS.map(moodTier)).toEqual(['guard', 'guard', 'dungeon', 'dungeon', 'catacomb', 'catacomb', 'throne']);
  });

  it('never gets lighter on the way down', () => {
    const darkness = DEPTHS.map((d) => arenaMood(d).ambientDarkness);
    const roomLight = DEPTHS.map((d) => arenaMood(d).roomLight);
    for (let i = 1; i < DEPTHS.length; i++) {
      expect(darkness[i]).toBeGreaterThanOrEqual(darkness[i - 1]);
      expect(roomLight[i]).toBeLessThanOrEqual(roomLight[i - 1]);
    }
  });

  it('keeps the room readable even in the boss room', () => {
    expect(arenaMood(BOSS_DEPTH).ambientDarkness).toBeLessThan(0.75);
  });

  it('marks the boss room with ember braziers and a carpet', () => {
    const throne = arenaMood(BOSS_DEPTH);
    expect(throne.torchFixture).toBe('braseiro');
    expect(throne.lightTone).toBe('ember');
    expect(throne.carpet).toBe(true);
    expect(arenaMood(5).carpet).toBe(false);
  });
});
