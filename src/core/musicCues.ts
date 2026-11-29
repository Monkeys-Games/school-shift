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
