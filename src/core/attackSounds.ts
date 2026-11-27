import type { Era } from '@/config/constants';
import type { HeroId } from '@/data/types';
import type { SfxId } from './sfx';

export interface SfxLayer {
  id: SfxId;
  offsetMs?: number;
  rate?: number;
}

export interface AttackSound {
  hitAtMs: number;
  finisherStep?: number;
  layers: Record<Era, SfxLayer[]>;
  hit?: Record<Era, SfxId>;
}

const LUTE_STRUM_MS = 15;
const A3_OVER_D3 = 220 / 146.83;
const F4_OVER_D3 = 349.23 / 146.83;

export const FINISHER_PITCH = 0.85;

export const ATTACK_SOUNDS: Record<HeroId, AttackSound> = {
  cida: {
    hitAtMs: 200,
    layers: {
      PASSADO: [{ id: 'shieldWhoosh' }, { id: 'shieldThump' }],
      FUTURO: [{ id: 'shieldWhoosh' }, { id: 'plasmaBash' }],
    },
  },
  kenji: {
    hitAtMs: 120,
    layers: {
      PASSADO: [{ id: 'bowString' }, { id: 'arrowWhoosh' }],
      FUTURO: [{ id: 'laserShot' }],
    },
    hit: { PASSADO: 'arrowThunk', FUTURO: 'laserHit' },
  },
  livia: {
    hitAtMs: 240,
    layers: {
      PASSADO: [{ id: 'glassBell' }, { id: 'magicPuff' }],
      FUTURO: [{ id: 'digitalBeep' }, { id: 'glitchBurst' }],
    },
  },
  duda: {
    hitAtMs: 0,
    finisherStep: 2,
    layers: {
      PASSADO: [{ id: 'bladeSwish' }],
      FUTURO: [{ id: 'thermalHum' }, { id: 'bladeSwish' }],
    },
  },
  bene: {
    hitAtMs: 170,
    layers: {
      PASSADO: [{ id: 'staffWhoosh' }, { id: 'staffKnock' }],
      FUTURO: [{ id: 'needleHiss' }, { id: 'needleClick' }],
    },
  },
  rafa: {
    hitAtMs: 150,
    layers: {
      PASSADO: [
        { id: 'lowPuff' },
        { id: 'lutePluck' },
        { id: 'lutePluck', offsetMs: LUTE_STRUM_MS, rate: A3_OVER_D3 },
        { id: 'lutePluck', offsetMs: LUTE_STRUM_MS * 2, rate: 2 },
        { id: 'lutePluck', offsetMs: LUTE_STRUM_MS * 3, rate: F4_OVER_D3 },
      ],
      FUTURO: [{ id: 'kick' }, { id: 'synthWub' }],
    },
  },
  tati: {
    hitAtMs: 200,
    layers: {
      PASSADO: [{ id: 'flaskWhoosh' }, { id: 'flaskClink' }],
      FUTURO: [{ id: 'flaskWhoosh' }, { id: 'capsuleClick' }],
    },
  },
  jonas: {
    hitAtMs: 0,
    finisherStep: 1,
    layers: {
      PASSADO: [{ id: 'punchWhoosh' }, { id: 'wrapThud' }],
      FUTURO: [{ id: 'servoWhir' }, { id: 'metalClank' }],
    },
  },
};
