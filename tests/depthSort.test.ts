import { describe, expect, it } from 'vitest';
import { depthForBaseY, shade } from '@/core/depthSort';

const ROOM_HEIGHT_PX = 17 * 16;
const AURA_DEPTH = 4;
const PROJECTILE_DEPTH = 8;

describe('depth by feet', () => {
  it('draws whoever stands lower on the screen in front', () => {
    expect(depthForBaseY(120)).toBeGreaterThan(depthForBaseY(100));
  });

  it('puts a hero behind a pillar whose base is lower, and in front once past it', () => {
    const pillarBase = 96;
    expect(depthForBaseY(90)).toBeLessThan(depthForBaseY(pillarBase));
    expect(depthForBaseY(100)).toBeGreaterThan(depthForBaseY(pillarBase));
  });

  it('keeps every sorted sprite of the room above auras and below projectiles', () => {
    for (const y of [-20, 0, ROOM_HEIGHT_PX]) {
      expect(depthForBaseY(y)).toBeGreaterThan(AURA_DEPTH);
      expect(depthForBaseY(y)).toBeLessThan(PROJECTILE_DEPTH);
    }
  });
});

describe('shade', () => {
  it('darkens and lightens each channel', () => {
    expect(shade(0x808080, 0.5)).toBe(0x404040);
    expect(shade(0x406080, 1.5)).toBe(0x6090c0);
  });

  it('never overflows a channel', () => {
    expect(shade(0xf0f0f0, 2)).toBe(0xffffff);
  });
});
