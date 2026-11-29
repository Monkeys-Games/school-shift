import { BALANCE } from '@/config/balance';
import type { MusicLayer } from './AudioDirector';
import { loopSampleCount } from './music';

export const MUSIC_TRACK_IDS: Record<MusicLayer, string> = {
  presente: 'M01',
  passado: 'M02',
  futuro: 'M03',
  combatePassado: 'M04',
  combateFuturo: 'M05',
};

const MUSIC_FILE_EXTENSION = '.ogg';
const REFERENCE_SAMPLE_RATE = 44_100;
const HZ_PER_KHZ = 1000;
const PLAYER_LOCALE = 'pt-BR';

export function exitCrossfadeDelayMs(reduceFlashes: boolean): number {
  const { saidaMs, reduzirFlashesMs, musicCrossfadeMs } = BALANCE.timeShift;
  const exitMs = reduceFlashes ? reduzirFlashesMs : saidaMs;
  return Math.max(0, exitMs - musicCrossfadeMs);
}

function trackIdPattern(trackId: string): RegExp {
  return new RegExp(`^${trackId}(?![0-9])`, 'i');
}

export function matchMusicTracks(fileNames: readonly string[]): Partial<Record<MusicLayer, string>> {
  const oggFiles = fileNames.filter((file) => file.toLowerCase().endsWith(MUSIC_FILE_EXTENSION)).sort();
  const tracks: Partial<Record<MusicLayer, string>> = {};
  for (const layer of Object.keys(MUSIC_TRACK_IDS) as MusicLayer[]) {
    const pattern = trackIdPattern(MUSIC_TRACK_IDS[layer]);
    const file = oggFiles.find((name) => pattern.test(name));
    if (file) tracks[layer] = file;
  }
  return tracks;
}

export function fitsMusicLoop(sampleCount: number, sampleRate: number): boolean {
  return sampleCount === loopSampleCount(sampleRate);
}

export function stemLengthWarning(file: string, sampleCount: number, sampleRate: number): string {
  const expected = loopSampleCount(sampleRate);
  const referenceCount = loopSampleCount(REFERENCE_SAMPLE_RATE).toLocaleString(PLAYER_LOCALE);
  const referenceKhz = (REFERENCE_SAMPLE_RATE / HZ_PER_KHZ).toLocaleString(PLAYER_LOCALE);
  return `Música ${file} tem ${sampleCount} amostras, mas o loop precisa de ${expected} a ${sampleRate} Hz (${referenceCount} a ${referenceKhz} kHz); usando o arranjo sintetizado.`;
}
