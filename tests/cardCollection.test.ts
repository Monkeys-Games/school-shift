import { describe, expect, it } from 'vitest';
import { collectionEntries, gridCells, gridRows, moveFocusInLayout, progressLabel, raritySections, recordSeen, sectionsHeight, UNKNOWN_LABEL, villainDescription } from '@/core/cardCollection';
import type { Raridade } from '@/config/constants';
import type { BuffDef, EnemyBuffDef } from '@/data/types';

const buff = (id: string, raridade: Raridade = 'raro'): BuffDef => ({ id, nome: `Buff ${id}`, tag: 'bravura', raridade, max: 1, visivel: true, descricao: `desc ${id}`, gatilho: 'passivo', efeitos: [] }) as unknown as BuffDef;
const villain: EnemyBuffDef = { id: 'X01', nome: 'Fúria Inimiga', tag: 'bravura', valores: [10, 15, 20, 30], descricao: '+{v}% de dano', manifestacao: '' };

describe('card collection', () => {
  it('hides a buff that never showed up behind question marks', () => {
    const [entry] = collectionEntries('turma', [buff('B01')], [], { buffs: [], vilao: [] });
    expect(entry.known).toBe(false);
    expect(entry.title).toBe(UNKNOWN_LABEL);
    expect(entry.body).not.toContain('desc');
  });

  it('shows the full card once the buff was taken', () => {
    const [entry] = collectionEntries('turma', [buff('B01')], [], { buffs: ['B01'], vilao: [] });
    expect(entry).toMatchObject({ known: true, title: 'Buff B01', body: 'desc B01', frame: 'raro', tag: 'bravura' });
  });

  it('lists villain buffs with every rarity value in the description', () => {
    expect(villainDescription(villain)).toBe('+10/15/20/30% de dano');
    const [entry] = collectionEntries('vilao', [], [villain], { buffs: [], vilao: ['X01'] });
    expect(entry).toMatchObject({ known: true, frame: 'vilao', title: 'Fúria Inimiga' });
  });

  it('counts the discovered cards of a tab', () => {
    const entries = collectionEntries('turma', [buff('B01'), buff('B02'), buff('B03')], [], { buffs: ['B02'], vilao: [] });
    expect(progressLabel(entries)).toBe('1/3');
  });

  it('records each new id once and reports when something changed', () => {
    const list = ['B01'];
    expect(recordSeen(list, ['B01'])).toBe(false);
    expect(recordSeen(list, ['B02', 'B02'])).toBe(true);
    expect(list).toEqual(['B01', 'B02']);
  });

  it('centers the last row of the grid when it is not full', () => {
    const cells = gridCells(5, 3, { width: 10, height: 20 }, 2, { x: 0, y: 0 });
    expect(cells.slice(0, 3).map((c) => c.x)).toEqual([0, 12, 24]);
    expect(cells.slice(3).map((c) => c.x)).toEqual([6, 18]);
    expect(cells[3].y).toBe(22);
  });

  it('moves the focus through a grid without leaving it', () => {
    const cards = gridRows(gridCells(10, 5, { width: 10, height: 10 }, 0, { x: 0, y: 0 }), 5);
    expect(moveFocusInLayout(-1, cards, 1, 0)).toBe(0);
    expect(moveFocusInLayout(2, cards, 0, 1)).toBe(7);
    expect(moveFocusInLayout(8, cards, 0, 1)).toBe(8);
    expect(moveFocusInLayout(0, cards, -1, 0)).toBe(0);
  });

  it('groups the class cards by rarity with the legendary ones alone on the last row', () => {
    const rarities: Raridade[] = ['comum', 'comum', 'raro', 'epico', 'lendario'];
    const entries = collectionEntries('turma', rarities.map((r, i) => buff(`B0${i}`, r)), [], { buffs: [], vilao: [] });
    const metrics = { cell: { width: 10, height: 20 }, gap: 2, sectionGap: 8, header: 6, padding: 1, rowGap: 4 };
    const { sections, cards } = raritySections(entries, metrics, 100, 0);
    expect(sections.map((s) => s.raridade)).toEqual(['comum', 'raro', 'epico', 'lendario']);
    expect(sections.find((s) => s.raridade === 'raro')?.y).toBe(sections.find((s) => s.raridade === 'epico')?.y);
    expect(cards[4].row).toBe(2);
    expect(sectionsHeight(metrics)).toBe(3 * (6 + 20 + 2) + 2 * 4);
  });

  it('jumps to the nearest card of the row below when moving down between sections', () => {
    const cards = [
      { x: 0, y: 0, row: 0 },
      { x: 50, y: 0, row: 0 },
      { x: 48, y: 30, row: 1 },
      { x: 90, y: 30, row: 1 },
    ];
    expect(moveFocusInLayout(1, cards, 0, 1)).toBe(2);
    expect(moveFocusInLayout(3, cards, 0, -1)).toBe(1);
  });
});
