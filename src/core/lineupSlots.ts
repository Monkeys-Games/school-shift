import type { HeroId } from '@/data/types';

export interface LineupSlot {
  x: number;
  onBoard: boolean;
}

export const BOARD_FIRST_X = 62;
export const BOARD_STEP = 46;
export const DESK_FIRST_X = 312;
export const DESK_STEP = 42;

export function desksFor(turma: readonly HeroId[], party: readonly HeroId[]): HeroId[] {
  return turma.filter((id) => !party.includes(id));
}

export function lineupSlots(turma: readonly HeroId[], party: readonly HeroId[]): Map<HeroId, LineupSlot> {
  const slots = new Map<HeroId, LineupSlot>();
  party.forEach((id, i) => slots.set(id, { x: BOARD_FIRST_X + i * BOARD_STEP, onBoard: true }));
  desksFor(turma, party).forEach((id, i) => slots.set(id, { x: DESK_FIRST_X + i * DESK_STEP, onBoard: false }));
  return slots;
}

export type SwapRole = 'joining' | 'leaving' | 'sliding';

export interface SwapTiming {
  delayMs: number;
  durationMs: number;
}

export const SWAP_WALK_SPEED = 240;
export const SWAP_MIN_MS = 300;
export const SWAP_MAX_MS = 900;
export const SWAP_JOIN_DELAY_MS = 160;

export function swapRole(from: LineupSlot, to: LineupSlot): SwapRole {
  if (from.onBoard === to.onBoard) return 'sliding';
  return to.onBoard ? 'joining' : 'leaving';
}

export function swapTiming(from: LineupSlot, to: LineupSlot): SwapTiming {
  const walkMs = (Math.abs(to.x - from.x) / SWAP_WALK_SPEED) * 1000;
  const durationMs = Math.min(SWAP_MAX_MS, Math.max(SWAP_MIN_MS, walkMs));
  return { delayMs: swapRole(from, to) === 'joining' ? SWAP_JOIN_DELAY_MS : 0, durationMs };
}
