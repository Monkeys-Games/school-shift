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

const OUTLINE_DEPTH_GAP = 0.0001;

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
