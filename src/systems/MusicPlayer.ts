import Phaser from 'phaser';
import musicFiles from 'virtual:music-manifest';
import { BALANCE } from '@/config/balance';
import { AudioDirector, type MusicLayer } from '@/core/AudioDirector';
import { combatLayerFor, loopSampleCount, MUSIC_LAYERS, renderMusicLayer } from '@/core/music';
import { exitCrossfadeDelayMs, fitsMusicLoop, matchMusicTracks } from '@/core/musicCues';
import { MusicRouter, type MusicChangeCause, type MusicState } from '@/core/musicRouter';
import { bus, save } from '@/core/services';

const MUSIC_DIR = 'assets/audio/music';
const MUSIC_TRACKS = matchMusicTracks(musicFiles);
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
  private disposed = false;

  constructor(
    game: Phaser.Game,
    private sound: Phaser.Sound.WebAudioSoundManager,
  ) {
    const context = sound.context;
    this.master = context.createGain();
    this.master.connect(sound.destination);
    this.applyVolume();
    this.director = new AudioDirector(context, this.master);
    this.router = new MusicRouter(bus, (next, previous, cause) => this.applyState(next, previous, cause));
    void this.loadLayers();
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
    this.disposed = true;
    this.router.dispose();
    this.director.stop();
  }

  private setHidden(hidden: boolean): void {
    this.hidden = hidden;
    this.applyVolume();
  }

  private applyState(next: MusicState, previous: MusicState, cause: MusicChangeCause): void {
    const themeChanged = next.theme !== previous.theme;
    const switchFadeMs = BALANCE.timeShift.musicCrossfadeMs;
    const delayMs = cause === 'shiftExit' ? exitCrossfadeDelayMs(save.data.opcoes.reduzirFlashes) : 0;
    if (themeChanged) this.director.crossfade(next.theme, switchFadeMs, delayMs);
    const combatLayer = next.combat ? combatLayerFor(next.theme) : null;
    if (themeChanged) {
      this.director.setCombat(combatLayer, switchFadeMs, delayMs);
      return;
    }
    this.director.setCombat(combatLayer, next.combat ? COMBAT_IN_MS : COMBAT_OUT_MS);
  }

  private async loadLayers(): Promise<void> {
    for (const layer of MUSIC_LAYERS) {
      const buffer = await this.loadLayer(layer);
      if (this.disposed) return;
      this.buffers.set(layer, buffer);
      if (this.started) this.director.addLayer(layer, buffer);
      this.startWhenRunning();
      await nextTask();
    }
  }

  private async loadLayer(layer: MusicLayer): Promise<AudioBuffer> {
    const file = MUSIC_TRACKS[layer];
    if (!file) return this.synthesizeLayer(layer);
    let buffer: AudioBuffer;
    try {
      buffer = await this.decodeTrack(file);
    } catch {
      console.warn(`Música ${file} não pôde ser lida; usando o arranjo sintetizado.`);
      return this.synthesizeLayer(layer);
    }
    if (this.fitsLoop(file, buffer)) return buffer;
    return this.synthesizeLayer(layer);
  }

  private fitsLoop(file: string, buffer: AudioBuffer): boolean {
    const sampleRate = this.sound.context.sampleRate;
    if (fitsMusicLoop(buffer.length, sampleRate)) return true;
    const expected = loopSampleCount(sampleRate);
    console.warn(
      `Música ${file} tem ${buffer.length} amostras, mas o loop precisa de ${expected} a ${sampleRate} Hz (1.693.440 a 44,1 kHz); usando o arranjo sintetizado.`,
    );
    return false;
  }

  private async decodeTrack(file: string): Promise<AudioBuffer> {
    const response = await fetch(`${MUSIC_DIR}/${encodeURIComponent(file)}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return this.sound.context.decodeAudioData(await response.arrayBuffer());
  }

  private synthesizeLayer(layer: MusicLayer): AudioBuffer {
    const context = this.sound.context;
    const samples = renderMusicLayer(layer, context.sampleRate);
    const buffer = context.createBuffer(1, samples.length, context.sampleRate);
    buffer.getChannelData(0).set(samples);
    return buffer;
  }

  private startWhenRunning(): void {
    if (this.started || !this.gameStarted || this.sound.context.state !== 'running' || this.buffers.size === 0) return;
    this.started = true;
    const { theme, combat } = this.router.state;
    this.director.setCombat(combat ? combatLayerFor(theme) : null, 0);
    this.director.startTheme(Object.fromEntries(this.buffers), theme);
  }
}

function nextTask(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve));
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
