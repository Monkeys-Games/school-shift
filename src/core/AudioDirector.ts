// GDD 12.2 / 15.5 — música adaptativa por stems sincronizados.
// Todos os stems começam no mesmo instante em loop; o "shift" musical é só troca de ganho.
// Ainda não há stems em public/assets/audio/music — esta classe fica pronta para quando chegarem.
// Use o AudioContext do Phaser (this.sound.context) para que SFX e música dividam o relógio.

export type MusicLayer = 'presente' | 'passado' | 'futuro' | 'combatePassado' | 'combateFuturo';

export class AudioDirector {
  private gains = new Map<MusicLayer, GainNode>();
  private sources: AudioBufferSourceNode[] = [];

  constructor(
    private ctx: AudioContext,
    private master: GainNode,
  ) {}

  startTheme(buffers: Partial<Record<MusicLayer, AudioBuffer>>, initial: MusicLayer): void {
    this.stop();
    const t0 = this.ctx.currentTime + 0.1; // mesmo instante para todos
    for (const layer of Object.keys(buffers) as MusicLayer[]) {
      const buffer = buffers[layer];
      if (!buffer) continue;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true; // loop sample-accurate (OGG decodificado)
      const g = this.ctx.createGain();
      g.gain.value = layer === initial ? 1 : 0;
      src.connect(g).connect(this.master);
      src.start(t0);
      this.gains.set(layer, g);
      this.sources.push(src);
    }
  }

  crossfade(to: MusicLayer, ms = 250): void {
    const t = this.ctx.currentTime;
    for (const [layer, g] of this.gains) {
      if (layer.startsWith('combate')) continue; // camadas de combate têm controle próprio
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(layer === to ? 1 : 0, t + ms / 1000);
    }
  }

  setCombat(layer: 'combatePassado' | 'combateFuturo' | null, ms = 400): void {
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
