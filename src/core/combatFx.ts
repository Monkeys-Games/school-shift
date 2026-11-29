import type { Era } from '@/config/constants';

export type FxEra = 'passado' | 'futuro';
export type ProjectileVisual = 'bolt' | 'orb' | 'soundWave';

export interface Placement {
  x: number;
  y: number;
  scale: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const POOF_ANIM = 'fx03_poof';
export const SMEAR_PREFIX = 'fx06';
export const SMEAR_ACTION = 'smear';

export const PROJECTILE_ART_SCALE = 0.75;

export function projectileArtScale(artScale = 1): number {
  return PROJECTILE_ART_SCALE * artScale;
}

const SMEAR_FRAME_PIXELS = 32;
const EXPLOSION_FRAME_PIXELS = 32;
const SMEAR_MAX_SCALE = 2;
const SMEAR_CENTER_FRACTION = 0.5;

const PROJECTILE_NAMES: Record<ProjectileVisual, Record<FxEra, string>> = {
  bolt: { passado: 'flecha', futuro: 'raio' },
  orb: { passado: 'orbe_runico', futuro: 'orbe_dados' },
  soundWave: { passado: 'onda_sonora', futuro: 'onda_sonora' },
};

export function fxEra(era: Era): FxEra {
  return era === 'FUTURO' ? 'futuro' : 'passado';
}

export function sparkAnim(era: Era): string {
  return `fx05_${fxEra(era)}_faiscas`;
}

export function explosionAnim(era: Era): string {
  return `fx08_${fxEra(era)}_explosao`;
}

export function projectileAnim(visual: ProjectileVisual, era: Era): string {
  const fx = fxEra(era);
  return `fx07_${fx}_${PROJECTILE_NAMES[visual][fx]}`;
}

export function smearPlacement(originX: number, originY: number, dirX: number, dirY: number, reach: number): Placement {
  const length = Math.hypot(dirX, dirY) || 1;
  const offset = reach * SMEAR_CENTER_FRACTION;
  const scale = Math.min(SMEAR_MAX_SCALE, pixelScale((reach * 2) / SMEAR_FRAME_PIXELS));
  return { x: originX + (dirX / length) * offset, y: originY + (dirY / length) * offset, scale };
}

export function pixelScale(raw: number): number {
  return Math.max(1, Math.round(raw));
}

export function explosionScale(radius: number): number {
  return pixelScale((radius * 2) / EXPLOSION_FRAME_PIXELS);
}

export function arrowHead(fromX: number, fromY: number, toX: number, toY: number, size: number): [Point, Point, Point] {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  const spread = Math.PI / 6;
  const back = (a: number): Point => ({ x: toX - Math.cos(a) * size, y: toY - Math.sin(a) * size });
  return [{ x: toX, y: toY }, back(angle - spread), back(angle + spread)];
}

export function lengthInsideBounds(x: number, y: number, dirX: number, dirY: number, bounds: Bounds, margin: number): number {
  const length = Math.hypot(dirX, dirY);
  if (length === 0) return 0;
  const reachX = axisReach(x, dirX / length, bounds.x + margin, bounds.x + bounds.width - margin);
  const reachY = axisReach(y, dirY / length, bounds.y + margin, bounds.y + bounds.height - margin);
  return Math.max(0, Math.min(reachX, reachY));
}

function axisReach(position: number, step: number, min: number, max: number): number {
  if (step > 0) return (max - position) / step;
  if (step < 0) return (min - position) / step;
  return Infinity;
}
