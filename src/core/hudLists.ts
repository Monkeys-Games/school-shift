import { formatSeconds } from '@/core/numberFormat';
import { tr } from '@/core/i18n';
import type { Tag } from '@/config/constants';

export const PARTY_BUFFS_TITLE = tr('Turma');
export const VILLAIN_TITLE = tr('Ficha do Vilão');
export const MAX_LIST_LINES = 10;
export const MAX_BUFF_TILES = 15;
export const BUFF_TILE = { width: 20, height: 26, gap: 2 } as const;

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

export interface TaggedBuff {
  id: string;
  tag: Tag;
}

export interface StackedTile extends TaggedBuff {
  pilhas: number;
}

export function stackedTiles(buffs: readonly TaggedBuff[]): StackedTile[] {
  const tiles: StackedTile[] = [];
  for (const { id, tag } of buffs) {
    const existing = tiles.find((t) => t.id === id);
    if (existing) existing.pilhas++;
    else tiles.push({ id, tag, pilhas: 1 });
  }
  return tiles;
}
