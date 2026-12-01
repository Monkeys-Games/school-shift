export const FRAME_BORDER = 8;
export const TOP_GAP = FRAME_BORDER;
export const BOTTOM_GAP = 32;
export const SIDE_COLUMN_WIDTH = 80;
export const COLUMN_INSET = 4;
export const CARD_WIDTH = 76;
export const CARD_HEIGHT = 22;
export const CARD_SPACING = 4;
export const STRIP_SIDE_WIDTH = 76;

export type SlotState = 'ativo' | 'espera' | 'caido' | 'recarga';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ArenaBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Span {
  top: number;
  bottom: number;
}

export interface HudRegions {
  leftColumn: Rect;
  rightColumn: Rect;
  timeBlock: Rect;
  partyStrip: Rect;
  skillBlock: Rect;
}

export function framedSpan(arena: ArenaBox): Span {
  return { top: arena.top - TOP_GAP, bottom: arena.bottom + BOTTOM_GAP };
}

export function hudRegions(arena: ArenaBox): HudRegions {
  const columnWidth = SIDE_COLUMN_WIDTH - FRAME_BORDER - COLUMN_INSET * 2;
  const columnHeight = arena.bottom - arena.top;
  const stripY = arena.bottom + FRAME_BORDER;
  const stripHeight = BOTTOM_GAP - FRAME_BORDER;
  const partyWidth = arena.right - arena.left - STRIP_SIDE_WIDTH * 2;
  return {
    leftColumn: { x: arena.left - SIDE_COLUMN_WIDTH + COLUMN_INSET, y: arena.top, width: columnWidth, height: columnHeight },
    rightColumn: { x: arena.right + FRAME_BORDER + COLUMN_INSET, y: arena.top, width: columnWidth, height: columnHeight },
    timeBlock: { x: arena.left, y: stripY, width: STRIP_SIDE_WIDTH, height: stripHeight },
    partyStrip: { x: arena.left + STRIP_SIDE_WIDTH, y: stripY, width: partyWidth, height: stripHeight },
    skillBlock: { x: arena.right - STRIP_SIDE_WIDTH, y: stripY, width: STRIP_SIDE_WIDTH, height: stripHeight },
  };
}

export function cardOrigin(index: number, count: number, strip: Rect): { x: number; y: number } {
  const total = count * CARD_WIDTH + (count - 1) * CARD_SPACING;
  const firstX = strip.x + Math.round((strip.width - total) / 2);
  return { x: firstX + index * (CARD_WIDTH + CARD_SPACING), y: strip.y + Math.round((strip.height - CARD_HEIGHT) / 2) };
}

export interface SlotInputs {
  active: boolean;
  alive: boolean;
  onCooldown: boolean;
}

export function slotState({ active, alive, onCooldown }: SlotInputs): SlotState {
  if (!alive) return 'caido';
  if (active) return 'ativo';
  return onCooldown ? 'recarga' : 'espera';
}

export function hpLabel(hp: number, hpMax: number): string {
  return `${Math.max(0, Math.ceil(hp))}/${hpMax}`;
}
