import { describe, expect, it } from 'vitest';
import { checkShopPurchase } from '@/core/shopPurchase';

describe('checkShopPurchase', () => {
  it('sells an item the player can afford and has not bought yet', () => {
    expect(checkShopPurchase({ itemId: 'marmita', price: 25, grades: 25, soldItems: new Set() })).toBe('bought');
  });

  it('refuses an item the player cannot afford', () => {
    expect(checkShopPurchase({ itemId: 'marmita', price: 25, grades: 24, soldItems: new Set() })).toBe('notEnoughGrades');
  });

  it('refuses a second purchase of the same item even with grades to spare', () => {
    expect(checkShopPurchase({ itemId: 'gizNovo', price: 45, grades: 999, soldItems: new Set(['gizNovo']) })).toBe('soldOut');
  });

  it('reports sold out before missing grades', () => {
    expect(checkShopPurchase({ itemId: 'gizNovo', price: 45, grades: 0, soldItems: new Set(['gizNovo']) })).toBe('soldOut');
  });

  it('keeps the other items on sale after one is bought', () => {
    expect(checkShopPurchase({ itemId: 'marmita', price: 25, grades: 30, soldItems: new Set(['gizNovo']) })).toBe('bought');
  });
});
