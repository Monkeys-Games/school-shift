// GDD 12.2 / 15.5 — música adaptativa por stems sincronizados.
// Todos os stems começam no mesmo instante em loop; o "shift" musical é só troca de ganho.
// Ainda não há stems em public/assets/audio/music — esta classe fica pronta para quando chegarem.
// Use o AudioContext do Phaser (this.sound.context) para que SFX e música dividam o relógio.

export type MusicLayer = 'presente' | 'passado' | 'futuro' | 'combatePassado' | 'combateFuturo';

const START_DELAY_S = 0.1;

export class AudioDirector {
  private gains = new Map<MusicLayer, GainNode>();
  private sources: AudioBufferSourceNode[] = [];
  private startedAt = 0;
  private target: MusicLayer = 'presente';
  private combatTarget: MusicLayer | null = null;

  constructor(
    private ctx: AudioContext,
    private master: GainNode,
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
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const g = this.ctx.createGain();
    g.gain.value = layer === this.target || layer === this.combatTarget ? 1 : 0;
    src.connect(g).connect(this.master);
    src.start(at, (at - this.startedAt) % buffer.duration);
    this.gains.set(layer, g);
    this.sources.push(src);
  }

  crossfade(to: MusicLayer, ms = 250): void {
    this.target = to;
    const t = this.ctx.currentTime;
    for (const [layer, g] of this.gains) {
      if (layer.startsWith('combate')) continue; // camadas de combate têm controle próprio
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(layer === to ? 1 : 0, t + ms / 1000);
    }
  }

  setCombat(layer: 'combatePassado' | 'combateFuturo' | null, ms = 400): void {
    this.combatTarget = layer;
    const t = this.ctx.currentTime;
    for (const name of ['combatePassado', 'combateFuturo'] as const) {
      const g = this.gains.get(name);
      if (!g) continue;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(name === layer ? 1 : 0, t + ms / 1000);
    }
  }

  /** Ao ocultar a aba: ctx.suspend(); ao voltar: ctx.resume() — os stems seguem alinhados. */
  suspend(): Promise<void> {
    return this.ctx.suspend();
  }

  resume(): Promise<void> {
    return this.ctx.resume();
  }

  stop(): void {
    for (const s of this.sources) {
      try {
        s.stop();
      } catch {
        /* já parado */
      }
    }
    this.sources = [];
    this.gains.clear();
  }
}
