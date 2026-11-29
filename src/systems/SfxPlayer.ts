import Phaser from 'phaser';
import { bus, save } from '@/core/services';
import { SFX, SfxRouter, type SfxCue, type SfxDef, type SfxId } from '@/core/sfx';
import { zzfxSamples } from '@/core/zzfx';

const ZZFX_MASTER_GAIN = 0.3;
const MAX_VOICES = 12;
const DEFAULT_RANDOMNESS = 0.05;

export class SfxPlayer {
  private buffers = new Map<SfxId, AudioBuffer>();
  private voices = 0;
  private router: SfxRouter;

  constructor(private sound: Phaser.Sound.WebAudioSoundManager) {
    this.router = new SfxRouter(bus, { play: (id, cue) => this.play(id, cue) });
  }

  play(id: SfxId, { rate = 1, delayMs = 0 }: SfxCue = {}): void {
    const volume = save.data.opcoes.volume.sfx;
    const context = this.sound.context;
    if (volume <= 0 || context.state !== 'running' || this.voices >= MAX_VOICES) return;

    const def: SfxDef = SFX[id];
    const source = context.createBufferSource();
    source.buffer = this.bufferFor(id, context);
    source.playbackRate.value = rate * randomPlaybackRate(def.zzfx[1] ?? DEFAULT_RANDOMNESS);

    const gain = context.createGain();
    gain.gain.value = ZZFX_MASTER_GAIN * volume;
    source.connect(gain).connect(this.sound.destination);
    this.voices++;
    source.onended = () => {
      this.voices--;
      source.disconnect();
      gain.disconnect();
    };
    source.start(context.currentTime + delayMs / 1000);
  }

  dispose(): void {
    this.router.dispose();
  }

  private bufferFor(id: SfxId, context: AudioContext): AudioBuffer {
    const cached = this.buffers.get(id);
    if (cached) return cached;
    const params = [...SFX[id].zzfx];
    params[1] = 0;
    const samples = zzfxSamples(params, context.sampleRate);
    const buffer = context.createBuffer(1, Math.max(1, samples.length), context.sampleRate);
    buffer.getChannelData(0).set(samples);
    this.buffers.set(id, buffer);
    return buffer;
  }
}

function randomPlaybackRate(randomness: number): number {
  return 1 + randomness * (Math.random() * 2 - 1);
}

export function initSfx(game: Phaser.Game): SfxPlayer | null {
  if (!(game.sound instanceof Phaser.Sound.WebAudioSoundManager)) return null;
  const player = new SfxPlayer(game.sound);
  Object.assign(globalThis, { shiftSfx: player });
  return player;
}
