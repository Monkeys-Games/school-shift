import { describe, expect, it } from 'vitest';
import { BALANCE } from '@/config/balance';
import { SFX, SFX_IDS, SfxRouter, type SfxId } from '@/core/sfx';
import { zzfxSamples } from '@/core/zzfx';
import { recordingBus } from './helpers';

function setup() {
  const { bus } = recordingBus();
  const played: SfxId[] = [];
  const stopped: SfxId[] = [];
  let clock = 0;
  const router = new SfxRouter(bus, { play: (id) => played.push(id), stop: (id) => stopped.push(id) }, () => clock);
  return {
    bus,
    played,
    stopped,
    router,
    advance: (ms: number) => (clock += ms),
  };
}

const hit = { alvo: null, dano: 5, crit: false, x: 0, y: 0 };

describe('zzfx samples', () => {
  it('lasts attack + sustain + release seconds', () => {
    const samples = zzfxSamples([1, 0, 440, 0.1, 0.2, 0.3], 1000);
    expect(samples.length).toBe(600);
  });

  it('is deterministic without randomness and stays within the volume', () => {
    const params = [1, 0, 300, 0, 0.05, 0.1, 2, 1, 1];
    const first = zzfxSamples(params, 8000);
    expect(Array.from(zzfxSamples(params, 8000))).toEqual(Array.from(first));
    expect(Math.max(...first.map(Math.abs))).toBeLessThanOrEqual(1);
  });

  it('generates every catalog sound as short, finite, audible audio', () => {
    for (const id of SFX_IDS) {
      const samples = zzfxSamples(SFX[id].zzfx, 22050, () => 0.5);
      const seconds = samples.length / 22050;
      expect(seconds, id).toBeGreaterThan(0.01);
      expect(seconds, id).toBeLessThan(1.5);
      expect(samples.every(Number.isFinite), id).toBe(true);
      expect(Math.max(...samples.map(Math.abs)), id).toBeGreaterThan(0.01);
    }
  });
});

describe('sfx catalog', () => {
  it('covers at least the 20 essential sounds of C-04', () => {
    expect(SFX_IDS.length).toBeGreaterThanOrEqual(20);
  });

  it('points every sound at a GDD line', () => {
    for (const id of SFX_IDS) expect(SFX[id].gddId, id).toMatch(/^(SFX\d{2}|FX\d{2})$/);
  });
});

describe('sfx router', () => {
  it('plays the Left Shift exit, return and denial', () => {
    const { bus, played } = setup();
    bus.emit('time:freezeStart');
    bus.emit('time:returnStart');
    bus.emit('time:shiftDenied', { reason: 'gizInsuficiente' });
    expect(played).toEqual(['shiftExit', 'shiftReturn', 'shiftDenied']);
  });

  it('stays quiet when the Shift was ignored, not refused', () => {
    const { bus, played } = setup();
    bus.emit('time:shiftDenied', { reason: 'antiDuploToque' });
    bus.emit('time:shiftDenied', { reason: 'transicao' });
    expect(played).toEqual([]);
  });

  it('chimes only when the chalk meter becomes full', () => {
    const { bus, played } = setup();
    const max = BALANCE.giz.max;
    bus.emit('giz:changed', { valor: max - 1, desperdicio: 0 });
    bus.emit('giz:changed', { valor: max, desperdicio: 0 });
    bus.emit('giz:changed', { valor: max, desperdicio: 3 });
    bus.emit('giz:changed', { valor: 0, desperdicio: 0 });
    bus.emit('giz:changed', { valor: max, desperdicio: 0 });
    expect(played).toEqual(['chalkFull', 'chalkFull']);
  });

  it('poofs the leaving hero, whooshes the new one and dings a Perfect Swap', () => {
    const { bus, played } = setup();
    bus.emit('party:swapOut', { heroId: 'cida' });
    bus.emit('party:swapIn', { heroId: 'kenji', perfect: true, forced: false });
    expect(played).toEqual(['chalkPoof', 'swap', 'perfectSwap']);
  });

  it('ignores a swap to the hero already on the field', () => {
    const { bus, played } = setup();
    bus.emit('party:swapDenied', { reason: 'mesmoHeroi' });
    bus.emit('party:swapDenied', { reason: 'cooldown' });
    expect(played).toEqual(['swapDenied']);
  });

  it('switches attack and enemy death sounds with the era', () => {
    const { bus, played } = setup();
    bus.emit('player:attack');
    bus.emit('enemy:killed', { enemyId: 'e01', elite: false });
    bus.emit('era:changed', { era: 'FUTURO' });
    bus.emit('player:attack');
    bus.emit('enemy:killed', { enemyId: 'e04', elite: false });
    expect(played).toEqual(['attackPast', 'enemyDeathPast', 'attackFuture', 'enemyDeathFuture']);
  });

  it('plays the impact once per hit, adding the crit ring on criticals', () => {
    const { bus, played, advance } = setup();
    bus.emit('player:hit', hit);
    advance(100);
    bus.emit('player:hit', { ...hit, crit: true });
    bus.emit('player:crit', { ...hit, crit: true });
    expect(played).toEqual(['impact', 'impact', 'crit']);
  });

  it('throttles rapid repeats of the same sound', () => {
    const { bus, played, advance } = setup();
    bus.emit('player:hit', hit);
    advance(10);
    bus.emit('player:hit', hit);
    advance(SFX.impact.minGapMs);
    bus.emit('player:hit', hit);
    expect(played).toEqual(['impact', 'impact']);
  });

  it('loops the roulette ratchet from spin until the brake', () => {
    const { bus, played, stopped } = setup();
    bus.emit('roulette:spinStart');
    expect(stopped).toEqual([]);
    bus.emit('roulette:brake');
    expect(stopped).toEqual(['rouletteSpin']);
    bus.emit('roulette:stopped');
    bus.emit('buffs:granted', { ids: ['b01'] });
    expect(played).toEqual(['rouletteSpin', 'rouletteBrake', 'rouletteStop', 'buffGranted']);
    expect(SFX.rouletteSpin.loop).toBe(true);
  });

  it('never leaves the ratchet looping after the class ends', () => {
    const { bus, stopped } = setup();
    bus.emit('roulette:spinStart');
    bus.emit('time:returnStart');
    expect(stopped).toEqual(['rouletteSpin']);
  });

  it('clicks on menu navigation and confirmation', () => {
    const { bus, played, advance } = setup();
    bus.emit('ui:navigate');
    advance(100);
    bus.emit('ui:confirm');
    expect(played).toEqual(['uiMove', 'uiConfirm']);
  });

  it('stops listening after dispose', () => {
    const { bus, played, router } = setup();
    router.dispose();
    bus.emit('player:dash');
    expect(played).toEqual([]);
  });
});
