import { describe, expect, it } from 'vitest';
import { INTERRUPTING_CONTROL_MS, InterruptionWatch, interruptsWindup } from '@/core/interruption';

describe('interruptsWindup', () => {
  it('lets a knockback flinch keep the windup', () => {
    expect(interruptsWindup(90)).toBe(false);
  });

  it('cancels the windup from a real stun or freeze', () => {
    expect(interruptsWindup(INTERRUPTING_CONTROL_MS)).toBe(true);
    expect(interruptsWindup(300)).toBe(true);
  });
});

describe('InterruptionWatch', () => {
  it('does not report an interruption on the first look', () => {
    expect(new InterruptionWatch().check({ interruptions: 3 })).toBe(false);
  });

  it('keeps reporting nothing while the enemy acts every frame, however slow the frames', () => {
    const watch = new InterruptionWatch();
    const enemy = { interruptions: 0 };
    watch.check(enemy);
    for (let frame = 0; frame < 10; frame++) expect(watch.check(enemy)).toBe(false);
  });

  it('reports once after the enemy was controlled', () => {
    const watch = new InterruptionWatch();
    const enemy = { interruptions: 0 };
    watch.check(enemy);
    enemy.interruptions++;
    expect(watch.check(enemy)).toBe(true);
    expect(watch.check(enemy)).toBe(false);
  });
});
