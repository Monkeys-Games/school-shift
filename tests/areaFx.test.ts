import { describe, expect, it } from 'vitest';
import { AREA_FX, areaFxKey, areaScale, CONE_OPENINGS_DEG, drawnRadius, isMeasuredArea, nearestOpening, outroStartMs, referenceKey, segmentLength, zoneKeys } from '@/core/areaFx';
import drawnRadii from '@/core/areaFxRadii.json';

describe('area fx catalog', () => {
  it('names era effects with the era and shared effects without it', () => {
    expect(areaFxKey('shockwave', 'PASSADO')).toBe('fx15_passado_onda_choque');
    expect(areaFxKey('shockwave', 'FUTURO')).toBe('fx15_futuro_onda_choque');
    expect(areaFxKey('enemySwing', 'FUTURO')).toBe('fx25_golpe_inimigo');
  });

  it('ends looping effects with _idle so the atlas loader repeats them', () => {
    expect(areaFxKey('frontShield', 'PASSADO')).toBe('fx16_passado_escudo_idle');
    expect(areaFxKey('laser', 'PASSADO')).toBe('fx33_laser_idle');
  });

  it('pairs each zone with an intro key and its loop', () => {
    expect(zoneKeys('runeCircle', 'PASSADO')).toEqual({ intro: 'fx19_passado_circulo_runico', idle: 'fx19_passado_circulo_runico_idle' });
  });

  it('matches every key in the art sheet', () => {
    const keys = Object.keys(AREA_FX).map((id) => areaFxKey(id as keyof typeof AREA_FX, 'PASSADO'));
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.every((k) => /^fx(1[5-9]|2\d|3\d)_/.test(k))).toBe(true);
  });
});

describe('area fx placement', () => {
  it('scales the sprite so it covers exactly the rule radius', () => {
    expect(areaScale(56, drawnRadius('sanctuary'))).toBe(1);
    expect(areaScale(56, drawnRadius('cauldron')) * drawnRadius('cauldron')).toBeCloseTo(56);
    expect(areaScale(16, drawnRadius('toxicPuddle')) * drawnRadius('toxicPuddle')).toBe(16);
    expect(areaScale(72, drawnRadius('runeCircle')) * drawnRadius('runeCircle')).toBeCloseTo(72);
  });

  it('measures the flask burst by its explosion, not by the last sparks', () => {
    expect(drawnRadius('flaskBurst')).toBe(16);
  });

  it('takes every area radius from the art generator, never from a hand table', () => {
    const ids = Object.keys(AREA_FX) as (keyof typeof AREA_FX)[];
    for (const id of ids.filter(isMeasuredArea)) {
      expect(drawnRadius(id), id).toBeGreaterThan(0);
      expect(drawnRadius(id), id).toBeLessThanOrEqual(AREA_FX[id].framePx / 2);
      expect(Object.keys(drawnRadii), id).toContain(referenceKey(id));
    }
  });

  it('starts the outro so it ends with the zone, never before the intro finishes', () => {
    expect(outroStartMs(3000, 240, 240)).toBe(2760);
    expect(outroStartMs(300, 240, 240)).toBe(240);
  });

  it('measures segments end to end', () => {
    expect(segmentLength(0, 0, 3, 4)).toBe(5);
  });
});

describe('loop-only zones', () => {
  it('uses the loop key itself for zones drawn only as a loop', () => {
    expect(AREA_FX.shadowPool.loops).toBe(true);
    expect(areaFxKey('shadowPool', 'PASSADO')).toBe('fx32_poca_sombra_idle');
    expect(areaFxKey('electricTrail', 'FUTURO')).toBe('fx34_rastro_eletrico_idle');
  });
});

describe('cone opening variants', () => {
  const half = (deg: number) => (deg / 2) * (Math.PI / 180);

  it('picks the drawn opening closest to the enemy cone', () => {
    expect(nearestOpening(CONE_OPENINGS_DEG, half(120))).toBe(120);
    expect(nearestOpening(CONE_OPENINGS_DEG, half(90))).toBe(90);
    expect(nearestOpening(CONE_OPENINGS_DEG, half(144))).toBe(144);
    expect(nearestOpening(CONE_OPENINGS_DEG, half(100))).toBe(90);
  });

  it('names the swing and the cone warning by their opening', () => {
    expect(areaFxKey('enemySwing', 'PASSADO', half(120))).toBe('fx25_golpe_inimigo_120');
    expect(areaFxKey('coneWarning', 'FUTURO', half(144))).toBe('fx26_aviso_cone_144');
  });

  it('ignores the opening for effects drawn with a single shape', () => {
    expect(areaFxKey('shockwave', 'PASSADO', half(90))).toBe('fx15_passado_onda_choque');
  });
});
