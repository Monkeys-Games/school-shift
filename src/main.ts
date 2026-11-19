import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';
import { BootScene } from '@/scenes/BootScene';
import { PreloadScene } from '@/scenes/PreloadScene';
import { TitleScene } from '@/scenes/TitleScene';
import { ClassroomScene } from '@/scenes/ClassroomScene';
import { MapScene } from '@/scenes/MapScene';
import { BoletimScene } from '@/scenes/BoletimScene';
import { WorldScene } from '@/scenes/WorldScene';
import { HudScene } from '@/scenes/HudScene';
import { RunEndScene } from '@/scenes/RunEndScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: COLORS.noite,
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { debug: false } },
  input: { mouse: { preventDefaultWheel: true } },
  disableContextMenu: true,
  scene: [BootScene, PreloadScene, TitleScene, ClassroomScene, WorldScene, HudScene, MapScene, BoletimScene, RunEndScene],
});

// GDD 15.4 (5, 6) — foco do canvas e Shift+clique.
game.events.once(Phaser.Core.Events.READY, () => {
  const canvas = game.canvas;
  const overlay = document.getElementById('focus-overlay');
  canvas.tabIndex = 0;
  canvas.addEventListener('mousedown', (e) => {
    if (e.shiftKey) e.preventDefault(); // evita seleção de texto / abrir link em nova janela
    canvas.focus();
  });
  window.addEventListener('blur', () => overlay?.classList.add('visible'));
  overlay?.addEventListener('click', () => {
    overlay.classList.remove('visible');
    canvas.focus();
  });
});

if (import.meta.env.DEV) Object.assign(window, { game });
