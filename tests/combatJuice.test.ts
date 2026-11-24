import { describe, expect, it } from 'vitest';
import { BALANCE } from '@/config/balance';
import { HitStopClock, heroHurtHitStopMs, hitImpact, hitWeight, shakeIntensity, sparkAngles } from '@/core/combatJuice';

const JUICE = BALANCE.combatJuice;
const ALL_ON = { screenShake: true, hitStop: true };
const HIT_STOP_OFF = { screenShake: true, hitStop: false };

describe('combat juice', () => {
  describe('hit weight', () => {
    it('ranks a plain hit as light and a critical as crit', () => {
      expect(hitWeight({ crit: false, killed: false, eliteOrBoss: false })).toBe('light');
      expect(hitWeight({ crit: true, killed: false, eliteOrBoss: false })).toBe('crit');
    });

    it('treats any killing blow as a kill, heavier on elites and bosses', () => {
      expect(hitWeight({ crit: true, killed: true, eliteOrBoss: false })).toBe('kill');
      expect(hitWeight({ crit: false, killed: true, eliteOrBoss: true })).toBe('heavyKill');
    });
  });

  describe('hit impact', () => {
    it('keeps every player hit-stop between 40 and 80 ms', () => {
      for (const ms of [JUICE.hitStopMs.light, JUICE.hitStopMs.crit, JUICE.hitStopMs.kill, JUICE.hitStopMs.heavyKill]) {
        expect(ms).toBeGreaterThanOrEqual(40);
        expect(ms).toBeLessThanOrEqual(80);
      }
    });

    it('grows hit-stop, sparks and number size with the weight of the blow', () => {
      const light = hitImpact({ crit: false, killed: false, eliteOrBoss: false }, ALL_ON);
      const heavy = hitImpact({ crit: false, killed: true, eliteOrBoss: true }, ALL_ON);
      expect(heavy.hitStopMs).toBeGreaterThan(light.hitStopMs);
      expect(heavy.sparks).toBeGreaterThan(light.sparks);
      expect(heavy.numberSize).toBeGreaterThan(light.numberSize);
    });

    it('does not shake on light hits so rapid fire stays readable', () => {
      expect(hitImpact({ crit: false, killed: false, eliteOrBoss: false }, ALL_ON).shake).toBeNull();
      expect(hitImpact({ crit: true, killed: false, eliteOrBoss: false }, ALL_ON).shake).not.toBeNull();
    });

    it('never shakes when the player turned screen shake off', () => {
      expect(hitImpact({ crit: true, killed: true, eliteOrBoss: true }, { screenShake: false, hitStop: true }).shake).toBeNull();
    });

    it('never freezes when the player turned hit-stop off, but keeps sparks, numbers and shake', () => {
      const impact = hitImpact({ crit: true, killed: true, eliteOrBoss: true }, HIT_STOP_OFF);
      expect(impact.hitStopMs).toBe(0);
      expect(impact.sparks).toBe(JUICE.sparks.heavyKill);
      expect(impact.numberSize).toBe(JUICE.damageNumber.size.heavyKill);
      expect(impact.shake).toEqual(JUICE.shake.heavyKill);
    });

    it('freezes when the hero is hurt only while hit-stop is on', () => {
      expect(heroHurtHitStopMs(ALL_ON)).toBe(JUICE.hitStopMs.heroHurt);
      expect(heroHurtHitStopMs(HIT_STOP_OFF)).toBe(0);
    });

    it('converts shake pixels into a camera fraction', () => {
      expect(shakeIntensity({ durationMs: 90, pixels: 2 }, 480)).toBeCloseTo(2 / 480);
    });
  });

  describe('spark angles', () => {
    it('sprays away from the attacker', () => {
      const range = sparkAngles(0, 0, 10, 0);
      expect(range.minDegrees).toBeCloseTo(-JUICE.sparkSpreadDegrees / 2);
      expect(range.maxDegrees).toBeCloseTo(JUICE.sparkSpreadDegrees / 2);
    });

    it('sprays downward when the hit comes from above', () => {
      const range = sparkAngles(0, 0, 0, 10);
      expect((range.minDegrees + range.maxDegrees) / 2).toBeCloseTo(90);
    });

    it('bursts in every direction when the attacker is on top of the target', () => {
      expect(sparkAngles(5, 5, 5, 5)).toEqual({ minDegrees: 0, maxDegrees: 360 });
    });
  });

  describe('hit-stop clock', () => {
    it('freezes for the requested time', () => {
      const clock = new HitStopClock(100);
      expect(clock.request(1000, 40)).toBe(true);
      expect(clock.isFrozen(1039)).toBe(true);
      expect(clock.isFrozen(1040)).toBe(false);
    });

    it('does not chain freezes when many hits land in the same frame', () => {
      const clock = new HitStopClock(100);
      clock.request(1000, 40);
      expect(clock.request(1000, 40)).toBe(false);
      expect(clock.request(1020, 40)).toBe(false);
      expect(clock.isFrozen(1040)).toBe(false);
    });

    it('lets a heavier blow stretch the current freeze, counted from its start', () => {
      const clock = new HitStopClock(100);
      clock.request(1000, 40);
      expect(clock.request(1030, 80)).toBe(true);
      expect(clock.isFrozen(1079)).toBe(true);
      expect(clock.isFrozen(1080)).toBe(false);
    });

    it('ignores equal or lighter hits during the cooldown after a freeze', () => {
      const clock = new HitStopClock(100);
      clock.request(1000, 60);
      expect(clock.request(1100, 40)).toBe(false);
      expect(clock.request(1100, 60)).toBe(false);
      expect(clock.request(1160, 40)).toBe(true);
    });

    it('lets a kill through the cooldown of a lighter hit', () => {
      const clock = new HitStopClock(100);
      clock.request(1000, 40);
      expect(clock.request(1050, 70)).toBe(true);
      expect(clock.isFrozen(1119)).toBe(true);
    });

    it('stops freezing when cancelled', () => {
      const clock = new HitStopClock(100);
      clock.request(1000, 80);
      clock.cancel();
      expect(clock.isFrozen(1010)).toBe(false);
      expect(clock.request(1010, 40)).toBe(true);
    });

    it('ignores empty requests', () => {
      expect(new HitStopClock(100).request(1000, 0)).toBe(false);
    });
  });
});
