import type { Tag, TagShape } from '@/config/constants';

export interface Offset {
  x: number;
  y: number;
}

export const AURA_OUTLINE_OFFSETS: readonly Offset[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export const AURA_COLOR_PERIOD_MS = 900;
export const AURA_OUTLINE_ALPHA = 0.9;
export const AURA_MARKER_HALF_SIZE = 2;
export const AURA_MARKER_SPACING = 6;
export const AURA_MARKER_GAP_ABOVE_HEAD = 8;

export const AURA_RING_FLOOR_LIFT = 1;

const OUTLINE_DEPTH_GAP = 0.0001;
const RING_GAP = 3;
const RING_STEP = 2;
const RING_FORESHORTENING = 0.5;

export interface RingSize {
  width: number;
  height: number;
}

export function fallbackRingSize(hitRadius: number, index: number): RingSize {
  const radius = hitRadius + RING_GAP + index * RING_STEP;
  return { width: radius * 2, height: radius * 2 * RING_FORESHORTENING };
}

export function auraTagAt(tags: readonly Tag[], nowMs: number, periodMs: number = AURA_COLOR_PERIOD_MS): Tag | null {
  if (tags.length === 0) return null;
  const step = Math.floor(Math.max(0, nowMs) / periodMs);
  return tags[step % tags.length];
}

export function markerOffsets(count: number, spacing: number = AURA_MARKER_SPACING): number[] {
  const start = (-(count - 1) * spacing) / 2;
  return Array.from({ length: count }, (_, i) => start + i * spacing);
}

export function outlineDepth(actorDepth: number): number {
  return actorDepth - OUTLINE_DEPTH_GAP;
}

export function shapePolygon(shape: TagShape, cx: number, cy: number, half: number): Offset[] | null {
  switch (shape) {
    case 'triangulo':
      return [
        { x: cx, y: cy - half },
        { x: cx + half, y: cy + half },
        { x: cx - half, y: cy + half },
      ];
    case 'quadrado':
      return [
        { x: cx - half, y: cy - half },
        { x: cx + half, y: cy - half },
        { x: cx + half, y: cy + half },
        { x: cx - half, y: cy + half },
      ];
    case 'losango':
      return [
        { x: cx, y: cy - half },
        { x: cx + half, y: cy },
        { x: cx, y: cy + half },
        { x: cx - half, y: cy },
      ];
    default:
      return null;
  }
}
