import type { Rect } from '@/core/hudLayout';

export const BOSS_BAR_FADED_ALPHA = 0.3;
const FULL_ALPHA = 1;
const FADE_MS = 150;

function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

export function bossBarTargetAlpha(bar: Rect, occupants: readonly Rect[]): number {
  return occupants.some((o) => overlaps(bar, o)) ? BOSS_BAR_FADED_ALPHA : FULL_ALPHA;
}

export function stepAlpha(current: number, target: number, deltaMs: number): number {
  const step = ((FULL_ALPHA - BOSS_BAR_FADED_ALPHA) * deltaMs) / FADE_MS;
  if (current < target) return Math.min(target, current + step);
  return Math.max(target, current - step);
}
