import { groundYOfAirborne } from '@/core/bodyAnchors';

export const ACTOR_DEPTH_BASE = 5;
export const GROUND_SHADOW_DEPTH = ACTOR_DEPTH_BASE - 0.5;
const DEPTH_PER_PIXEL = 0.001;

export function depthForFeet(feetY: number): number {
  return ACTOR_DEPTH_BASE + feetY * DEPTH_PER_PIXEL;
}

export function depthForAirborne(y: number): number {
  return depthForFeet(groundYOfAirborne(y));
}
