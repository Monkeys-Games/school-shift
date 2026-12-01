import { describe, expect, it } from 'vitest';
import { VIEW_HEIGHT, VIEW_WIDTH } from '@/config/constants';
import { computeLayout } from '@/core/displayLayout';
import { CARD_HEIGHT, CARD_WIDTH, cardOrigin, FRAME_BORDER, framedSpan, hpLabel, hudRegions, slotState, type Rect } from '@/core/hudLayout';
import { BUFF_TILE, buffTileOrigins, hiddenTilesLabel, MAX_BUFF_TILES, MAX_LIST_LINES, stackedTiles, stackLabel, timedBuffLines } from '@/core/hudLists';

const ARENA = { left: 0, top: -48, right: 480, bottom: 272 };
const regions = hudRegions(ARENA);

function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

const arenaRect: Rect = { x: ARENA.left - FRAME_BORDER, y: ARENA.top - FRAME_BORDER, width: ARENA.right - ARENA.left + FRAME_BORDER * 2, height: ARENA.bottom - ARENA.top + FRAME_BORDER * 2 };

describe('framed view', () => {
  it('fits the whole arena, its frame and the party strip in the base view', () => {
    const span = framedSpan(ARENA);
    expect(span.bottom - span.top).toBeLessThanOrEqual(VIEW_HEIGHT);
    expect(ARENA.right - ARENA.left + 2 * 80).toBeLessThanOrEqual(VIEW_WIDTH);
  });

  it('shows the base view at an integer zoom of 3 on a 1080p screen', () => {
    const layout = computeLayout({ w: 1920, h: 1080 }, 1, 'preencher', 'alta');
    expect(layout.zoom).toBe(3);
    expect(layout.backH / layout.zoom).toBeGreaterThanOrEqual(VIEW_HEIGHT);
  });
});

describe('hudRegions', () => {
  it('keeps every HUD region off the arena and its frame', () => {
    for (const region of Object.values(regions)) expect(overlaps(region, arenaRect)).toBe(false);
  });

  it('keeps the HUD regions from overlapping each other', () => {
    const list = Object.values(regions);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) expect(overlaps(list[i], list[j])).toBe(false);
  });

  it('keeps the bottom strip panels inside the framed view', () => {
    const bottom = framedSpan(ARENA).bottom;
    for (const block of [regions.timeBlock, regions.partyStrip, regions.skillBlock]) expect(block.y + block.height).toBeLessThanOrEqual(bottom);
  });

  it('puts the time block on the left and the skill block on the right of the party strip', () => {
    expect(regions.timeBlock.x + regions.timeBlock.width).toBeLessThanOrEqual(regions.partyStrip.x);
    expect(regions.partyStrip.x + regions.partyStrip.width).toBeLessThanOrEqual(regions.skillBlock.x);
  });
});

describe('cardOrigin', () => {
  it('lays the four cards in a row inside the party strip without overlap', () => {
    const strip = regions.partyStrip;
    const origins = [0, 1, 2, 3].map((i) => cardOrigin(i, 4, strip));
    for (let i = 1; i < origins.length; i++) expect(origins[i].x - origins[i - 1].x).toBeGreaterThanOrEqual(CARD_WIDTH);
    expect(origins[0].x).toBeGreaterThanOrEqual(strip.x);
    expect(origins[3].x + CARD_WIDTH).toBeLessThanOrEqual(strip.x + strip.width);
    expect(origins[0].y + CARD_HEIGHT).toBeLessThanOrEqual(strip.y + strip.height);
  });
});

describe('slotState', () => {
  it('shows a fallen student as fallen even when it is on the field', () => {
    expect(slotState({ active: true, alive: false, onCooldown: false })).toBe('caido');
  });

  it('marks the student on the field as active', () => {
    expect(slotState({ active: true, alive: true, onCooldown: true })).toBe('ativo');
  });

  it('shows the waiting students as recharging during the global swap cooldown', () => {
    expect(slotState({ active: false, alive: true, onCooldown: true })).toBe('recarga');
    expect(slotState({ active: false, alive: true, onCooldown: false })).toBe('espera');
  });
});

describe('hpLabel', () => {
  it('rounds up the current HP and never shows a negative value', () => {
    expect(hpLabel(77.2, 102)).toBe('78/102');
    expect(hpLabel(-3, 60)).toBe('0/60');
  });
});

describe('buff lists', () => {
  it('lists timed buffs with their seconds left', () => {
    expect(timedBuffLines([{ nome: 'Canção', pilhas: 2, restaMs: 3200 }])).toEqual(['Canção ×2 3,2 s']);
    expect(timedBuffLines([])).toEqual([]);
  });

  it('caps a long timed list with a counter', () => {
    const many = Array.from({ length: 14 }, (_, i) => ({ nome: `B${i}`, pilhas: 1, restaMs: 1000 }));
    const lines = timedBuffLines(many);
    expect(lines).toHaveLength(MAX_LIST_LINES);
    expect(lines.at(-1)).toBe('+5');
  });

  it('shows the stack count only when a buff stacked', () => {
    expect(stackLabel(1)).toBe('');
    expect(stackLabel(3)).toBe('×3');
  });

  it('lays buff tiles in rows that fit the column', () => {
    const origins = buffTileOrigins(4, 64);
    const step = BUFF_TILE.width + BUFF_TILE.gap;
    expect(origins.map((o) => o.x)).toEqual([0, step, step * 2, 0]);
    expect(origins[3].y).toBe(BUFF_TILE.height + BUFF_TILE.gap);
  });

  it('keeps at least one tile per row in a narrow column', () => {
    expect(buffTileOrigins(2, 5).map((o) => o.x)).toEqual([0, 0]);
  });

  it('caps the tiles and counts the hidden buffs', () => {
    expect(buffTileOrigins(MAX_BUFF_TILES + 4, 64)).toHaveLength(MAX_BUFF_TILES);
    expect(hiddenTilesLabel(MAX_BUFF_TILES + 4)).toBe('+4');
    expect(hiddenTilesLabel(3)).toBe('');
  });

  it('stacks repeated villain buffs into one card in the order they were drawn', () => {
    const tiles = stackedTiles([
      { id: 'X07', tag: 'coracao' },
      { id: 'X01', tag: 'bravura' },
      { id: 'X07', tag: 'coracao' },
    ]);
    expect(tiles).toEqual([
      { id: 'X07', tag: 'coracao', pilhas: 2 },
      { id: 'X01', tag: 'bravura', pilhas: 1 },
    ]);
  });

  it('shows no villain cards before the villain draws any buff', () => {
    expect(stackedTiles([])).toEqual([]);
  });
});

describe('small windows', () => {
  it('uses a fractional zoom between 1 and 2 so a small window is not left half empty', () => {
    const layout = computeLayout({ w: 1024, h: 768 }, 1, 'preencher', 'alta');
    expect(layout.zoom).toBeCloseTo(1.6);
    expect(layout.backW / layout.zoom).toBeCloseTo(VIEW_WIDTH);
  });
});
