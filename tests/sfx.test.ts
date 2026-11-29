import { describe, expect, it } from 'vitest';
import { BALANCE } from '@/config/balance';
import { SFX, SFX_IDS, SfxRouter, type SfxCue, type SfxId } from '@/core/sfx';
import type { SfxLayer } from '@/core/attackSounds';
import { SKILL_SOUNDS } from '@/core/skillSounds';
import { zzfxSamples } from '@/core/zzfx';
import { recordingBus } from './helpers';

function setup() {
  const { bus } = recordingBus();
  const played: SfxId[] = [];
  const cues: (SfxCue & { id: SfxId })[] = [];
  let clock = 0;
  const router = new SfxRouter(
    bus,
    {
      play: (id, cue = {}) => {
        played.push(id);
        cues.push({ id, ...cue });
      },
    },
    () => clock,
  );
  return {
    bus,
    played,
    cues,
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
    bus.emit('player:attack', { heroId: 'kenji', comboStep: 0 });
    bus.emit('enemy:killed', { enemyId: 'e01', elite: false });
    bus.emit('era:changed', { era: 'FUTURO' });
    bus.emit('player:attack', { heroId: 'kenji', comboStep: 0 });
    bus.emit('enemy:killed', { enemyId: 'e04', elite: false });
    expect(played).toEqual(['bowString', 'arrowWhoosh', 'enemyDeathPast', 'laserShot', 'enemyDeathFuture']);
  });

  it('gives each hero a different weapon sound in each era', () => {
    const heroes = ['cida', 'kenji', 'livia', 'duda', 'bene', 'rafa', 'tati', 'jonas'] as const;
    const signatures = new Set<string>();
    for (const era of ['PASSADO', 'FUTURO'] as const) {
      for (const heroId of heroes) {
        const { bus, played } = setup();
        bus.emit('era:changed', { era });
        bus.emit('player:attack', { heroId, comboStep: 0 });
        signatures.add(played.join('+'));
      }
    }
    expect(signatures.size).toBe(heroes.length * 2);
  });

  it('sticks the arrow into the enemy when Kenji hits, and thuds for melee heroes', () => {
    const { bus, played, advance } = setup();
    bus.emit('player:attack', { heroId: 'kenji', comboStep: 0 });
    bus.emit('player:hit', hit);
    advance(100);
    bus.emit('party:swapIn', { heroId: 'cida', perfect: false, forced: false });
    bus.emit('player:hit', hit);
    expect(played).toContain('arrowThunk');
    expect(played.slice(-2)).toEqual(['impact', 'impactSnap']);
  });

  it('plays the weapon sound on the strike frame of the animation', () => {
    const { bus, cues } = setup();
    bus.emit('player:attack', { heroId: 'cida', comboStep: 0 });
    expect(cues.map((c) => c.delayMs)).toEqual([200, 200]);
  });

  it('plays the melee hit on the strike frame, not before the swing', () => {
    const { bus, cues, advance } = setup();
    bus.emit('player:swing', { heroId: 'cida' });
    bus.emit('player:hit', hit);
    bus.emit('player:attack', { heroId: 'cida', comboStep: 0 });
    const strike = cues.find((c) => c.id === 'shieldThump')?.delayMs;
    expect(cues.filter((c) => c.id === 'impact' || c.id === 'impactSnap').map((c) => c.delayMs)).toEqual([strike, strike]);
    advance(150);
    bus.emit('player:crit', { ...hit, crit: true });
    expect(cues.filter((c) => c.id === 'crit').map((c) => c.delayMs)).toEqual([50]);
  });

  it('plays a projectile hit as it lands when the strike frame has passed', () => {
    const { bus, cues, advance } = setup();
    bus.emit('player:swing', { heroId: 'kenji' });
    bus.emit('player:attack', { heroId: 'kenji', comboStep: 0 });
    advance(400);
    bus.emit('player:hit', hit);
    expect(cues.find((c) => c.id === 'arrowThunk')?.delayMs).toBe(0);
  });

  it('makes the last hit of a combo deeper', () => {
    const { bus, cues, advance } = setup();
    bus.emit('player:attack', { heroId: 'duda', comboStep: 0 });
    advance(100);
    bus.emit('player:attack', { heroId: 'duda', comboStep: 2 });
    expect(cues[0]?.rate).toBe(1);
    expect(cues[1]?.rate).toBeLessThan(1);
  });

  it('strums the lute from the low string to the high one', () => {
    const { bus, cues } = setup();
    bus.emit('player:attack', { heroId: 'rafa', comboStep: 0 });
    const plucks = cues.filter((c) => c.id === 'lutePluck');
    expect(plucks).toHaveLength(4);
    for (let i = 1; i < plucks.length; i++) {
      expect(plucks[i]!.delayMs!).toBeGreaterThan(plucks[i - 1]!.delayMs!);
      expect(plucks[i]!.rate!).toBeGreaterThan(plucks[i - 1]!.rate!);
    }
  });

  it('plays the thud and snap once per hit, adding the crit ring on criticals', () => {
    const { bus, played, advance } = setup();
    bus.emit('player:hit', hit);
    advance(100);
    bus.emit('player:hit', { ...hit, crit: true });
    bus.emit('player:crit', { ...hit, crit: true });
    expect(played).toEqual(['impact', 'impactSnap', 'impact', 'impactSnap', 'crit']);
  });

  it('throttles rapid repeats of the same sound', () => {
    const { bus, played, advance } = setup();
    bus.emit('player:hit', hit);
    advance(10);
    bus.emit('player:hit', hit);
    advance(SFX.impact.minGapMs);
    bus.emit('player:hit', hit);
    expect(played.filter((id) => id === 'impact')).toHaveLength(2);
  });

  it('ticks the roulette once per slice, then creaks on the brake and clacks on the stop', () => {
    const { bus, played } = setup();
    bus.emit('roulette:tick', { speed: 1 });
    bus.emit('roulette:brake');
    bus.emit('roulette:tick', { speed: 0.5 });
    bus.emit('roulette:stopped');
    bus.emit('buffs:granted', { ids: ['b01'] });
    expect(played).toEqual([
      'rouletteClick',
      'rouletteTick',
      'rouletteBrake',
      'rouletteClick',
      'rouletteTick',
      'rouletteStop',
      'buffGranted',
    ]);
  });

  it('lowers the tick pitch slightly as the wheel slows down', () => {
    const { bus, cues } = setup();
    bus.emit('roulette:tick', { speed: 1 });
    bus.emit('roulette:tick', { speed: 0 });
    const tickRates = cues.filter((c) => c.id === 'rouletteTick').map((c) => c.rate ?? 1);
    expect(tickRates[0]).toBe(1);
    expect(tickRates[1]).toBeLessThan(1);
    expect(tickRates[1]).toBeGreaterThan(0.8);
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

describe('shield and ability sounds', () => {
  const heroes = ['cida', 'kenji', 'livia', 'duda', 'bene', 'rafa', 'tati', 'jonas'] as const;
  const eras = ['PASSADO', 'FUTURO'] as const;

  it('clangs the shield on a blocked hit and adds a ting when it reflects a shot', () => {
    const { bus, played, advance } = setup();
    bus.emit('player:blocked', { reflected: false });
    advance(100);
    bus.emit('player:blocked', { reflected: true });
    expect(played).toEqual(['shieldClang', 'shieldClang', 'reflectTing']);
  });

  it('uses the plasma shield sounds in the Future', () => {
    const { bus, played } = setup();
    bus.emit('era:changed', { era: 'FUTURO' });
    bus.emit('player:blocked', { reflected: true });
    expect(played).toEqual(['plasmaBlock', 'reflectZap']);
  });

  it('gives every hero its own ability and entry sound in each era', () => {
    for (const event of ['player:skill', 'party:entryFired'] as const) {
      const signatures = new Set<string>();
      for (const era of eras) {
        for (const heroId of heroes) {
          const { bus, played } = setup();
          bus.emit('era:changed', { era });
          if (event === 'player:skill') bus.emit(event, { heroId });
          else bus.emit(event, { heroId, perfect: false });
          expect(played.length, `${event} ${heroId} ${era}`).toBeGreaterThan(0);
          signatures.add(played.join('+'));
        }
      }
      expect(signatures.size, event).toBe(heroes.length * eras.length);
    }
  });

  it('fires all five strings of the Kenji volley instead of throttling them', () => {
    const { bus, cues } = setup();
    bus.emit('party:entryFired', { heroId: 'kenji', perfect: false });
    const strings = cues.filter((c) => c.id === 'bowString');
    expect(strings).toHaveLength(5);
    expect(new Set(strings.map((c) => c.delayMs)).size).toBe(5);
  });

  it('draws the bow when the piercing shot charges and looses it deeper on release', () => {
    const { bus, played, cues } = setup();
    bus.emit('player:skill', { heroId: 'kenji' });
    bus.emit('player:chargeReleased', { heroId: 'kenji' });
    expect(played[0]).toBe('bowDraw');
    expect(cues.find((c) => c.id === 'bowString')?.rate).toBeLessThan(1);
  });

  it('keeps every ability under 800 ms and every entry under 600 ms, as the audio guide asks', () => {
    const sampleRate = 8000;
    const lengthMs = (layers: readonly SfxLayer[]) =>
      Math.max(...layers.map((l) => (l.offsetMs ?? 0) + (zzfxSamples(SFX[l.id].zzfx, sampleRate, () => 0.5).length / sampleRate / (l.rate ?? 1)) * 1000));
    for (const heroId of heroes) {
      for (const era of eras) {
        expect(lengthMs(SKILL_SOUNDS[heroId].skill[era]), `${heroId} ${era} skill`).toBeLessThanOrEqual(800);
        expect(lengthMs(SKILL_SOUNDS[heroId].entry[era]), `${heroId} ${era} entry`).toBeLessThanOrEqual(600);
      }
    }
  });
});
