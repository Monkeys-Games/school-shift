import type { HeroId } from '@/data/types';
import { SYNERGY_IDS, type SynergySystem } from './SynergySystem';

export type EnemyMark = 'taunted' | 'embeddedShots' | 'poisoned';

export interface SynergyTarget {
  hasMark(mark: EnemyMark, now: number): boolean;
  controlado(now: number): boolean;
  isStunned(now: number): boolean;
}

type SynergyReader = Pick<SynergySystem, 'isActive' | 'definition'>;

const NO_COVER = { pushMultiplier: 1, stunMs: 0 };

function activeValue(synergies: SynergyReader, id: string, now: number): number | null {
  if (!synergies.isActive(id, now)) return null;
  return synergies.definition(id)?.valor ?? null;
}

export function coverBonus(synergies: SynergyReader, now: number): { pushMultiplier: number; stunMs: number } {
  const value = activeValue(synergies, SYNERGY_IDS.cover, now);
  if (value === null) return NO_COVER;
  return { pushMultiplier: 1 + value, stunMs: synergies.definition(SYNERGY_IDS.cover)?.atordoamentoMs ?? 0 };
}

export function minefieldDamage(synergies: SynergyReader, target: SynergyTarget, now: number): number {
  if (!target.hasMark('embeddedShots', now)) return 0;
  return activeValue(synergies, SYNERGY_IDS.minefield, now) ?? 0;
}

export function ringCocktailExplosion(synergies: SynergyReader, target: SynergyTarget, now: number): { damage: number; radius: number } | null {
  if (!target.hasMark('poisoned', now)) return null;
  const damage = activeValue(synergies, SYNERGY_IDS.ringCocktail, now);
  if (damage === null) return null;
  return { damage, radius: synergies.definition(SYNERGY_IDS.ringCocktail)?.raio ?? 0 };
}

export function critMultiplierBonus(synergies: SynergyReader, heroId: HeroId, target: SynergyTarget | undefined, now: number): number {
  if (heroId !== 'duda' || !target?.controlado(now)) return 0;
  return activeValue(synergies, SYNERGY_IDS.brokenIce, now) ?? 0;
}

export function projectileDamageMultiplier(synergies: SynergyReader, target: SynergyTarget | undefined, now: number): number {
  if (!target) return 1;
  let bonus = 0;
  if (target.hasMark('taunted', now)) bonus += activeValue(synergies, SYNERGY_IDS.markedTarget, now) ?? 0;
  if (target.isStunned(now)) bonus += activeValue(synergies, SYNERGY_IDS.stillTarget, now) ?? 0;
  return 1 + bonus;
}
