import { describe, expect, it } from 'vitest';
import { VIEW_HEIGHT, VIEW_WIDTH } from '@/config/constants';
import { computeLayout } from '@/core/displayLayout';
import { CARD_HEIGHT, CARD_WIDTH, cardOrigin, FRAME_BORDER, framedSpan, hpLabel, hudRegions, slotState, type Rect } from '@/core/hudLayout';
import { partyBuffLines, villainLines, MAX_LIST_LINES } from '@/core/hudLists';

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
  it('lists timed buffs first with their seconds, then permanent buffs with stacks', () => {
    const lines = partyBuffLines([{ nome: 'Foco', pilhas: 2 }], [{ nome: 'Canção', pilhas: 1, restaMs: 3200 }]);
    expect(lines).toEqual(['Turma', 'Canção 3,2 s', 'Foco ×2']);
  });

  it('puts party notes such as free swaps above the buffs', () => {
    expect(partyBuffLines([{ nome: 'Foco', pilhas: 1 }], [], ['Refrão: 2 trocas livres'])).toEqual(['Turma', 'Refrão: 2 trocas livres', 'Foco']);
  });

  it('hides the party list when there are no buffs', () => {
    expect(partyBuffLines([], [])).toEqual([]);
  });

  it('caps a long party list with a counter', () => {
    const many = Array.from({ length: 14 }, (_, i) => ({ nome: `B${i}`, pilhas: 1 }));
    const lines = partyBuffLines(many, []);
    expect(lines).toHaveLength(MAX_LIST_LINES + 1);
    expect(lines.at(-1)).toBe('+5');
  });

  it('shows the four most recent villain buffs and counts the rest', () => {
    expect(villainLines(['a', 'b', 'c', 'd', 'e', 'f'])).toEqual(['Ficha do Vilão', 'c', 'd', 'e', 'f', '+2']);
    expect(villainLines([])).toEqual([]);
  });
});

describe('small windows', () => {
  it('uses a fractional zoom between 1 and 2 so a small window is not left half empty', () => {
    const layout = computeLayout({ w: 1024, h: 768 }, 1, 'preencher', 'alta');
    expect(layout.zoom).toBeCloseTo(1.6);
    expect(layout.backW / layout.zoom).toBeCloseTo(VIEW_WIDTH);
  });
});
