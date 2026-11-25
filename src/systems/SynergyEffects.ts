import type { HeroId } from '@/data/types';
import { SYNERGY_IDS, type SynergySystem } from './SynergySystem';

export type EnemyMark = 'taunted' | 'embeddedShots' | 'poisoned';

export interface SynergyTarget {
  hasMark(mark: EnemyMark, now: number): boolean;
  controlado(now: number): boolean;
  isStunned(now: number): boolean;
  isFrozen(now: number): boolean;
}

export type SynergyReader = Pick<SynergySystem, 'isActive' | 'definition' | 'rangeMultiplier'>;

export interface AreaHit {
  damage: number;
  radius: number;
}

export interface ShatterHit extends AreaHit {
  slow: number;
  slowMs: number;
}

export interface AreaBonus {
  damageMultiplier: number;
  radiusMultiplier: number;
}

const NO_COVER = { pushMultiplier: 1, stunMs: 0 };
export const NO_AREA_BONUS: AreaBonus = { damageMultiplier: 1, radiusMultiplier: 1 };

function activeValue(synergies: SynergyReader, id: string, now: number): number | null {
  if (!synergies.isActive(id, now)) return null;
  return synergies.definition(id)?.valor ?? null;
}

function activeAreaHit(synergies: SynergyReader, id: string, now: number): AreaHit | null {
  const damage = activeValue(synergies, id, now);
  if (damage === null) return null;
  const radius = (synergies.definition(id)?.raio ?? 0) * synergies.rangeMultiplier(id, now);
  return { damage, radius };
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

export function ringCocktailExplosion(synergies: SynergyReader, target: SynergyTarget, now: number): AreaHit | null {
  if (!target.hasMark('poisoned', now)) return null;
  return activeAreaHit(synergies, SYNERGY_IDS.ringCocktail, now);
}

export function critMultiplierBonus(synergies: SynergyReader, heroId: HeroId, target: SynergyTarget | undefined, now: number): number {
  if (heroId !== 'duda' || !target?.controlado(now)) return 0;
  return activeValue(synergies, SYNERGY_IDS.brokenIce, now) ?? 0;
}

export function projectileDamageMultiplier(synergies: SynergyReader, target: SynergyTarget | undefined, now: number): number {
  if (!target) return 1;
  return 1 + tauntedBonus(synergies, target, now) + stillTargetBonus(synergies, target, now);
}

function tauntedBonus(synergies: SynergyReader, target: SynergyTarget, now: number): number {
  if (!target.hasMark('taunted', now)) return 0;
  const marked = activeValue(synergies, SYNERGY_IDS.markedTarget, now) ?? 0;
  const siege = activeValue(synergies, SYNERGY_IDS.closedSiege, now) ?? 0;
  return Math.max(marked, siege);
}

function stillTargetBonus(synergies: SynergyReader, target: SynergyTarget, now: number): number {
  const stunned = target.isStunned(now);
  if (stunned && synergies.isActive(SYNERGY_IDS.stillTarget, now)) return synergies.definition(SYNERGY_IDS.stillTarget)?.valor ?? 0;
  if (!synergies.isActive(SYNERGY_IDS.assemblyLine, now)) return 0;
  if (!stunned && !target.hasMark('poisoned', now)) return 0;
  return synergies.definition(SYNERGY_IDS.stillTarget)?.valor ?? 0;
}

export function iceWallStrike(synergies: SynergyReader, target: SynergyTarget, now: number): { damage: number; freezeMs: number } | null {
  if (!target.controlado(now)) return null;
  const damage = activeValue(synergies, SYNERGY_IDS.iceWall, now);
  if (damage === null) return null;
  return { damage, freezeMs: synergies.definition(SYNERGY_IDS.iceWall)?.efeitoMs ?? 0 };
}

export function guardianWaveRadiusMultiplier(synergies: SynergyReader, now: number): number {
  return synergies.rangeMultiplier(SYNERGY_IDS.iceWall, now);
}

export function siegeBleed(synergies: SynergyReader, now: number): { damagePerSecond: number; durationMs: number } | null {
  if (!synergies.isActive(SYNERGY_IDS.closedSiege, now)) return null;
  const siege = synergies.definition(SYNERGY_IDS.closedSiege);
  if (!siege?.danoPorSegundo || !siege.efeitoMs) return null;
  return { damagePerSecond: siege.danoPorSegundo, durationMs: siege.efeitoMs };
}

export function volleyRangeMultiplier(synergies: SynergyReader, now: number): number {
  return synergies.rangeMultiplier(SYNERGY_IDS.closedSiege, now);
}

export function killZoneExplosion(synergies: SynergyReader, target: SynergyTarget, now: number): AreaHit | null {
  if (!target.hasMark('embeddedShots', now)) return null;
  return activeAreaHit(synergies, SYNERGY_IDS.killZone, now);
}

export function shatterHit(synergies: SynergyReader, heroId: HeroId, target: SynergyTarget, crit: boolean, now: number): ShatterHit | null {
  if (heroId !== 'duda' || !crit || !target.isFrozen(now)) return null;
  const hit = activeAreaHit(synergies, SYNERGY_IDS.shatter, now);
  if (!hit) return null;
  const shatter = synergies.definition(SYNERGY_IDS.shatter);
  return { ...hit, slow: shatter?.lento ?? 0, slowMs: shatter?.efeitoMs ?? 0 };
}

export function assemblyLineExplosion(synergies: SynergyReader, target: SynergyTarget, now: number): AreaHit | null {
  if (!target.hasMark('poisoned', now) && !target.isStunned(now)) return null;
  return activeAreaHit(synergies, SYNERGY_IDS.assemblyLine, now);
}

export function partyDamageMultiplier(synergies: SynergyReader, now: number): number {
  return 1 + (activeValue(synergies, SYNERGY_IDS.fullCycle, now) ?? 0);
}

export function areaBonus(synergies: SynergyReader, now: number): AreaBonus {
  const value = activeValue(synergies, SYNERGY_IDS.chainReaction, now);
  if (value === null) return NO_AREA_BONUS;
  return { damageMultiplier: 1 + value, radiusMultiplier: 1 + value };
}

export function freezePoisons(synergies: SynergyReader, now: number): boolean {
  return synergies.isActive(SYNERGY_IDS.chainReaction, now);
}
