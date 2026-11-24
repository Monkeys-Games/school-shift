import { describe, expect, it } from 'vitest';
import synergies from '@/data/synergies.json';
import type { SynergyDef } from '@/data/types';
import {
  coverBonus,
  critMultiplierBonus,
  minefieldDamage,
  projectileDamageMultiplier,
  ringCocktailExplosion,
  type EnemyMark,
  type SynergyTarget,
} from '@/systems/SynergyEffects';
import { SYNERGY_IDS } from '@/systems/SynergySystem';

const CATALOG = synergies as SynergyDef[];

function reader(activeIds: string[]) {
  return {
    isActive: (id: string) => activeIds.includes(id),
    definition: (id: string) => CATALOG.find((synergy) => synergy.id === id),
  };
}

function target(options: { marks?: EnemyMark[]; controlled?: boolean; stunned?: boolean } = {}): SynergyTarget {
  return {
    hasMark: (mark) => options.marks?.includes(mark) ?? false,
    controlado: () => options.controlled ?? false,
    isStunned: () => options.stunned ?? false,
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
});
