import Phaser from 'phaser';
import { SYNERGY_CHIME, synergyChimeNotes } from '@/core/synergyChime';
import type { SynergyLevel } from '@/data/types';

const SILENCE = 0.0001;

export function playSynergyChime(sound: Phaser.Sound.BaseSoundManager, level: SynergyLevel, volume: number): void {
  if (!(sound instanceof Phaser.Sound.WebAudioSoundManager) || volume <= 0) return;
  const context = sound.context;
  if (context.state !== 'running') return;
  const startAt = context.currentTime;
  synergyChimeNotes(level).forEach((frequency, index) => {
    playNote(context, sound.destination, frequency, startAt + index * SYNERGY_CHIME.noteGapS, volume);
  });
}

function playNote(context: AudioContext, destination: AudioNode, frequency: number, at: number, volume: number): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(SILENCE, at);
  gain.gain.linearRampToValueAtTime(SYNERGY_CHIME.peakGain * volume, at + SYNERGY_CHIME.attackS);
  gain.gain.exponentialRampToValueAtTime(SILENCE, at + SYNERGY_CHIME.noteLengthS);
  oscillator.connect(gain).connect(destination);
  oscillator.start(at);
  oscillator.stop(at + SYNERGY_CHIME.noteLengthS);
}
