import Phaser from 'phaser';
import { bus, save } from '@/core/services';
import { SFX, SfxRouter, type SfxDef, type SfxId } from '@/core/sfx';
import { zzfxSamples } from '@/core/zzfx';

const ZZFX_MASTER_GAIN = 0.3;
const MAX_VOICES = 12;
const DEFAULT_RANDOMNESS = 0.05;

export class SfxPlayer {
  private buffers = new Map<SfxId, AudioBuffer>();
  private loops = new Map<SfxId, AudioBufferSourceNode>();
  private voices = 0;
  private router: SfxRouter;

  constructor(private sound: Phaser.Sound.WebAudioSoundManager) {
    this.router = new SfxRouter(bus, { play: (id) => this.play(id), stop: (id) => this.stop(id) });
  }

  play(id: SfxId): void {
    const volume = save.data.opcoes.volume.sfx;
    const context = this.sound.context;
    if (volume <= 0 || context.state !== 'running' || this.voices >= MAX_VOICES) return;

    const def: SfxDef = SFX[id];
    if (def.loop) this.stop(id);

    const source = context.createBufferSource();
    source.buffer = this.bufferFor(id, context);
    source.loop = def.loop === true;
    source.playbackRate.value = randomPlaybackRate(def.zzfx[1] ?? DEFAULT_RANDOMNESS);
    if (source.loop) this.loops.set(id, source);

    const gain = context.createGain();
    gain.gain.value = ZZFX_MASTER_GAIN * volume;
    source.connect(gain).connect(this.sound.destination);
    this.voices++;
    source.onended = () => {
      this.voices--;
      source.disconnect();
      gain.disconnect();
    };
    source.start();
  }

  stop(id: SfxId): void {
    const source = this.loops.get(id);
    if (!source) return;
    this.loops.delete(id);
    source.stop();
  }

  dispose(): void {
    this.router.dispose();
    for (const id of [...this.loops.keys()]) this.stop(id);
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
