export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface CameraFrame {
  zoomFactor: number;
  centerX: number;
  centerY: number;
}

export function boardFillFactor(board: Rect, view: Size): number {
  return Math.min(view.width / board.width, view.height / board.height);
}

export function boardCameraAt(progress: number, board: Rect, view: Size): CameraFrame {
  const t = Math.min(1, Math.max(0, progress));
  const viewCenterX = view.width / 2;
  const viewCenterY = view.height / 2;
  const boardCenterX = board.x + board.width / 2;
  const boardCenterY = board.y + board.height / 2;
  return {
    zoomFactor: 1 + (boardFillFactor(board, view) - 1) * t,
    centerX: viewCenterX + (boardCenterX - viewCenterX) * t,
    centerY: viewCenterY + (boardCenterY - viewCenterY) * t,
  };
}
