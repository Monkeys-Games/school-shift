export type ShopPurchaseOutcome = 'bought' | 'soldOut' | 'notEnoughGrades';

export interface ShopPurchaseRequest {
  readonly itemId: string;
  readonly price: number;
  readonly grades: number;
  readonly soldItems: ReadonlySet<string>;
}

export function checkShopPurchase({ itemId, price, grades, soldItems }: ShopPurchaseRequest): ShopPurchaseOutcome {
  if (soldItems.has(itemId)) return 'soldOut';
  if (grades < price) return 'notEnoughGrades';
  return 'bought';
}
