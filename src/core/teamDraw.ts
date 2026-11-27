import { weighted, type RandomFn } from '@/core/Rng';
import type { HeroId } from '@/data/types';

export type TeamWeight = (team: readonly HeroId[]) => number;

export function drawWeightedTeams(
  turma: readonly HeroId[],
  size: number,
  count: number,
  exclude: readonly (readonly HeroId[])[],
  weight: TeamWeight,
  rnd: RandomFn,
): HeroId[][] {
  let pool = combinations(turma, size).filter((team) => !exclude.some((other) => sameMembers(other, team)));
  const picked: HeroId[][] = [];
  while (picked.length < count && pool.length > 0) {
    const team = pickWeighted(pool, weight, rnd);
    picked.push(team);
    pool = pool.filter((other) => other !== team);
  }
  return picked;
}

export function sameMembers(a: readonly HeroId[], b: readonly HeroId[]): boolean {
  return a.length === b.length && a.every((heroId) => b.includes(heroId));
}

function pickWeighted(pool: HeroId[][], weight: TeamWeight, rnd: RandomFn): HeroId[] {
  const weights = pool.map((team) => Math.max(0, weight(team)));
  const anyWeight = weights.some((w) => w > 0);
  const byIndex = Object.fromEntries(pool.map((_, i) => [String(i), anyWeight ? weights[i] : 1]));
  return pool[Number(weighted(rnd, byIndex))];
}

function combinations(items: readonly HeroId[], size: number): HeroId[][] {
  if (size === 0) return [[]];
  const out: HeroId[][] = [];
  items.forEach((first, i) => {
    for (const rest of combinations(items.slice(i + 1), size - 1)) out.push([first, ...rest]);
  });
  return out;
}
