import { formatSeconds } from '@/core/numberFormat';
import { tr } from '@/core/i18n';

export const PARTY_BUFFS_TITLE = tr('Turma');
export const VILLAIN_TITLE = tr('Ficha do Vilão');
export const MAX_LIST_LINES = 10;
export const MAX_BUFF_TILES = 15;
export const BUFF_TILE = { width: 20, height: 26, gap: 2 } as const;
const RECENT_VILLAIN_BUFFS = 4;

export interface StackedBuff {
  nome: string;
  pilhas: number;
}

export interface TimedBuff extends StackedBuff {
  restaMs: number;
}

export interface TileOrigin {
  x: number;
  y: number;
}

function stacked({ nome, pilhas }: StackedBuff): string {
  return pilhas > 1 ? `${nome} ×${pilhas}` : nome;
}

function capped(lines: string[]): string[] {
  if (lines.length <= MAX_LIST_LINES) return lines;
  return [...lines.slice(0, MAX_LIST_LINES - 1), `+${lines.length - MAX_LIST_LINES + 1}`];
}

export function timedBuffLines(timed: readonly TimedBuff[]): string[] {
  return capped(timed.map((t) => `${stacked(t)} ${formatSeconds(t.restaMs)}`));
}

export function stackLabel(pilhas: number): string {
  return pilhas > 1 ? `×${pilhas}` : '';
}

export function hiddenTilesLabel(count: number): string {
  return count > MAX_BUFF_TILES ? `+${count - MAX_BUFF_TILES}` : '';
}

export function buffTileOrigins(count: number, columnWidth: number): TileOrigin[] {
  const stepX = BUFF_TILE.width + BUFF_TILE.gap;
  const stepY = BUFF_TILE.height + BUFF_TILE.gap;
  const perRow = Math.max(1, Math.floor((columnWidth + BUFF_TILE.gap) / stepX));
  return Array.from({ length: Math.min(count, MAX_BUFF_TILES) }, (_, i) => ({ x: (i % perRow) * stepX, y: Math.floor(i / perRow) * stepY }));
}

export function villainLines(names: readonly string[]): string[] {
  if (names.length === 0) return [];
  const recent = names.slice(-RECENT_VILLAIN_BUFFS);
  const hidden = names.length - recent.length;
  return [VILLAIN_TITLE, ...recent, ...(hidden > 0 ? [`+${hidden}`] : [])];
}
