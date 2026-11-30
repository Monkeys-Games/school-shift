import { describe, expect, it } from 'vitest';
import { AURA_OUTLINE_OFFSETS, auraTagAt, fallbackRingSize, markerOffsets, outlineDepth, shapePolygon } from '@/core/enemyAura';
import { depthForFeet } from '@/core/depthSort';

describe('enemy buff aura', () => {
  it('has no aura colour while the villain has no buff', () => {
    expect(auraTagAt([], 5000)).toBeNull();
  });

  it('keeps the only tag colour all the time', () => {
    expect(auraTagAt(['bravura'], 0)).toBe('bravura');
    expect(auraTagAt(['bravura'], 99999)).toBe('bravura');
  });

  it('cycles through every active tag colour at a steady pace', () => {
    const tags = ['bravura', 'caos'] as const;
    expect(auraTagAt(tags, 0, 900)).toBe('bravura');
    expect(auraTagAt(tags, 899, 900)).toBe('bravura');
    expect(auraTagAt(tags, 900, 900)).toBe('caos');
    expect(auraTagAt(tags, 1800, 900)).toBe('bravura');
  });

  it('outlines one pixel around the sprite on the four sides', () => {
    expect(AURA_OUTLINE_OFFSETS).toHaveLength(4);
    for (const o of AURA_OUTLINE_OFFSETS) expect(Math.abs(o.x) + Math.abs(o.y)).toBe(1);
  });

  it('draws the outline right behind its enemy, never behind the enemy below it', () => {
    const own = depthForFeet(100);
    const below = depthForFeet(99);
    expect(outlineDepth(own)).toBeLessThan(own);
    expect(outlineDepth(own)).toBeGreaterThan(below);
  });

  it('centres the tag shape markers over the head', () => {
    expect(markerOffsets(1, 6)).toEqual([0]);
    expect(markerOffsets(2, 6)).toEqual([-3, 3]);
    expect(markerOffsets(3, 6)).toEqual([-6, 0, 6]);
  });

  it('gives each tag its own shape so colour is not the only cue', () => {
    expect(shapePolygon('triangulo', 0, 0, 2)).toHaveLength(3);
    expect(shapePolygon('quadrado', 0, 0, 2)).toHaveLength(4);
    expect(shapePolygon('losango', 0, 0, 2)?.[0]).toEqual({ x: 0, y: -2 });
    expect(shapePolygon('circulo', 0, 0, 2)).toBeNull();
    expect(shapePolygon('xis', 0, 0, 2)).toBeNull();
  });

  it('sizes the no-WebGL ring from the hitbox, flat on the floor', () => {
    expect(fallbackRingSize(6, 0)).toEqual({ width: 18, height: 9 });
  });

  it('opens each extra tag ring a little wider than the previous one', () => {
    expect(fallbackRingSize(6, 1)).toEqual({ width: 22, height: 11 });
    expect(fallbackRingSize(6, 2)).toEqual({ width: 26, height: 13 });
  });
});
