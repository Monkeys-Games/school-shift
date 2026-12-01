import type { Offset } from '@/core/enemyAura';
import { tr } from '@/core/i18n';

export const MORAL_BALLOON_ANIM = 'fx14_balao_moral';
export const MORAL_BALLOON_WIDTH = 160;
export const MORAL_BALLOON_HEIGHT = 32;
export const MORAL_BALLOON_TAIL = { width: 8, height: 6 } as const;
export const MORAL_BALLOON_TITLE = tr('MORAL DA HISTÓRIA:');
export const MORAL_BALLOON_SCRIBBLE_STEPS = 5;

export const MORAL_BALLOON_TIMING = {
  scribbleMs: 250,
  holdAfterWritingMs: 2200,
  fadeMs: 400,
} as const;

export interface MoralBalloonTimeline {
  writeAtMs: number;
  fadeAtMs: number;
  endAtMs: number;
}

export function moralBalloonArtScale(frameWidth: number): number {
  if (frameWidth <= 0) return 1;
  return MORAL_BALLOON_WIDTH / frameWidth;
}

export function moralQuote(nome: string): string {
  return `"${nome}"`;
}

export function moralBalloonTimeline(writingMs: number): MoralBalloonTimeline {
  const writeAtMs = MORAL_BALLOON_TIMING.scribbleMs;
  const fadeAtMs = writeAtMs + writingMs + MORAL_BALLOON_TIMING.holdAfterWritingMs;
  return { writeAtMs, fadeAtMs, endAtMs: fadeAtMs + MORAL_BALLOON_TIMING.fadeMs };
}

export function balloonOutline(width: number = MORAL_BALLOON_WIDTH, height: number = MORAL_BALLOON_HEIGHT): Offset[] {
  const halfW = width / 2;
  const halfH = height / 2;
  const corner = 3;
  const tailHalf = MORAL_BALLOON_TAIL.width / 2;
  return [
    { x: -halfW + corner, y: -halfH },
    { x: halfW - corner, y: -halfH },
    { x: halfW, y: -halfH + corner },
    { x: halfW, y: halfH - corner },
    { x: halfW - corner, y: halfH },
    { x: tailHalf, y: halfH },
    { x: 0, y: halfH + MORAL_BALLOON_TAIL.height },
    { x: -tailHalf, y: halfH },
    { x: -halfW + corner, y: halfH },
    { x: -halfW, y: halfH - corner },
    { x: -halfW, y: -halfH + corner },
    { x: -halfW + corner, y: -halfH },
  ];
}

export function partialPath(points: readonly Offset[], fraction: number): Offset[] {
  if (points.length < 2) return [...points];
  const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y));
  let left = lengths.reduce((a, b) => a + b, 0) * Math.min(1, Math.max(0, fraction));
  const out: Offset[] = [points[0]];
  for (let i = 0; i < lengths.length; i++) {
    const from = points[i];
    const to = points[i + 1];
    if (left >= lengths[i]) {
      out.push(to);
      left -= lengths[i];
      continue;
    }
    const t = lengths[i] === 0 ? 0 : left / lengths[i];
    if (t > 0) out.push({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
    break;
  }
  return out;
}

export function scribbleFraction(step: number, steps: number = MORAL_BALLOON_SCRIBBLE_STEPS): number {
  return Math.min(1, Math.max(0, step / steps));
}
