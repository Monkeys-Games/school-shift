import { RARIDADE_INFO, TAG_INFO, type Raridade, type Tag } from '@/config/constants';
import { tr } from '@/core/i18n';
import { fillTemplate } from '@/core/textTemplate';
import type { BuffDef, EnemyBuffDef } from '@/data/types';

export const COLLECTION_TABS = ['turma', 'vilao'] as const;
export type CollectionTab = (typeof COLLECTION_TABS)[number];

export const UNKNOWN_LABEL = '???';
const VALUE_SEPARATOR = '/';

export interface CollectionEntry {
  id: string;
  known: boolean;
  title: string;
  subtitle: string;
  body: string;
  frame: Raridade | 'vilao';
  tag?: Tag;
  illustrations: readonly string[];
}

export interface SeenCards {
  buffs: readonly string[];
  vilao: readonly string[];
}

function hidden(id: string, frame: CollectionEntry['frame']): CollectionEntry {
  return { id, known: false, title: UNKNOWN_LABEL, subtitle: UNKNOWN_LABEL, body: tr('Ainda não apareceu em nenhuma aula.'), frame, illustrations: [] };
}

export function playerEntry(buff: BuffDef, seen: readonly string[]): CollectionEntry {
  if (!seen.includes(buff.id)) return hidden(buff.id, buff.raridade);
  return {
    id: buff.id,
    known: true,
    title: buff.nome,
    subtitle: `${tr(RARIDADE_INFO[buff.raridade].nome)} · ${tr(TAG_INFO[buff.tag].nome)}`,
    body: buff.descricao,
    frame: buff.raridade,
    tag: buff.tag,
    illustrations: [`ilustra_${buff.id}`, `ilustra_tag_${buff.tag}`],
  };
}

export function villainDescription(buff: EnemyBuffDef): string {
  return fillTemplate(buff.descricao, { v: buff.valores.join(VALUE_SEPARATOR) });
}

export function villainEntry(buff: EnemyBuffDef, seen: readonly string[]): CollectionEntry {
  if (!seen.includes(buff.id)) return hidden(buff.id, 'vilao');
  return {
    id: buff.id,
    known: true,
    title: buff.nome,
    subtitle: tr(TAG_INFO[buff.tag].nome),
    body: villainDescription(buff),
    frame: 'vilao',
    tag: buff.tag,
    illustrations: [`ilustra_tag_${buff.tag}`],
  };
}

export function collectionEntries(tab: CollectionTab, buffs: readonly BuffDef[], villain: readonly EnemyBuffDef[], seen: SeenCards): CollectionEntry[] {
  return tab === 'turma' ? buffs.map((b) => playerEntry(b, seen.buffs)) : villain.map((b) => villainEntry(b, seen.vilao));
}

export function progressLabel(entries: readonly CollectionEntry[]): string {
  return `${entries.filter((e) => e.known).length}/${entries.length}`;
}

export function recordSeen(list: string[], ids: readonly string[]): boolean {
  const fresh = ids.filter((id) => !list.includes(id));
  list.push(...new Set(fresh));
  return fresh.length > 0;
}

export interface GridCell {
  x: number;
  y: number;
}

export function gridCells(count: number, columns: number, cell: { width: number; height: number }, gap: number, origin: GridCell): GridCell[] {
  const rows = Math.ceil(count / columns);
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const inRow = row === rows - 1 ? count - row * columns : columns;
    const rowWidth = inRow * cell.width + (inRow - 1) * gap;
    const fullWidth = columns * cell.width + (columns - 1) * gap;
    const startX = origin.x + (fullWidth - rowWidth) / 2;
    return { x: startX + (i % columns) * (cell.width + gap), y: origin.y + row * (cell.height + gap) };
  });
}

export interface LaidCard extends GridCell {
  row: number;
}

export interface RaritySection {
  raridade: Raridade;
  x: number;
  y: number;
  width: number;
  height: number;
  indices: number[];
}

export interface SectionMetrics {
  cell: { width: number; height: number };
  gap: number;
  sectionGap: number;
  header: number;
  padding: number;
  rowGap: number;
}

export const SECTION_ROWS: readonly (readonly Raridade[])[] = [['comum'], ['raro', 'epico'], ['lendario']];

function sectionWidth(count: number, m: SectionMetrics): number {
  return count * m.cell.width + (count - 1) * m.gap + m.padding * 2;
}

export function sectionsHeight(m: SectionMetrics): number {
  return SECTION_ROWS.length * (m.header + m.cell.height + m.padding * 2) + (SECTION_ROWS.length - 1) * m.rowGap;
}

export function raritySections(entries: readonly CollectionEntry[], m: SectionMetrics, centerX: number, top: number): { sections: RaritySection[]; cards: LaidCard[] } {
  const sections: RaritySection[] = [];
  const cards: LaidCard[] = new Array<LaidCard>(entries.length);
  const rowHeight = m.header + m.cell.height + m.padding * 2;
  SECTION_ROWS.forEach((rarities, row) => {
    const groups = rarities.map((raridade) => ({ raridade, indices: entries.flatMap((e, i) => (e.frame === raridade ? [i] : [])) })).filter((g) => g.indices.length > 0);
    const rowWidth = groups.reduce((sum, g) => sum + sectionWidth(g.indices.length, m), 0) + (groups.length - 1) * m.sectionGap;
    const y = top + row * (rowHeight + m.rowGap);
    let x = centerX - rowWidth / 2;
    for (const group of groups) {
      const width = sectionWidth(group.indices.length, m);
      sections.push({ raridade: group.raridade, x, y, width, height: rowHeight, indices: group.indices });
      group.indices.forEach((index, i) => {
        cards[index] = { x: x + m.padding + i * (m.cell.width + m.gap), y: y + m.header + m.padding, row };
      });
      x += width + m.sectionGap;
    }
  });
  return { sections, cards };
}

export function gridRows(cells: readonly GridCell[], columns: number): LaidCard[] {
  return cells.map((cell, i) => ({ ...cell, row: Math.floor(i / columns) }));
}

export function moveFocusInLayout(index: number, cards: readonly LaidCard[], dx: number, dy: number): number {
  if (cards.length === 0) return -1;
  if (index < 0) return 0;
  const current = cards[index];
  if (dy === 0) {
    const sameRow = cards.flatMap((c, i) => (c.row === current.row ? [i] : [])).sort((a, b) => cards[a].x - cards[b].x);
    const at = sameRow.indexOf(index);
    return sameRow[Math.max(0, Math.min(sameRow.length - 1, at + dx))];
  }
  const targetRow = current.row + dy;
  const candidates = cards.flatMap((c, i) => (c.row === targetRow ? [i] : []));
  if (candidates.length === 0) return index;
  return candidates.reduce((best, i) => (Math.abs(cards[i].x - current.x) < Math.abs(cards[best].x - current.x) ? i : best));
}
