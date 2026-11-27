import type { Era } from '@/config/constants';
import type { HeroId } from '@/data/types';
import type { SfxLayer } from './attackSounds';

type ByEra = Record<Era, SfxLayer[]>;

export interface SkillSound {
  skill: ByEra;
  entry: ByEra;
  release?: ByEra;
}

const FOLLOW_UP_MS = 80;
const THROW_MS = 300;
const BEAT_DROP_MS = 300;
const HEARTBEAT_MS = 600;
const VOLLEY_GAP_MS = 40;
const STRUM_GAP_MS = 90;
const COCKTAIL_GAP_MS = 120;
const CHIME_GAP_MS = 60;
const DEEP_SHOT_PITCH = 0.7;
const MAJOR_THIRD = 1.26;
const FIFTH = 1.5;
const OCTAVE = 2;
const D_MAJOR_RUN = [1, 1.122, 1.26, 1.498, 2];

const repeated = (id: SfxLayer['id'], count: number, gapMs: number, rates: readonly number[] = []): SfxLayer[] =>
  Array.from({ length: count }, (_, i) => ({ id, offsetMs: i * gapMs, rate: rates[i] ?? 1 }));

const chord = (id: SfxLayer['id'], rates: readonly number[], gapMs: number, startMs = 0): SfxLayer[] =>
  rates.map((rate, i) => ({ id, offsetMs: startMs + i * gapMs, rate }));

export const SKILL_SOUNDS: Record<HeroId, SkillSound> = {
  cida: {
    skill: {
      PASSADO: [{ id: 'leatherCreak' }, { id: 'shieldClang', offsetMs: FOLLOW_UP_MS }],
      FUTURO: [{ id: 'forceFieldUp' }],
    },
    entry: {
      PASSADO: [{ id: 'groundSlam' }, { id: 'shieldClang' }],
      FUTURO: [{ id: 'thrusterBurst' }, { id: 'groundSlam', offsetMs: FOLLOW_UP_MS }],
    },
  },
  kenji: {
    skill: { PASSADO: [{ id: 'bowDraw' }], FUTURO: [{ id: 'chargeUp' }] },
    release: {
      PASSADO: [{ id: 'bowString', rate: DEEP_SHOT_PITCH }, { id: 'arrowWhoosh', rate: DEEP_SHOT_PITCH }],
      FUTURO: [{ id: 'laserShot', rate: DEEP_SHOT_PITCH }, { id: 'gasHiss' }],
    },
    entry: {
      PASSADO: repeated('bowString', 5, VOLLEY_GAP_MS),
      FUTURO: repeated('laserShot', 5, VOLLEY_GAP_MS, [1, 1.06, 1.12, 1.19, 1.26]),
    },
  },
  livia: {
    skill: {
      PASSADO: [{ id: 'staffKnock' }, ...chord('glassBell', [1, MAJOR_THIRD, FIFTH], CHIME_GAP_MS, FOLLOW_UP_MS)],
      FUTURO: [{ id: 'kick' }, { id: 'glitchBurst' }, { id: 'digitalBeep', offsetMs: FOLLOW_UP_MS }],
    },
    entry: { PASSADO: [{ id: 'iceCrackle' }], FUTURO: [{ id: 'freezeHum' }, { id: 'glitchBurst' }] },
  },
  duda: {
    skill: {
      PASSADO: [{ id: 'darkWhoosh' }, { id: 'bladeSwish', offsetMs: FOLLOW_UP_MS }],
      FUTURO: [{ id: 'teleportZip' }, { id: 'thermalHum', offsetMs: FOLLOW_UP_MS }, { id: 'bladeSwish', offsetMs: FOLLOW_UP_MS }],
    },
    entry: { PASSADO: [{ id: 'smokePuff' }], FUTURO: [{ id: 'cloakHiss' }] },
  },
  bene: {
    skill: {
      PASSADO: [...chord('choirAah', [1, MAJOR_THIRD, FIFTH], 0), { id: 'glassBell', offsetMs: FOLLOW_UP_MS }],
      FUTURO: [{ id: 'nanoHum' }, { id: 'digitalBeep', offsetMs: FOLLOW_UP_MS }, { id: 'digitalBeep', offsetMs: HEARTBEAT_MS }],
    },
    entry: {
      PASSADO: [{ id: 'glassBell' }, ...chord('lutePluck', [OCTAVE, OCTAVE * MAJOR_THIRD, OCTAVE * FIFTH], STRUM_GAP_MS)],
      FUTURO: [{ id: 'digitalBeep' }, ...chord('synthNote', [1, MAJOR_THIRD, FIFTH], STRUM_GAP_MS, FOLLOW_UP_MS)],
    },
  },
  rafa: {
    skill: {
      PASSADO: chord('lutePluck', D_MAJOR_RUN.map((r) => r * OCTAVE), STRUM_GAP_MS),
      FUTURO: [{ id: 'vinylScratch' }, { id: 'kick', offsetMs: BEAT_DROP_MS }, { id: 'synthWub', offsetMs: BEAT_DROP_MS }],
    },
    entry: {
      PASSADO: [{ id: 'whistle' }, ...chord('lutePluck', [OCTAVE, OCTAVE * MAJOR_THIRD], STRUM_GAP_MS)],
      FUTURO: [{ id: 'handClap' }, { id: 'kick' }, { id: 'handClap', offsetMs: BEAT_DROP_MS }, { id: 'kick', offsetMs: BEAT_DROP_MS }],
    },
  },
  tati: {
    skill: {
      PASSADO: [{ id: 'glassBreak' }, { id: 'smokePuff', offsetMs: FOLLOW_UP_MS }, { id: 'bubbles', offsetMs: FOLLOW_UP_MS }],
      FUTURO: [{ id: 'capsulePop' }, { id: 'gasHiss', offsetMs: FOLLOW_UP_MS }],
    },
    entry: { PASSADO: repeated('glassBreak', 3, COCKTAIL_GAP_MS), FUTURO: repeated('capsulePop', 3, COCKTAIL_GAP_MS) },
  },
  jonas: {
    skill: {
      PASSADO: [{ id: 'clothGrab' }, { id: 'punchWhoosh', offsetMs: THROW_MS }, { id: 'groundSlam', offsetMs: THROW_MS }],
      FUTURO: [{ id: 'clawLock' }, { id: 'servoWhir', offsetMs: THROW_MS }, { id: 'metalClank', offsetMs: THROW_MS }],
    },
    entry: { PASSADO: [{ id: 'groundSlam' }], FUTURO: [{ id: 'thrusterBurst' }, { id: 'groundSlam', offsetMs: FOLLOW_UP_MS }, { id: 'glitchBurst', offsetMs: FOLLOW_UP_MS }] },
  },
};
