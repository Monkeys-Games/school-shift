import { describe, expect, it } from 'vitest';
import { depthForFeet, GROUND_SHADOW_DEPTH } from '@/core/depthSort';

const PROJECTILE_DEPTH = 7;
const HERO_LABEL_DEPTH = 11;
const ROOM_BOTTOM_PX = 17 * 16;

describe('depth sorting by feet', () => {
  it('draws whoever stands lower on screen in front', () => {
    expect(depthForFeet(120)).toBeGreaterThan(depthForFeet(80));
  });

  it('keeps every actor above the ground shadows', () => {
    expect(depthForFeet(-48)).toBeGreaterThan(GROUND_SHADOW_DEPTH);
  });

  it('keeps every actor in the room below projectiles and name labels', () => {
    expect(depthForFeet(ROOM_BOTTOM_PX + 32)).toBeLessThan(PROJECTILE_DEPTH);
    expect(depthForFeet(ROOM_BOTTOM_PX + 32)).toBeLessThan(HERO_LABEL_DEPTH);
  });
});
