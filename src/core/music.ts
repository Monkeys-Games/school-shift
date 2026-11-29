import type { MusicLayer } from './AudioDirector';
import {
  BEATS_PER_BAR,
  CHORD_ROOTS,
  CHORD_TONES,
  EIGHTH_STEPS,
  STEPS_PER_BAR,
  STEPS_PER_BEAT,
  THEME_BPM,
  THEME_CHORDS,
  themeMelody,
  type ChordName,
} from './musicTheme';
import { zzfxSamples, type ZzfxParams } from './zzfx';

export const THEME_LAYERS = ['presente', 'passado', 'futuro'] as const satisfies readonly MusicLayer[];
export type ThemeLayer = (typeof THEME_LAYERS)[number];
export const COMBAT_LAYERS = ['combatePassado', 'combateFuturo'] as const satisfies readonly MusicLayer[];
export type CombatLayer = (typeof COMBAT_LAYERS)[number];
export const MUSIC_LAYERS = [...THEME_LAYERS, ...COMBAT_LAYERS] as const;

const STEP_SECONDS = 60 / THEME_BPM / STEPS_PER_BEAT;
const LOOP_STEPS = THEME_CHORDS.length * STEPS_PER_BAR;
const THEME_PEAK = 0.55;
const COMBAT_PEAK = 0.45;
const COMBAT_DRIVE = 3;
const OCTAVE = 12;
const DRONE_NOTES = [38, 45];
const UNPITCHED = 0;

interface Voice {
  volume: number;
  frequency?: number;
  attack?: number;
  sustain?: number;
  release: number;
  shape?: number;
  shapeCurve?: number;
  slide?: number;
  noise?: number;
  delay?: number;
  sustainVolume?: number;
  decay?: number;
  tremolo?: number;
  repeatTime?: number;
  filter?: number;
}

function toZzfx(v: Voice): ZzfxParams {
  return [
    v.volume,
    0,
    v.frequency ?? 220,
    v.attack ?? 0,
    v.sustain ?? 0,
    v.release,
    v.shape ?? 0,
    v.shapeCurve ?? 1,
    v.slide ?? 0,
    0,
    0,
    0,
    v.repeatTime ?? 0,
    v.noise ?? 0,
    0,
    0,
    v.delay ?? 0,
    v.sustainVolume ?? 1,
    v.decay ?? 0,
    v.tremolo ?? 0,
    v.filter ?? 0,
  ];
}

const SHAPE = { sine: 0, triangle: 1, saw: 2, noise: 4, square: 5 } as const;
const held = (seconds: number, tail: number) => Math.max(0, seconds - tail);

const INSTRUMENTS = {
  piano: (hz: number, s: number): Voice => ({ volume: 0.5, frequency: hz, attack: 0.005, decay: 0.08, sustainVolume: 0.4, sustain: held(s, 0.1), release: 0.25, shape: SHAPE.triangle, filter: -2500 }),
  pianoChord: (hz: number, s: number): Voice => ({ volume: 0.2, frequency: hz, attack: 0.005, decay: 0.08, sustainVolume: 0.4, sustain: held(s, 0.1), release: 0.25, shape: SHAPE.triangle, filter: -2000 }),
  softBass: (hz: number, s: number): Voice => ({ volume: 0.45, frequency: hz, attack: 0.01, sustain: held(s, 0.05), release: 0.1 }),
  brush: (): Voice => ({ volume: 0.08, attack: 0.01, release: 0.08, shape: SHAPE.noise, filter: 2000 }),
  flute: (hz: number, s: number): Voice => ({ volume: 0.4, frequency: hz, attack: 0.04, sustain: held(s, 0.06), release: 0.08, noise: 0.03, tremolo: 0.1, repeatTime: 0.18 }),
  lute: (hz: number): Voice => ({ volume: 0.3, frequency: hz, decay: 0.05, sustainVolume: 0.3, sustain: 0.05, release: 0.3, shape: SHAPE.triangle, filter: -1800 }),
  drone: (hz: number, s: number): Voice => ({ volume: 0.1, frequency: hz, attack: 0.1, sustain: held(s, 0.2), release: 0.1, shape: SHAPE.saw, filter: -500 }),
  frameTap: (): Voice => ({ volume: 0.2, release: 0.04, shape: SHAPE.noise, filter: -1500 }),
  arp: (hz: number): Voice => ({ volume: 0.16, frequency: hz, decay: 0.03, sustainVolume: 0.5, sustain: 0.02, release: 0.1, shape: SHAPE.square, shapeCurve: 0.5, filter: -1500 }),
  sawBass: (hz: number, s: number): Voice => ({ volume: 0.3, frequency: hz, sustain: s * 0.6, release: 0.05, shape: SHAPE.saw, filter: -400 }),
  pad: (hz: number, s: number): Voice => ({ volume: 0.08, frequency: hz, attack: 0.3, sustain: held(s, 0.5), release: 0.2, shape: SHAPE.saw, filter: -700 }),
  lead: (hz: number, s: number): Voice => ({ volume: 0.22, frequency: hz, attack: 0.01, sustain: held(s, 0.06), release: 0.1, shape: SHAPE.saw, filter: -1200, delay: STEP_SECONDS }),
  kick: (): Voice => ({ volume: 0.9, frequency: 150, release: 0.1, slide: -3 }),
  snare: (): Voice => ({ volume: 0.3, release: 0.12, shape: SHAPE.noise, filter: -3000 }),
  hat: (): Voice => ({ volume: 0.08, release: 0.03, shape: SHAPE.noise, filter: 3000 }),
  warDrum: (): Voice => ({ volume: 0.45, frequency: 70, release: 0.3, slide: -1, noise: 0.4, filter: -400 }),
  drumSkin: (): Voice => ({ volume: 0.5, release: 0.07, shape: SHAPE.noise, filter: -1800 }),
  tabor: (): Voice => ({ volume: 0.45, sustain: 0.01, release: 0.1, shape: SHAPE.noise, filter: -2500 }),
  fiddle: (hz: number, s: number): Voice => ({ volume: 0.3, frequency: hz, attack: 0.01, sustain: s * 0.5, release: 0.05, shape: SHAPE.saw, filter: -1300 }),
  groundBass: (hz: number): Voice => ({ volume: 0.4, frequency: hz, decay: 0.04, sustainVolume: 0.4, sustain: 0.05, release: 0.12, shape: SHAPE.triangle, filter: -900 }),
  clap: (): Voice => ({ volume: 0.4, release: 0.09, shape: SHAPE.noise, filter: 600 }),
  stab: (hz: number): Voice => ({ volume: 0.14, frequency: hz, decay: 0.02, sustainVolume: 0.4, sustain: 0.03, release: 0.06, shape: SHAPE.square, shapeCurve: 0.5, filter: -2500 }),
  combatHat: (): Voice => ({ volume: 0.15, release: 0.03, shape: SHAPE.noise, filter: 3000 }),
} satisfies Record<string, (hz: number, seconds: number) => Voice>;

export type InstrumentId = keyof typeof INSTRUMENTS;

export interface NoteEvent {
  instrument: InstrumentId;
  midi: number;
  startStep: number;
  lengthSteps: number;
}

export function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / OCTAVE);
}

export function loopSampleCount(sampleRate: number): number {
  return Math.round(LOOP_STEPS * STEP_SECONDS * sampleRate);
}

const bars = (): { chord: ChordName; barStep: number }[] => THEME_CHORDS.map((chord, i) => ({ chord, barStep: i * STEPS_PER_BAR }));

const hit = (instrument: InstrumentId, startStep: number): NoteEvent => ({ instrument, midi: UNPITCHED, startStep, lengthSteps: 1 });

function melodyOn(instrument: InstrumentId): NoteEvent[] {
  return themeMelody().map((n) => ({ instrument, ...n }));
}

function presentArrangement(): NoteEvent[] {
  const halfBar = STEPS_PER_BAR / 2;
  return [
    ...melodyOn('piano'),
    ...bars().flatMap(({ chord, barStep }) =>
      [0, halfBar].flatMap((offset) => [
        ...CHORD_TONES[chord].map((midi) => ({ instrument: 'pianoChord' as const, midi, startStep: barStep + offset, lengthSteps: halfBar })),
        { instrument: 'softBass' as const, midi: CHORD_ROOTS[chord], startStep: barStep + offset, lengthSteps: halfBar },
        hit('brush', barStep + offset + STEPS_PER_BEAT),
      ]),
    ),
  ];
}

const LUTE_PATTERN = [0, 1, 2, 1, 0, 1, 2, 1];
const ARP_PATTERN = [0, 1, 2, 3];
const WAR_DRUM_STEPS = [0, 3, 6, 8, 11, 14];
const FRAME_TAP_STEPS = [2, 10];
const TABOR_STEPS = [4, 12, 14, 15];
const FIDDLE_PATTERN = [0, 2, 1, 2];
const BACKBEAT_STEPS = [STEPS_PER_BEAT, STEPS_PER_BEAT * (BEATS_PER_BAR - 1)];
const OFFBEAT_STEPS = [2, 6, 10, 14];
const SIXTEENTHS = Array.from({ length: STEPS_PER_BAR }, (_, i) => i);
const EIGHTHS = Array.from({ length: STEPS_PER_BAR / EIGHTH_STEPS }, (_, i) => i * EIGHTH_STEPS);
const HALF_BAR = STEPS_PER_BAR / 2;

function pastArrangement(): NoteEvent[] {
  return [
    ...melodyOn('flute'),
    ...bars().flatMap(({ chord, barStep }) => [
      ...LUTE_PATTERN.map((tone, i) => ({
        instrument: 'lute' as const,
        midi: CHORD_TONES[chord][tone]! - OCTAVE,
        startStep: barStep + i * EIGHTH_STEPS,
        lengthSteps: EIGHTH_STEPS,
      })),
      ...DRONE_NOTES.map((midi) => ({ instrument: 'drone' as const, midi, startStep: barStep, lengthSteps: STEPS_PER_BAR })),
    ]),
  ];
}

function pastCombatArrangement(): NoteEvent[] {
  return bars().flatMap(({ chord, barStep }) => [
    ...WAR_DRUM_STEPS.flatMap((s) => [hit('warDrum', barStep + s), hit('drumSkin', barStep + s)]),
    ...TABOR_STEPS.map((s) => hit('tabor', barStep + s)),
    ...FRAME_TAP_STEPS.map((s) => hit('frameTap', barStep + s)),
    ...EIGHTHS.map((s) => ({ instrument: 'groundBass' as const, midi: CHORD_ROOTS[chord] + OCTAVE, startStep: barStep + s, lengthSteps: EIGHTH_STEPS })),
    ...EIGHTHS.map((s, i) => ({
      instrument: 'fiddle' as const,
      midi: CHORD_TONES[chord][FIDDLE_PATTERN[i % FIDDLE_PATTERN.length]!]!,
      startStep: barStep + s,
      lengthSteps: EIGHTH_STEPS,
    })),
  ]);
}

function futureArrangement(): NoteEvent[] {
  return [
    ...melodyOn('lead'),
    ...bars().flatMap(({ chord, barStep }) => {
      const tones = [...CHORD_TONES[chord], CHORD_TONES[chord][0] + OCTAVE];
      return [
        ...EIGHTHS.map((s, i) => ({ instrument: 'arp' as const, midi: tones[ARP_PATTERN[i % ARP_PATTERN.length]!]!, startStep: barStep + s, lengthSteps: EIGHTH_STEPS })),
        ...[0, HALF_BAR].map((s) => ({ instrument: 'sawBass' as const, midi: CHORD_ROOTS[chord], startStep: barStep + s, lengthSteps: HALF_BAR })),
        ...CHORD_TONES[chord].map((midi) => ({ instrument: 'pad' as const, midi, startStep: barStep, lengthSteps: STEPS_PER_BAR })),
      ];
    }),
  ];
}

function futureCombatArrangement(): NoteEvent[] {
  return bars().flatMap(({ chord, barStep }) => [
    ...[0, 4, 8, 12].map((s) => hit('kick', barStep + s)),
    ...BACKBEAT_STEPS.flatMap((s) => [hit('snare', barStep + s), hit('clap', barStep + s)]),
    ...SIXTEENTHS.map((s) => hit('combatHat', barStep + s)),
    ...SIXTEENTHS.map((s) => ({ instrument: 'sawBass' as const, midi: CHORD_ROOTS[chord] + OCTAVE + (s % 4 === 2 ? OCTAVE : 0), startStep: barStep + s, lengthSteps: 1 })),
    ...OFFBEAT_STEPS.flatMap((s) => CHORD_TONES[chord].map((midi) => ({ instrument: 'stab' as const, midi, startStep: barStep + s, lengthSteps: 1 }))),
  ]);
}

const ARRANGEMENTS: Record<MusicLayer, () => NoteEvent[]> = {
  presente: presentArrangement,
  passado: pastArrangement,
  futuro: futureArrangement,
  combatePassado: pastCombatArrangement,
  combateFuturo: futureCombatArrangement,
};

export function arrangement(layer: MusicLayer): NoteEvent[] {
  return ARRANGEMENTS[layer]();
}

const fixedRandom = () => 0.5;

export interface Mastering {
  peak: number;
  drive?: number;
}

const THEME_MASTERING: Mastering = { peak: THEME_PEAK };
const COMBAT_MASTERING: Mastering = { peak: COMBAT_PEAK, drive: COMBAT_DRIVE };

export function renderLoop(events: readonly NoteEvent[], sampleRate: number, mastering: Mastering = THEME_MASTERING): Float32Array {
  const out = new Float32Array(loopSampleCount(sampleRate));
  const cache = new Map<string, Float32Array>();
  for (const e of events) {
    const key = `${e.instrument}:${e.midi}:${e.lengthSteps}`;
    let samples = cache.get(key);
    if (!samples) {
      samples = zzfxSamples(toZzfx(INSTRUMENTS[e.instrument](midiToHz(e.midi), e.lengthSteps * STEP_SECONDS)), sampleRate, fixedRandom);
      cache.set(key, samples);
    }
    const start = Math.round(e.startStep * STEP_SECONDS * sampleRate);
    for (let i = 0; i < samples.length; i++) out[(start + i) % out.length]! += samples[i]!;
  }
  return normalized(mastering.drive ? saturated(out, mastering.drive) : out, mastering.peak);
}

function peakOf(samples: Float32Array): number {
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  return peak;
}

function saturated(samples: Float32Array, drive: number): Float32Array {
  const peak = peakOf(samples);
  if (peak === 0) return samples;
  for (let i = 0; i < samples.length; i++) samples[i] = Math.tanh((drive * samples[i]!) / peak);
  return samples;
}

function normalized(samples: Float32Array, targetPeak: number): Float32Array {
  const peak = peakOf(samples);
  if (peak === 0) return samples;
  const gain = targetPeak / peak;
  for (let i = 0; i < samples.length; i++) samples[i]! *= gain;
  return samples;
}

const isCombat = (layer: MusicLayer): layer is CombatLayer => (COMBAT_LAYERS as readonly MusicLayer[]).includes(layer);

export function renderMusicLayer(layer: MusicLayer, sampleRate: number): Float32Array {
  return renderLoop(arrangement(layer), sampleRate, isCombat(layer) ? COMBAT_MASTERING : THEME_MASTERING);
}

export function combatLayerFor(theme: ThemeLayer): CombatLayer | null {
  if (theme === 'passado') return 'combatePassado';
  if (theme === 'futuro') return 'combateFuturo';
  return null;
}
