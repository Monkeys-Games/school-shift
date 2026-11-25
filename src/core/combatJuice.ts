import { BALANCE } from '@/config/balance';

export type HitWeight = 'light' | 'crit' | 'kill' | 'heavyKill';

export interface HitReport {
  crit: boolean;
  killed: boolean;
  eliteOrBoss: boolean;
}

export interface ShakeSpec {
  durationMs: number;
  pixels: number;
}

export interface HitImpact {
  weight: HitWeight;
  hitStopMs: number;
  shake: ShakeSpec | null;
  sparks: number;
  numberSize: number;
}

export interface JuiceOptions {
  screenShake: boolean;
  hitStop: boolean;
}

export interface AngleRange {
  minDegrees: number;
  maxDegrees: number;
}

const JUICE = BALANCE.combatJuice;
const FULL_CIRCLE: AngleRange = { minDegrees: 0, maxDegrees: 360 };

export function hitWeight(report: HitReport): HitWeight {
  if (report.killed) return report.eliteOrBoss ? 'heavyKill' : 'kill';
  return report.crit ? 'crit' : 'light';
}

export function hitImpact(report: HitReport, options: JuiceOptions): HitImpact {
  const weight = hitWeight(report);
  return {
    weight,
    hitStopMs: options.hitStop ? JUICE.hitStopMs[weight] : 0,
    shake: options.screenShake ? JUICE.shake[weight] : null,
    sparks: JUICE.sparks[weight],
    numberSize: JUICE.damageNumber.size[weight],
  };
}

export function heroHurtHitStopMs(options: JuiceOptions): number {
  return options.hitStop ? JUICE.hitStopMs.heroHurt : 0;
}

export function sparkAngles(fromX: number, fromY: number, toX: number, toY: number): AngleRange {
  const dx = toX - fromX;
  const dy = toY - fromY;
  if (dx === 0 && dy === 0) return FULL_CIRCLE;
  const center = (Math.atan2(dy, dx) * 180) / Math.PI;
  const half = JUICE.sparkSpreadDegrees / 2;
  return { minDegrees: center - half, maxDegrees: center + half };
}

export function shakeIntensity(shake: ShakeSpec, viewWidth: number): number {
  return shake.pixels / viewWidth;
}

export class HitStopClock {
  private startedAt = -Infinity;
  private until = -Infinity;
  private lastMs = 0;

  constructor(private readonly cooldownMs: number = JUICE.hitStopCooldownMs) {}

  request(now: number, ms: number): boolean {
    if (ms <= 0) return false;
    if (this.isFrozen(now)) return this.extend(ms);
    if (now < this.until + this.cooldownMs && ms <= this.lastMs) return false;
    this.startedAt = now;
    this.until = now + ms;
    this.lastMs = ms;
    return true;
  }

  isFrozen(now: number): boolean {
    return now < this.until;
  }

  cancel(): void {
    this.until = -Infinity;
    this.lastMs = 0;
  }

  private extend(ms: number): boolean {
    if (ms <= this.lastMs) return false;
    this.until = this.startedAt + ms;
    this.lastMs = ms;
    return true;
  }
}
