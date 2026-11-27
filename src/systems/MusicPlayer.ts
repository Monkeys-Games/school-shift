import Phaser from 'phaser';
import { AudioDirector, type MusicLayer } from '@/core/AudioDirector';
import { combatLayerFor, MUSIC_LAYERS, renderMusicLayer } from '@/core/music';
import { MusicRouter, type MusicState } from '@/core/musicRouter';
import { bus, save } from '@/core/services';

const SWITCH_FADE_MS = 250;
const COMBAT_IN_MS = 500;
const COMBAT_OUT_MS = 2000;

export class MusicPlayer {
  private director: AudioDirector;
  private router: MusicRouter;
  private master: GainNode;
  private buffers = new Map<MusicLayer, AudioBuffer>();
  private started = false;
  private hidden = false;
  private gameStarted = false;

  constructor(
    game: Phaser.Game,
    private sound: Phaser.Sound.WebAudioSoundManager,
  ) {
    const context = sound.context;
    this.master = context.createGain();
    this.master.connect(sound.destination);
    this.applyVolume();
    this.director = new AudioDirector(context, this.master);
    this.router = new MusicRouter(bus, (next, previous) => this.applyState(next, previous));
    this.renderNext();
    context.addEventListener('statechange', () => this.startWhenRunning());
    bus.once('ui:gameStarted', () => {
      this.gameStarted = true;
      this.startWhenRunning();
    });
    game.events.on(Phaser.Core.Events.HIDDEN, () => this.setHidden(true));
    game.events.on(Phaser.Core.Events.VISIBLE, () => this.setHidden(false));
  }

  applyVolume(): void {
    this.master.gain.value = this.hidden ? 0 : save.data.opcoes.volume.musica;
  }

  dispose(): void {
    this.router.dispose();
    this.director.stop();
  }

  private setHidden(hidden: boolean): void {
    this.hidden = hidden;
    this.applyVolume();
  }

  private applyState(next: MusicState, previous: MusicState): void {
    const themeChanged = next.theme !== previous.theme;
    if (themeChanged) this.director.crossfade(next.theme, SWITCH_FADE_MS);
    const combatFadeMs = themeChanged ? SWITCH_FADE_MS : next.combat ? COMBAT_IN_MS : COMBAT_OUT_MS;
    this.director.setCombat(next.combat ? combatLayerFor(next.theme) : null, combatFadeMs);
  }

  private renderNext(): void {
    const layer = MUSIC_LAYERS.find((l) => !this.buffers.has(l));
    if (!layer) return;
    const context = this.sound.context;
    const samples = renderMusicLayer(layer, context.sampleRate);
    const buffer = context.createBuffer(1, samples.length, context.sampleRate);
    buffer.getChannelData(0).set(samples);
    this.buffers.set(layer, buffer);
    if (this.started) this.director.addLayer(layer, buffer);
    this.startWhenRunning();
    window.setTimeout(() => this.renderNext());
  }

  private startWhenRunning(): void {
    if (this.started || !this.gameStarted || this.sound.context.state !== 'running' || this.buffers.size === 0) return;
    this.started = true;
    const { theme, combat } = this.router.state;
    this.director.setCombat(combat ? combatLayerFor(theme) : null, 0);
    this.director.startTheme(Object.fromEntries(this.buffers), theme);
  }
}

let player: MusicPlayer | null = null;

export function initMusic(game: Phaser.Game): MusicPlayer | null {
  if (!(game.sound instanceof Phaser.Sound.WebAudioSoundManager)) return null;
  player = new MusicPlayer(game, game.sound);
  Object.assign(globalThis, { shiftMusic: player });
  return player;
}

export function applyMusicVolume(): void {
  player?.applyVolume();
}
