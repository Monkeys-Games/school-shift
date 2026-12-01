import { describe, expect, it } from 'vitest';
import { BOARD_FIRST_X, DESK_FIRST_X, desksFor, lineupSlots, SWAP_JOIN_DELAY_MS, SWAP_MAX_MS, SWAP_MIN_MS, swapRole, swapTiming } from '@/core/lineupSlots';
import type { HeroId } from '@/data/types';

const TURMA: HeroId[] = ['cida', 'kenji', 'livia', 'duda', 'bene', 'rafa', 'tati', 'jonas'];

describe('lineupSlots', () => {
  it('puts the party on the board and everyone else on the desks, in class order', () => {
    const slots = lineupSlots(TURMA, ['rafa', 'cida', 'kenji', 'tati']);
    expect(slots.get('rafa')).toEqual({ x: BOARD_FIRST_X, onBoard: true });
    expect(slots.get('livia')).toEqual({ x: DESK_FIRST_X, onBoard: false });
    expect(desksFor(TURMA, ['rafa', 'cida', 'kenji', 'tati'])).toEqual(['livia', 'duda', 'bene', 'jonas']);
  });

  it('gives every student exactly one slot', () => {
    const slots = lineupSlots(TURMA, ['cida', 'kenji', 'livia', 'duda']);
    expect(slots.size).toBe(TURMA.length);
    expect(new Set([...slots.values()].map((slot) => slot.x)).size).toBe(TURMA.length);
  });
});

describe('swapTiming', () => {
  const board = (x: number) => ({ x, onBoard: true });
  const desk = (x: number) => ({ x, onBoard: false });

  it('sends the leaving student first and the joining one a moment later', () => {
    expect(swapRole(board(62), desk(312))).toBe('leaving');
    expect(swapRole(desk(312), board(62))).toBe('joining');
    expect(swapTiming(board(62), desk(312)).delayMs).toBe(0);
    expect(swapTiming(desk(312), board(62)).delayMs).toBe(SWAP_JOIN_DELAY_MS);
  });

  it('walks farther students for longer, within a short window', () => {
    const short = swapTiming(board(62), board(108)).durationMs;
    const long = swapTiming(board(62), desk(438)).durationMs;
    expect(swapRole(board(62), board(108))).toBe('sliding');
    expect(short).toBeGreaterThanOrEqual(SWAP_MIN_MS);
    expect(long).toBeGreaterThan(short);
    expect(long).toBeLessThanOrEqual(SWAP_MAX_MS);
  });
});
