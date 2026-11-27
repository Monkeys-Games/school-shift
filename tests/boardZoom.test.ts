import { describe, expect, it } from 'vitest';
import { boardCameraAt, boardFillFactor } from '@/core/boardZoom';

const view = { width: 480, height: 270 };
const board = { x: 169, y: 8, width: 147, height: 81 };

describe('boardFillFactor', () => {
  it('zooms until the board touches the screen edges without cropping it', () => {
    const factor = boardFillFactor(board, view);
    expect(board.width * factor).toBeLessThanOrEqual(view.width + 1e-9);
    expect(board.height * factor).toBeLessThanOrEqual(view.height + 1e-9);
    expect(Math.max(board.width * factor, board.height * factor) / view.width).toBeGreaterThan(0.99);
  });
});

describe('boardCameraAt', () => {
  it('shows the whole classroom before the zoom starts', () => {
    expect(boardCameraAt(0, board, view)).toEqual({ zoomFactor: 1, centerX: 240, centerY: 135 });
  });

  it('frames the board when the zoom ends', () => {
    const frame = boardCameraAt(1, board, view);
    expect(frame.zoomFactor).toBeCloseTo(boardFillFactor(board, view));
    expect(frame.centerX).toBeCloseTo(242.5);
    expect(frame.centerY).toBeCloseTo(48.5);
  });

  it('moves halfway in the middle of the zoom', () => {
    const frame = boardCameraAt(0.5, board, view);
    expect(frame.centerX).toBeCloseTo((240 + 242.5) / 2);
    expect(frame.centerY).toBeCloseTo((135 + 48.5) / 2);
  });

  it('ignores progress outside the zoom', () => {
    expect(boardCameraAt(-1, board, view)).toEqual(boardCameraAt(0, board, view));
    expect(boardCameraAt(2, board, view)).toEqual(boardCameraAt(1, board, view));
  });
});
