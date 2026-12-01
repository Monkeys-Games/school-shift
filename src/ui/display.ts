// Liga as opções de vídeo/áudio ao Phaser: tamanho do canvas, zoom das câmeras, nitidez dos
// textos, volume e contador de FPS. As cenas continuam usando coordenadas 480×270.
import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';
import { cameraCenterY, computeLayout, type ContentSpan, type DisplayLayout } from '@/core/displayLayout';
import { save } from '@/core/services';
import { applyColorFilter } from '@/systems/ColorFilterFx';
import { applyMusicVolume } from '@/systems/MusicPlayer';
import { keepEscapeInFullscreen } from '@/ui/fullscreenEscape';

let game: Phaser.Game | null = null;
let layout: DisplayLayout = currentLayout();
let fpsTimer: number | undefined;

function currentLayout(): DisplayLayout {
  const v = save.data.opcoes.video;
  return computeLayout({ w: window.innerWidth, h: window.innerHeight }, window.devicePixelRatio || 1, v.escala, v.render);
}

/** Zoom-base das câmeras (pixels desenhados por pixel lógico). Efeitos de zoom multiplicam este valor. */
export function baseZoom(): number {
  return layout.zoom;
}

/** Resolução dos textos: igual ao zoom, para o texto ser desenhado já no tamanho final. */
export function textResolution(): number {
  return Math.min(6, Math.max(1, layout.zoom));
}

/** Configuração inicial do Phaser (canvas já no tamanho certo, sem piscar). */
export function initialScaleConfig(): Phaser.Types.Core.ScaleConfig {
  return {
    mode: Phaser.Scale.NONE,
    width: layout.backW,
    height: layout.backH,
    zoom: layout.cssW / layout.backW,
    autoCenter: Phaser.Scale.NO_CENTER, // o #game (flex) centraliza
  };
}

export function initDisplay(g: Phaser.Game): void {
  game = g;
  for (const scene of g.scene.scenes) {
    scene.events.on(Phaser.Scenes.Events.READY, () => setupScene(scene));
    scene.events.on(Phaser.Scenes.Events.CREATE, () => setupScene(scene));
  }
  let t: number | undefined;
  window.addEventListener('resize', () => {
    window.clearTimeout(t);
    t = window.setTimeout(applyDisplay, 80);
  });
  applyDisplay();
  applyAudio();
  applyFps();
  keepEscapeInFullscreen(document, navigator);
}

export function applyColorFilters(): void {
  if (!game) return;
  for (const scene of runningScenes(game)) applyColorFilter(scene, save.data.opcoes.daltonismo);
}

function runningScenes(g: Phaser.Game): Phaser.Scene[] {
  return g.scene.scenes.filter((scene) => {
    const status = scene.sys.settings.status;
    return status >= Phaser.Scenes.RUNNING && status <= Phaser.Scenes.SLEEPING;
  });
}

/** Recalcula tudo a partir das opções salvas e aplica sem recarregar a página. */
export function applyDisplay(): void {
  if (!game) return;
  layout = currentLayout();
  game.scale.resize(layout.backW, layout.backH);
  game.scale.setZoom(layout.cssW / layout.backW);
  for (const scene of runningScenes(game)) setupScene(scene);
}

const contentSpans = new WeakMap<Phaser.Scene, ContentSpan>();

export function setContentSpan(scene: Phaser.Scene, span: ContentSpan): void {
  contentSpans.set(scene, span);
  if (layout) frameCameras(scene);
}

function frameCameras(scene: Phaser.Scene): void {
  const span = contentSpans.get(scene);
  const centerY = span ? cameraCenterY(layout.backH / layout.zoom, span) : GAME_HEIGHT / 2;
  for (const cam of scene.cameras.cameras) cam.centerOn(GAME_WIDTH / 2, centerY);
}

function setupScene(scene: Phaser.Scene): void {
  for (const cam of scene.cameras.cameras) {
    cam.setSize(layout.backW, layout.backH);
    cam.setZoom(layout.zoom);
  }
  frameCameras(scene);
  applyColorFilter(scene, save.data.opcoes.daltonismo);
  sweepTexts(scene.children.list);
}

function sweepTexts(list: Phaser.GameObjects.GameObject[]): void {
  const res = textResolution();
  for (const obj of list) {
    if (obj instanceof Phaser.GameObjects.Text) {
      if (obj.style.resolution !== res) obj.setResolution(res);
    } else if (obj instanceof Phaser.GameObjects.Container) sweepTexts(obj.list);
  }
}

export function applyAudio(): void {
  if (!game) return;
  game.sound.volume = save.data.opcoes.volume.geral;
  applyMusicVolume();
}

export function applyFps(): void {
  const el = document.getElementById('fps');
  if (!el || !game) return;
  window.clearInterval(fpsTimer);
  const on = save.data.opcoes.video.mostrarFps;
  el.style.display = on ? 'block' : 'none';
  if (on) fpsTimer = window.setInterval(() => (el.textContent = `${Math.round(game!.loop.actualFps)} FPS`), 500);
}

export function isFullscreen(): boolean {
  return game?.scale.isFullscreen ?? false;
}

/** Precisa ser chamado dentro de um evento do usuário (clique ou tecla), senão o navegador bloqueia. */
export function toggleFullscreen(): void {
  if (!game) return;
  if (game.scale.isFullscreen) game.scale.stopFullscreen();
  else game.scale.startFullscreen();
}
