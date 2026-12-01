import { describe, expect, it } from 'vitest';
import { CARD_DEAL_STAGGER_MS, CARD_FLIP_HALF_MS, revealLayout, revealSchedule, VILLAIN_SUSPENSE_MS } from '@/core/cardReveal';

describe('revealSchedule', () => {
  it('deals the cards one after another from left to right', () => {
    const { cards } = revealSchedule([false, false, false, true]);
    expect(cards.map((card) => card.dealAt)).toEqual([0, 1, 2, 3].map((i) => i * CARD_DEAL_STAGGER_MS));
  });

  it('flips only after every card has been dealt', () => {
    const { cards } = revealSchedule([false, false, false, true]);
    const lastDeal = Math.max(...cards.map((card) => card.dealAt));
    for (const card of cards) expect(card.flipAt).toBeGreaterThan(lastDeal);
  });

  it('flips the player cards in order before the villain card', () => {
    const { cards } = revealSchedule([false, false, false, true]);
    const [a, b, c, villain] = cards.map((card) => card.flipAt);
    expect(a).toBeLessThan(b);
    expect(b).toBeLessThan(c);
    expect(villain - c).toBeGreaterThanOrEqual(VILLAIN_SUSPENSE_MS);
  });

  it('keeps every villain card last when the wheel has two of them', () => {
    const { cards } = revealSchedule([false, true, false, false, true, false]);
    const players = cards.filter((_, i) => i !== 1 && i !== 4).map((card) => card.flipAt);
    const villains = [cards[1].flipAt, cards[4].flipAt];
    expect(Math.min(...villains)).toBeGreaterThan(Math.max(...players));
  });

  it('ends when the last flip has finished', () => {
    const { cards, doneAt } = revealSchedule([false, true]);
    expect(doneAt).toBe(Math.max(...cards.map((card) => card.flipAt)) + CARD_FLIP_HALF_MS * 2);
  });

  it('is already done when there are no cards', () => {
    expect(revealSchedule([])).toEqual({ cards: [], doneAt: 0 });
  });
});

describe('revealLayout', () => {
  const options = { cardWidth: 100, gap: 10, groupGap: 20, availableWidth: 460, maxScale: 1 };

  it('centers the cards and keeps full size when they fit', () => {
    const { scale, xs } = revealLayout([false, false, false], options);
    expect(scale).toBe(1);
    expect(xs).toEqual([70, 180, 290]);
  });

  it('opens an extra gap before the villain card', () => {
    const { xs } = revealLayout([false, true], options);
    expect(xs[1] - xs[0]).toBe(100 + 10 + 20);
  });

  it('shrinks every card by the same amount when they do not fit', () => {
    const { scale, xs } = revealLayout([false, false, false, false, true, true], options);
    expect(scale).toBeLessThan(1);
    expect(xs[0]).toBeCloseTo(0);
    expect(xs[5] + 100 * scale).toBeCloseTo(460);
  });

  it('never grows the cards past the maximum scale', () => {
    expect(revealLayout([false], { ...options, maxScale: 0.9 }).scale).toBe(0.9);
  });

  it('has nothing to place without cards', () => {
    expect(revealLayout([], options).xs).toEqual([]);
  });
});
