import Phaser from 'phaser';
import { COLORS } from '@/config/constants';
import { BootScene } from '@/scenes/BootScene';
import { PreloadScene } from '@/scenes/PreloadScene';
import { TitleScene } from '@/scenes/TitleScene';
import { ClassroomScene } from '@/scenes/ClassroomScene';
import { MapScene } from '@/scenes/MapScene';
import { BoletimScene } from '@/scenes/BoletimScene';
import { WorldScene } from '@/scenes/WorldScene';
import { HudScene } from '@/scenes/HudScene';
import { RunEndScene } from '@/scenes/RunEndScene';
import { OptionsScene } from '@/scenes/OptionsScene';
import { CollectionScene } from '@/scenes/CollectionScene';
import { ControlsScene } from '@/scenes/ControlsScene';
import { CreditsScene } from '@/scenes/CreditsScene';
import { initDisplay, initialScaleConfig } from '@/ui/display';
import { initMusic } from '@/systems/MusicPlayer';
import { initSfx } from '@/systems/SfxPlayer';
import { telemetry } from '@/core/services';
import { TELEMETRY_DUMP_CODE } from '@/core/Telemetry';
import { currentLocale, tr } from '@/core/i18n';
import type { Locale } from '@/core/locale';

const HTML_LANG: Record<Locale, string> = { en: 'en', pt: 'pt-BR' };

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: COLORS.noite,
  pixelArt: true,
  roundPixels: true,
  // Canvas na resolução real da tela; as câmeras dão zoom para manter o mundo em 480×270 (src/ui/display.ts).
  scale: initialScaleConfig(),
  physics: { default: 'arcade', arcade: { debug: false } },
  input: { mouse: { preventDefaultWheel: true } },
  disableContextMenu: true,
  scene: [BootScene, PreloadScene, TitleScene, ClassroomScene, WorldScene, HudScene, MapScene, BoletimScene, RunEndScene, OptionsScene, CreditsScene, ControlsScene, CollectionScene],
});

// GDD 15.4 (5, 6) — foco do canvas e Shift+clique.
game.events.once(Phaser.Core.Events.READY, () => {
  initDisplay(game);
  initSfx(game);
  initMusic(game);
  const canvas = game.canvas;
  const overlay = document.getElementById('focus-overlay');
  document.documentElement.lang = HTML_LANG[currentLocale()];
  if (overlay) overlay.textContent = tr('Clique para continuar');
  canvas.tabIndex = 0;
  canvas.addEventListener('mousedown', (e) => {
    if (e.shiftKey) e.preventDefault(); // evita seleção de texto / abrir link em nova janela
    canvas.focus();
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === TELEMETRY_DUMP_CODE && !e.repeat) telemetry.dump();
  });
  window.addEventListener('blur', () => overlay?.classList.add('visible'));
  overlay?.addEventListener('click', () => {
    overlay.classList.remove('visible');
    canvas.focus();
  });
});

if (import.meta.env.DEV) Object.assign(window, { game });
