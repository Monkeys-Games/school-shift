export type MusicLayer = 'presente' | 'passado' | 'futuro' | 'combatePassado' | 'combateFuturo';
type CombatMusicLayer = Extract<MusicLayer, 'combatePassado' | 'combateFuturo'>;

const COMBAT_MUSIC_LAYERS: readonly CombatMusicLayer[] = ['combatePassado', 'combateFuturo'];
const START_DELAY_S = 0.1;
const DEFAULT_THEME_FADE_MS = 250;
const DEFAULT_COMBAT_FADE_MS = 400;
const MS_PER_S = 1000;

function isCombatMusicLayer(layer: MusicLayer): layer is CombatMusicLayer {
  return (COMBAT_MUSIC_LAYERS as readonly MusicLayer[]).includes(layer);
}

export class AudioDirector {
  private gains = new Map<MusicLayer, GainNode>();
  private sources: AudioBufferSourceNode[] = [];
  private startedAt = 0;
  private target: MusicLayer = 'presente';
  private combatTarget: MusicLayer | null = null;

  constructor(
    private ctx: BaseAudioContext,
    private master: AudioNode,
  ) {}

  startTheme(buffers: Partial<Record<MusicLayer, AudioBuffer>>, initial: MusicLayer): void {
    this.stop();
    this.startedAt = this.ctx.currentTime + START_DELAY_S;
    this.target = initial;
    for (const layer of Object.keys(buffers) as MusicLayer[]) {
      const buffer = buffers[layer];
      if (buffer) this.addLayer(layer, buffer);
    }
  }

  addLayer(layer: MusicLayer, buffer: AudioBuffer): void {
    const at = Math.max(this.startedAt, this.ctx.currentTime + START_DELAY_S);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = layer === this.target || layer === this.combatTarget ? 1 : 0;
    source.connect(gain).connect(this.master);
    source.start(at, (at - this.startedAt) % buffer.duration);
    this.gains.set(layer, gain);
    this.sources.push(source);
  }

  crossfade(to: MusicLayer, fadeMs = DEFAULT_THEME_FADE_MS, delayMs = 0): void {
    this.target = to;
    for (const [layer, gain] of this.gains) {
      if (isCombatMusicLayer(layer)) continue;
      this.rampGain(gain, layer === to ? 1 : 0, fadeMs, delayMs);
    }
  }

  setCombat(layer: CombatMusicLayer | null, fadeMs = DEFAULT_COMBAT_FADE_MS, delayMs = 0): void {
    this.combatTarget = layer;
    for (const name of COMBAT_MUSIC_LAYERS) {
      const gain = this.gains.get(name);
      if (gain) this.rampGain(gain, name === layer ? 1 : 0, fadeMs, delayMs);
    }
  }

  stop(): void {
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        continue;
      }
    }
    this.sources = [];
    this.gains.clear();
  }

  private rampGain(gain: GainNode, target: number, fadeMs: number, delayMs: number): void {
    const now = this.ctx.currentTime;
    const startAt = now + delayMs / MS_PER_S;
    const param = gain.gain;
    const current = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(current, now);
    if (delayMs > 0) param.setValueAtTime(current, startAt);
    param.linearRampToValueAtTime(target, startAt + fadeMs / MS_PER_S);
  }
}
