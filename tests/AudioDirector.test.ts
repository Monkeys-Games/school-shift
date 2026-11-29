import { describe, expect, it } from 'vitest';
import { AudioDirector } from '@/core/AudioDirector';

type Automation = ['set' | 'ramp', number, number] | ['cancel', number];

class FakeParam {
  automations: Automation[] = [];
  constructor(public value: number) {}
  cancelScheduledValues(at: number) {
    this.automations.push(['cancel', at]);
  }
  setValueAtTime(value: number, at: number) {
    this.automations.push(['set', value, at]);
  }
  linearRampToValueAtTime(value: number, at: number) {
    this.automations.push(['ramp', value, at]);
  }
  lastRamp() {
    return this.automations.filter((a) => a[0] === 'ramp').at(-1);
  }
}

class FakeNode {
  connections: FakeNode[] = [];
  connect(target: FakeNode) {
    this.connections.push(target);
    return target;
  }
  disconnect() {
    this.connections = [];
  }
}

class FakeGain extends FakeNode {
  gain = new FakeParam(1);
}

class FakeSource extends FakeNode {
  buffer: unknown = null;
  loop = false;
  startedAt: number | null = null;
  stopped = false;
  start(at: number) {
    this.startedAt = at;
  }
  stop() {
    this.stopped = true;
  }
}

class FakeContext {
  currentTime = 5;
  gains: FakeGain[] = [];
  sources: FakeSource[] = [];
  createGain() {
    const gain = new FakeGain();
    this.gains.push(gain);
    return gain;
  }
  createBufferSource() {
    const source = new FakeSource();
    this.sources.push(source);
    return source;
  }
}

function setup() {
  const ctx = new FakeContext();
  const director = new AudioDirector(ctx as unknown as BaseAudioContext, new FakeNode() as unknown as AudioNode);
  const buffer = { duration: 38.4 } as AudioBuffer;
  director.startTheme({ presente: buffer, passado: buffer, futuro: buffer, combatePassado: buffer }, 'presente');
  const [presente, passado, futuro, combatePassado] = ctx.gains;
  return { ctx, director, presente, passado, futuro, combatePassado };
}

describe('AudioDirector', () => {
  it('starts every stem looping at the same instant so they stay aligned', () => {
    const { ctx } = setup();
    expect(new Set(ctx.sources.map((s) => s.startedAt)).size).toBe(1);
    expect(ctx.sources.every((s) => s.loop)).toBe(true);
  });

  it('only lets the initial layer be heard at the start', () => {
    const { presente, passado, futuro, combatePassado } = setup();
    expect([presente, passado, futuro, combatePassado].map((g) => g.gain.value)).toEqual([1, 0, 0, 0]);
  });

  it('crossfades right away when there is no delay', () => {
    const { director, presente, passado } = setup();
    director.crossfade('passado', 250);
    expect(passado.gain.lastRamp()).toEqual(['ramp', 1, 5.25]);
    expect(presente.gain.lastRamp()).toEqual(['ramp', 0, 5.25]);
  });

  it('holds the current mix during the delay and then crossfades in 250 ms', () => {
    const { director, presente, passado } = setup();
    director.crossfade('passado', 250, 350);
    expect(presente.gain.automations).toContainEqual(['set', 1, 5.35]);
    expect(passado.gain.automations).toContainEqual(['set', 0, 5.35]);
    expect(passado.gain.lastRamp()).toEqual(['ramp', 1, 5.6]);
    expect(presente.gain.lastRamp()).toEqual(['ramp', 0, 5.6]);
  });

  it('leaves the combat layers alone when the theme crossfades', () => {
    const { director, combatePassado } = setup();
    director.crossfade('passado', 250);
    expect(combatePassado.gain.automations).toEqual([]);
  });

  it('delays the combat layer together with the theme', () => {
    const { director, combatePassado } = setup();
    director.setCombat('combatePassado', 250, 350);
    expect(combatePassado.gain.lastRamp()).toEqual(['ramp', 1, 5.6]);
  });

  it('stops every stem', () => {
    const { director, ctx } = setup();
    director.stop();
    expect(ctx.sources.every((s) => s.stopped)).toBe(true);
  });
});
