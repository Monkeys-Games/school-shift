import { describe, expect, it } from 'vitest';
import { arrowHead, explosionAnim, explosionScale, fxEra, lengthInsideBounds, projectileAnim, smearPlacement, sparkAnim } from '@/core/combatFx';

describe('combat fx', () => {
  describe('animation names from the fx atlas', () => {
    it('maps the run era to the lowercase atlas era', () => {
      expect(fxEra('PASSADO')).toBe('passado');
      expect(fxEra('FUTURO')).toBe('futuro');
    });

    it('picks chalk chips in the past and glitch sparks in the future', () => {
      expect(sparkAnim('PASSADO')).toBe('fx05_passado_faiscas');
      expect(sparkAnim('FUTURO')).toBe('fx05_futuro_faiscas');
    });

    it('picks the explosion of the current era', () => {
      expect(explosionAnim('FUTURO')).toBe('fx08_futuro_explosao');
    });

    it('turns the arrow into a bolt and the rune orb into a data orb in the future', () => {
      expect(projectileAnim('bolt', 'PASSADO')).toBe('fx07_passado_flecha');
      expect(projectileAnim('bolt', 'FUTURO')).toBe('fx07_futuro_raio');
      expect(projectileAnim('orb', 'PASSADO')).toBe('fx07_passado_orbe_runico');
      expect(projectileAnim('orb', 'FUTURO')).toBe('fx07_futuro_orbe_dados');
    });

    it('keeps the sound wave name in both eras', () => {
      expect(projectileAnim('soundWave', 'PASSADO')).toBe('fx07_passado_onda_sonora');
      expect(projectileAnim('soundWave', 'FUTURO')).toBe('fx07_futuro_onda_sonora');
    });
  });

  describe('smear placement', () => {
    it('centers the smear halfway along the swing reach', () => {
      const p = smearPlacement(100, 50, 1, 0, 20);
      expect(p.x).toBeCloseTo(110);
      expect(p.y).toBeCloseTo(50);
    });

    it('accepts a direction that is not normalized', () => {
      const p = smearPlacement(0, 0, 0, -5, 20);
      expect(p.x).toBeCloseTo(0);
      expect(p.y).toBeCloseTo(-10);
    });

    it('scales with reach but stays readable on short and long swings', () => {
      expect(smearPlacement(0, 0, 1, 0, 16).scale).toBeCloseTo(1);
      expect(smearPlacement(0, 0, 1, 0, 4).scale).toBeCloseTo(0.75);
      expect(smearPlacement(0, 0, 1, 0, 80).scale).toBeCloseTo(1.5);
    });
  });

  describe('explosion scale', () => {
    it('makes the 32 px explosion cover the damage diameter', () => {
      expect(explosionScale(16)).toBeCloseTo(1);
      expect(explosionScale(40)).toBeCloseTo(2.5);
    });
  });

  describe('arrow head', () => {
    it('puts the tip at the end of the arrow and both wings behind it', () => {
      const [tip, left, right] = arrowHead(0, 0, 100, 0, 10);
      expect(tip).toEqual({ x: 100, y: 0 });
      expect(left.x).toBeLessThan(100);
      expect(right.x).toBeLessThan(100);
      expect(left.y).toBeCloseTo(-right.y);
    });
  });

  describe('length inside bounds', () => {
    const room = { x: 0, y: 0, width: 200, height: 100 };

    it('stops the line where the body would touch the wall', () => {
      expect(lengthInsideBounds(150, 50, 1, 0, room, 6)).toBeCloseTo(44);
      expect(lengthInsideBounds(50, 50, 0, -1, room, 6)).toBeCloseTo(44);
    });

    it('stops a diagonal at the first wall it reaches', () => {
      expect(lengthInsideBounds(100, 50, 3, 4, room, 0)).toBeCloseTo(62.5);
    });

    it('returns zero for a body already against the wall or without direction', () => {
      expect(lengthInsideBounds(198, 50, 1, 0, room, 6)).toBe(0);
      expect(lengthInsideBounds(100, 50, 0, 0, room, 6)).toBe(0);
    });
  });
});
