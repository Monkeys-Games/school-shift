export function bossHealthFraction(hp: number, hpMax: number): number {
  if (hpMax <= 0) return 0;
  return Math.min(1, Math.max(0, hp / hpMax));
}
