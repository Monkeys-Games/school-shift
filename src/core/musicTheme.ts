export type ChordName = 'Dm' | 'C' | 'G' | 'F' | 'Am';

export const THEME_BPM = 100;
export const STEPS_PER_BEAT = 4;
export const BEATS_PER_BAR = 4;
export const STEPS_PER_BAR = STEPS_PER_BEAT * BEATS_PER_BAR;
export const EIGHTH_STEPS = STEPS_PER_BEAT / 2;

export const THEME_CHORDS: readonly ChordName[] = ['Dm', 'C', 'G', 'Dm', 'Dm', 'C', 'F', 'Am', 'F', 'G', 'Am', 'Dm', 'F', 'G', 'Am', 'C'];

export const CHORD_TONES: Record<ChordName, readonly [number, number, number]> = {
  Dm: [62, 65, 69],
  C: [60, 64, 67],
  G: [55, 59, 62],
  F: [53, 57, 60],
  Am: [57, 60, 64],
};

export const CHORD_ROOTS: Record<ChordName, number> = { Dm: 38, C: 36, G: 43, F: 41, Am: 45 };

export const THEME_MELODY: readonly string[] = [
  'A4:2 D5:2 F5:2 E5:1 D5:1',
  'E5:3 D5:1 C5:2 E5:2',
  'D5:2 B4:2 G4:2 A4:1 B4:1',
  'A4:6 -:2',
  'A4:2 D5:2 F5:2 G5:1 A5:1',
  'G5:3 F5:1 E5:2 C5:2',
  'F5:2 E5:1 D5:1 C5:2 A4:2',
  'E5:6 -:2',
  'C5:2 F5:2 A5:3 G5:1',
  'G5:2 D5:2 B4:2 D5:2',
  'C5:2 E5:2 A5:2 G5:1 E5:1',
  'F5:4 D5:4',
  'A5:2 G5:1 F5:1 E5:2 F5:2',
  'G5:2 F5:1 E5:1 D5:2 B4:2',
  'C5:2 E5:2 D5:2 C5:2',
  'E5:3 D5:1 C5:2 B4:2',
];

export interface MelodyNote {
  midi: number;
  startStep: number;
  lengthSteps: number;
}

const NOTE_OFFSETS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const REST = '-';
const EIGHTHS_PER_BAR = STEPS_PER_BAR / EIGHTH_STEPS;

export function noteNameToMidi(name: string): number {
  const match = /^([A-G])(#?)(\d)$/.exec(name);
  if (!match) throw new Error(`Invalid note name: ${name}`);
  const [, letter, sharp, octave] = match;
  return 12 * (Number(octave) + 1) + NOTE_OFFSETS[letter!]! + (sharp ? 1 : 0);
}

export function parseMelodyBar(bar: string, barIndex: number): MelodyNote[] {
  const notes: MelodyNote[] = [];
  let eighths = 0;
  for (const token of bar.split(' ')) {
    const [name, length] = token.split(':');
    const lengthEighths = Number(length);
    if (name !== REST) {
      notes.push({
        midi: noteNameToMidi(name!),
        startStep: barIndex * STEPS_PER_BAR + eighths * EIGHTH_STEPS,
        lengthSteps: lengthEighths * EIGHTH_STEPS,
      });
    }
    eighths += lengthEighths;
  }
  if (eighths !== EIGHTHS_PER_BAR) throw new Error(`Melody bar ${barIndex + 1} has ${eighths} eighths`);
  return notes;
}

export function themeMelody(): MelodyNote[] {
  return THEME_MELODY.flatMap((bar, i) => parseMelodyBar(bar, i));
}
