import { describe, expect, it } from 'vitest';
import { arrangement, loopSampleCount, MUSIC_LAYERS, renderMusicLayer } from '@/core/music';
import { noteNameToMidi, parseMelodyBar, STEPS_PER_BAR, THEME_CHORDS, THEME_MELODY } from '@/core/musicTheme';

const GDD_LOOP_SAMPLES = 1_693_440;
const SMALL_SPEAKER_CUTOFF_HZ = 300;

function highPass(x: Float32Array, sampleRate: number): Float32Array {
  const rc = 1 / (2 * Math.PI * SMALL_SPEAKER_CUTOFF_HZ);
  const a = rc / (rc + 1 / sampleRate);
  const y = new Float32Array(x.length);
  for (let i = 1; i < x.length; i++) y[i] = a * (y[i - 1]! + x[i]! - x[i - 1]!);
  return y;
}

function rmsAbove300Hz(samples: Float32Array, sampleRate: number): number {
  const filtered = highPass(highPass(samples, sampleRate), sampleRate);
  return Math.sqrt(filtered.reduce((sum, v) => sum + v * v, 0) / filtered.length);
}

describe('theme score', () => {
  it('reads note names as MIDI numbers', () => {
    expect(noteNameToMidi('A4')).toBe(69);
    expect(noteNameToMidi('D5')).toBe(74);
  });

  it('has 16 bars of melody over 16 chords', () => {
    expect(THEME_MELODY).toHaveLength(16);
    expect(THEME_CHORDS).toHaveLength(16);
  });

  it('rejects a melody bar that does not fill the 4/4 bar', () => {
    expect(() => parseMelodyBar('A4:2 D5:2', 0)).toThrow();
  });

  it('keeps every arrangement inside the loop', () => {
    const loopSteps = THEME_CHORDS.length * STEPS_PER_BAR;
    for (const layer of MUSIC_LAYERS) {
      for (const note of arrangement(layer)) expect(note.startStep, layer).toBeLessThan(loopSteps);
    }
  });
});

describe('theme render', () => {
  it('loops in exactly the 1,693,440 samples the GDD asks for at 44.1 kHz', () => {
    expect(loopSampleCount(44100)).toBe(GDD_LOOP_SAMPLES);
  });

  it('renders the calm and combat arrangements with the same length, audible and without clipping', () => {
    const sampleRate = 22050;
    for (const layer of MUSIC_LAYERS) {
      const samples = renderMusicLayer(layer, sampleRate);
      expect(samples.length, layer).toBe(loopSampleCount(sampleRate));
      let peak = 0;
      let nonFinite = 0;
      for (const s of samples) {
        if (!Number.isFinite(s)) nonFinite++;
        peak = Math.max(peak, Math.abs(s));
      }
      expect(nonFinite, layer).toBe(0);
      expect(peak, layer).toBeGreaterThan(0.1);
      expect(peak, layer).toBeLessThanOrEqual(1);
    }
  });

  it('never clips when a combat layer plays on top of its calm era arrangement', () => {
    const sampleRate = 22050;
    for (const [calm, combat] of [['passado', 'combatePassado'], ['futuro', 'combateFuturo']] as const) {
      const a = renderMusicLayer(calm, sampleRate);
      const b = renderMusicLayer(combat, sampleRate);
      let peak = 0;
      for (let i = 0; i < a.length; i++) peak = Math.max(peak, Math.abs(a[i]! + b[i]!));
      expect(peak, combat).toBeLessThanOrEqual(1);
    }
  });

  it('makes the combat layer stand out on laptop speakers, not only in the sub-bass', () => {
    const sampleRate = 22050;
    for (const [calm, combat] of [['passado', 'combatePassado'], ['futuro', 'combateFuturo']] as const) {
      const audibleCalm = rmsAbove300Hz(renderMusicLayer(calm, sampleRate), sampleRate);
      const audibleCombat = rmsAbove300Hz(renderMusicLayer(combat, sampleRate), sampleRate);
      expect(audibleCombat, combat).toBeGreaterThan(audibleCalm * 0.5);
    }
  });

  it('renders the same music every time', () => {
    expect(Array.from(renderMusicLayer('futuro', 22050))).toEqual(Array.from(renderMusicLayer('futuro', 22050)));
  });
});
