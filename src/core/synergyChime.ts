import type { SynergyLevel } from '@/data/types';

const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const C6 = 1046.5;

export const SYNERGY_CHIME = {
  noteGapS: 0.07,
  noteLengthS: 0.35,
  attackS: 0.01,
  peakGain: 0.18,
} as const;

const NOTES_BY_LEVEL: Record<SynergyLevel, readonly number[]> = {
  par: [C5, E5],
  trio: [C5, E5, G5],
  quarteto: [C5, E5, G5, C6],
};

export function synergyChimeNotes(level: SynergyLevel): readonly number[] {
  return NOTES_BY_LEVEL[level];
}
