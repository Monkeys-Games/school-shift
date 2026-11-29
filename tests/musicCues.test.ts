import { describe, expect, it } from 'vitest';
import { BALANCE } from '@/config/balance';
import { exitCrossfadeDelayMs, fitsMusicLoop, matchMusicTracks, stemLengthWarning } from '@/core/musicCues';

describe('musicCues', () => {
  it('finishes the exit crossfade exactly when the classroom appears', () => {
    const fade = BALANCE.timeShift.musicCrossfadeMs;
    expect(exitCrossfadeDelayMs(false) + fade).toBe(BALANCE.timeShift.saidaMs);
    expect(exitCrossfadeDelayMs(true) + fade).toBe(BALANCE.timeShift.reduzirFlashesMs);
  });

  it('finds the M01 to M05 stems by track id, whatever the rest of the file name', () => {
    const tracks = matchMusicTracks([
      'm02_cronica_passado.ogg',
      'M01.ogg',
      'M03-futuro.OGG',
      'M04_combate.ogg',
      'M05.ogg',
      'M011_menu.ogg',
      'M01.wav',
    ]);
    expect(tracks).toEqual({
      presente: 'M01.ogg',
      passado: 'm02_cronica_passado.ogg',
      futuro: 'M03-futuro.OGG',
      combatePassado: 'M04_combate.ogg',
      combateFuturo: 'M05.ogg',
    });
  });

  it('leaves a layer out when its stem has not been delivered', () => {
    expect(matchMusicTracks(['M01.ogg'])).toEqual({ presente: 'M01.ogg' });
    expect(matchMusicTracks([])).toEqual({});
  });

  it('accepts a stem only when it has exactly the loop length at the context sample rate', () => {
    expect(fitsMusicLoop(1_693_440, 44_100)).toBe(true);
    expect(fitsMusicLoop(1_843_200, 48_000)).toBe(true);
    expect(fitsMusicLoop(1_693_440, 48_000)).toBe(false);
    expect(fitsMusicLoop(1_600_000, 48_000)).toBe(false);
    expect(fitsMusicLoop(1_843_201, 48_000)).toBe(false);
  });

  it('tells which stem is off and the loop length it needs, at the context rate and at 44.1 kHz', () => {
    expect(stemLengthWarning('M03_futuro.ogg', 1_741_496, 48_000)).toBe(
      'Música M03_futuro.ogg tem 1741496 amostras, mas o loop precisa de 1843200 a 48000 Hz (1.693.440 a 44,1 kHz); usando o arranjo sintetizado.',
    );
  });
});
