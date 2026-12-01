export const CARD_DEAL_MS = 220;
export const CARD_DEAL_STAGGER_MS = 90;
export const CARD_FLIP_HALF_MS = 110;
export const CARD_FLIP_STAGGER_MS = 360;
export const VILLAIN_SUSPENSE_MS = 420;

export interface CardTiming {
  dealAt: number;
  flipAt: number;
}

export interface RevealSchedule {
  cards: CardTiming[];
  doneAt: number;
}

export function revealSchedule(villainFlags: readonly boolean[]): RevealSchedule {
  const lastDealEnd = Math.max(0, villainFlags.length - 1) * CARD_DEAL_STAGGER_MS + CARD_DEAL_MS;
  const playerOrder = villainFlags.map((villain, index) => ({ villain, index })).filter((card) => !card.villain);
  const villainOrder = villainFlags.map((villain, index) => ({ villain, index })).filter((card) => card.villain);
  const flipAt = new Array<number>(villainFlags.length).fill(0);
  playerOrder.forEach((card, order) => {
    flipAt[card.index] = lastDealEnd + order * CARD_FLIP_STAGGER_MS;
  });
  const villainStart = lastDealEnd + playerOrder.length * CARD_FLIP_STAGGER_MS + VILLAIN_SUSPENSE_MS;
  villainOrder.forEach((card, order) => {
    flipAt[card.index] = villainStart + order * CARD_FLIP_STAGGER_MS;
  });
  const lastFlip = villainFlags.length === 0 ? 0 : Math.max(...flipAt);
  return {
    cards: villainFlags.map((_, index) => ({ dealAt: index * CARD_DEAL_STAGGER_MS, flipAt: flipAt[index] })),
    doneAt: villainFlags.length === 0 ? 0 : lastFlip + CARD_FLIP_HALF_MS * 2,
  };
}

export interface RevealLayoutOptions {
  cardWidth: number;
  gap: number;
  groupGap: number;
  availableWidth: number;
  maxScale: number;
}

export interface RevealLayout {
  scale: number;
  xs: number[];
}

export function revealLayout(villainFlags: readonly boolean[], options: RevealLayoutOptions): RevealLayout {
  const { cardWidth, gap, groupGap, availableWidth, maxScale } = options;
  const count = villainFlags.length;
  if (count === 0) return { scale: maxScale, xs: [] };
  const breaks = villainFlags.filter((villain, i) => i > 0 && villain && !villainFlags[i - 1]).length;
  const natural = count * cardWidth + (count - 1) * gap + breaks * groupGap;
  const scale = Math.min(maxScale, availableWidth / natural);
  let x = (availableWidth - natural * scale) / 2;
  const xs = villainFlags.map((villain, i) => {
    if (i > 0) x += (cardWidth + gap + (villain && !villainFlags[i - 1] ? groupGap : 0)) * scale;
    return x;
  });
  return { scale, xs };
}
