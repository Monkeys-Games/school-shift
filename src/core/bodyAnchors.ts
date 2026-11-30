export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const HURTBOX = { width: 12, height: 26 } as const;
export const AIRBORNE_HEIGHT = 14;
export const MUZZLE = { side: 8, vertical: 12 } as const;

export function hurtboxFromFeet(feetX: number, feetY: number): Rect {
  return { x: feetX - HURTBOX.width / 2, y: feetY - HURTBOX.height, width: HURTBOX.width, height: HURTBOX.height };
}

export function enemyHurtbox(feetX: number, feetY: number, bodyWidth: number, bodyHeight: number): Rect {
  const width = Math.max(HURTBOX.width, bodyWidth);
  const height = Math.max(HURTBOX.height, bodyHeight);
  return { x: feetX - width / 2, y: feetY - height, width, height };
}

export function rectHitsCircle(rect: Rect, cx: number, cy: number, radius: number): boolean {
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  return (cx - nearestX) ** 2 + (cy - nearestY) ** 2 <= radius * radius;
}

export function muzzlePoint(x: number, y: number, dirX: number, dirY: number): { x: number; y: number } {
  const length = Math.hypot(dirX, dirY) || 1;
  return { x: x + (dirX / length) * MUZZLE.side, y: y + (dirY / length) * MUZZLE.vertical };
}

export function groundYOfAirborne(y: number): number {
  return y + AIRBORNE_HEIGHT;
}
