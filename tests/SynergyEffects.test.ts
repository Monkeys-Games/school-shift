import { describe, expect, it } from 'vitest';
import synergies from '@/data/synergies.json';
import type { SynergyDef } from '@/data/types';
import {
  areaBonus,
  assemblyLineExplosion,
  coverBonus,
  critMultiplierBonus,
  freezePoisons,
  guardianWaveRadiusMultiplier,
  iceWallStrike,
  killZoneExplosion,
  minefieldDamage,
  partyDamageMultiplier,
  projectileDamageMultiplier,
  ringCocktailExplosion,
  shatterHit,
  siegeBleed,
  volleyRangeMultiplier,
  type EnemyMark,
  type SynergyTarget,
} from '@/systems/SynergyEffects';
import { SYNERGY_IDS } from '@/systems/SynergySystem';

const CATALOG = synergies as SynergyDef[];

function reader(activeIds: string[], boosted: Record<string, number> = {}) {
  return {
    isActive: (id: string) => activeIds.includes(id),
    definition: (id: string) => CATALOG.find((synergy) => synergy.id === id),
    rangeMultiplier: (id: string) => (activeIds.includes(id) ? (boosted[id] ?? 1) : 1),
  };
}

function target(options: { marks?: EnemyMark[]; controlled?: boolean; stunned?: boolean; frozen?: boolean } = {}): SynergyTarget {
  return {
    hasMark: (mark) => options.marks?.includes(mark) ?? false,
    controlado: () => options.controlled ?? options.frozen ?? false,
    isStunned: () => options.stunned ?? false,
    isFrozen: () => options.frozen ?? false,
  };
}

describe('SynergyEffects', () => {
  it('Gelo Quebrado adds crit damage only for Duda against controlled enemies', () => {
    const active = reader([SYNERGY_IDS.brokenIce]);
    expect(critMultiplierBonus(active, 'duda', target({ controlled: true }), 0)).toBeCloseTo(0.5);
    expect(critMultiplierBonus(active, 'duda', target(), 0)).toBe(0);
    expect(critMultiplierBonus(active, 'cida', target({ controlled: true }), 0)).toBe(0);
    expect(critMultiplierBonus(reader([]), 'duda', target({ controlled: true }), 0)).toBe(0);
  });

  it('Alvo Marcado and Alvo Parado stack on projectile damage', () => {
    const both = reader([SYNERGY_IDS.markedTarget, SYNERGY_IDS.stillTarget]);
    expect(projectileDamageMultiplier(both, target({ marks: ['taunted'] }), 0)).toBeCloseTo(1.25);
    expect(projectileDamageMultiplier(both, target({ stunned: true }), 0)).toBeCloseTo(1.3);
    expect(projectileDamageMultiplier(both, target({ marks: ['taunted'], stunned: true }), 0)).toBeCloseTo(1.55);
    expect(projectileDamageMultiplier(reader([]), target({ marks: ['taunted'], stunned: true }), 0)).toBe(1);
  });

  it('Cobertura doubles the push of the Investida and adds a stun', () => {
    expect(coverBonus(reader([SYNERGY_IDS.cover]), 0)).toEqual({ pushMultiplier: 2, stunMs: 500 });
    expect(coverBonus(reader([]), 0)).toEqual({ pushMultiplier: 1, stunMs: 0 });
  });

  it('Campo Minado damages only enemies with embedded shots', () => {
    const active = reader([SYNERGY_IDS.minefield]);
    expect(minefieldDamage(active, target({ marks: ['embeddedShots'] }), 0)).toBe(10);
    expect(minefieldDamage(active, target(), 0)).toBe(0);
  });

  it('Coquetel no Ringue explodes only poisoned enemies', () => {
    const active = reader([SYNERGY_IDS.ringCocktail]);
    expect(ringCocktailExplosion(active, target({ marks: ['poisoned'] }), 0)).toEqual({ damage: 20, radius: 32 });
    expect(ringCocktailExplosion(active, target(), 0)).toBeNull();
    expect(ringCocktailExplosion(reader([]), target({ marks: ['poisoned'] }), 0)).toBeNull();
  });

  it('Muralha de Gelo freezes and hurts only enemies already slowed or frozen', () => {
    const active = reader([SYNERGY_IDS.iceWall]);
    expect(iceWallStrike(active, target({ controlled: true }), 0)).toEqual({ damage: 20, freezeMs: 1000 });
    expect(iceWallStrike(active, target(), 0)).toBeNull();
    expect(iceWallStrike(reader([]), target({ controlled: true }), 0)).toBeNull();
  });

  it('Compasso Total widens the Investida of Muralha de Gelo', () => {
    expect(guardianWaveRadiusMultiplier(reader([SYNERGY_IDS.iceWall], { [SYNERGY_IDS.iceWall]: 1.5 }), 0)).toBeCloseTo(1.5);
    expect(guardianWaveRadiusMultiplier(reader([SYNERGY_IDS.iceWall]), 0)).toBe(1);
  });

  it('Cerco Fechado raises the taunted bonus to 40% without adding to Alvo Marcado', () => {
    const taunted = target({ marks: ['taunted'] });
    expect(projectileDamageMultiplier(reader([SYNERGY_IDS.closedSiege]), taunted, 0)).toBeCloseTo(1.4);
    expect(projectileDamageMultiplier(reader([SYNERGY_IDS.closedSiege, SYNERGY_IDS.markedTarget]), taunted, 0)).toBeCloseTo(1.4);
  });

  it('Cerco Fechado makes the Rajada bleed and Compasso Total extends its range', () => {
    expect(siegeBleed(reader([SYNERGY_IDS.closedSiege]), 0)).toEqual({ damagePerSecond: 3, durationMs: 3000 });
    expect(siegeBleed(reader([]), 0)).toBeNull();
    expect(volleyRangeMultiplier(reader([SYNERGY_IDS.closedSiege], { [SYNERGY_IDS.closedSiege]: 1.5 }), 0)).toBeCloseTo(1.5);
  });

  it('Zona de Abate explodes enemies with embedded shots', () => {
    const active = reader([SYNERGY_IDS.killZone]);
    expect(killZoneExplosion(active, target({ marks: ['embeddedShots'] }), 0)).toEqual({ damage: 25, radius: 40 });
    expect(killZoneExplosion(active, target(), 0)).toBeNull();
    expect(killZoneExplosion(reader([SYNERGY_IDS.killZone], { [SYNERGY_IDS.killZone]: 1.5 }), target({ marks: ['embeddedShots'] }), 0)).toEqual({ damage: 25, radius: 60 });
  });

  it('Estilhaço shatters a frozen enemy only on a crit from Duda', () => {
    const active = reader([SYNERGY_IDS.shatter]);
    const frozen = target({ frozen: true });
    expect(shatterHit(active, 'duda', frozen, true, 0)).toEqual({ damage: 30, radius: 32, slow: 0.3, slowMs: 2000 });
    expect(shatterHit(active, 'duda', frozen, false, 0)).toBeNull();
    expect(shatterHit(active, 'kenji', frozen, true, 0)).toBeNull();
    expect(shatterHit(active, 'duda', target({ controlled: true }), true, 0)).toBeNull();
  });

  it('Linha de Montagem explodes poisoned or stunned enemies and gives them the Alvo Parado bonus', () => {
    const active = reader([SYNERGY_IDS.assemblyLine]);
    expect(assemblyLineExplosion(active, target({ marks: ['poisoned'] }), 0)).toEqual({ damage: 20, radius: 32 });
    expect(assemblyLineExplosion(active, target({ stunned: true }), 0)).toEqual({ damage: 20, radius: 32 });
    expect(assemblyLineExplosion(active, target(), 0)).toBeNull();
    expect(projectileDamageMultiplier(active, target({ marks: ['poisoned'] }), 0)).toBeCloseTo(1.3);
    expect(projectileDamageMultiplier(active, target(), 0)).toBe(1);
  });

  it('Ciclo Completo adds 25% damage to the whole party', () => {
    expect(partyDamageMultiplier(reader([SYNERGY_IDS.fullCycle]), 0)).toBeCloseTo(1.25);
    expect(partyDamageMultiplier(reader([]), 0)).toBe(1);
  });

  it('Reação em Cadeia boosts explosions and areas and makes the freeze poison', () => {
    expect(areaBonus(reader([SYNERGY_IDS.chainReaction]), 0)).toEqual({ damageMultiplier: 1.5, radiusMultiplier: 1.5 });
    expect(areaBonus(reader([]), 0)).toEqual({ damageMultiplier: 1, radiusMultiplier: 1 });
    expect(freezePoisons(reader([SYNERGY_IDS.chainReaction]), 0)).toBe(true);
    expect(freezePoisons(reader([]), 0)).toBe(false);
  });
});
