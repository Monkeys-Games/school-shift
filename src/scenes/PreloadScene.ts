import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { save } from '@/core/services';
import { HEROES } from '@/data/content';
import { queueAtlases, registerAtlasAnimations } from '@/systems/AtlasLoader';
import { chalkText, hexToNumber, INK } from '@/ui/text';

/**
 * Carrega atlas e áudio (quando existirem) e gera texturas placeholder.
 * Termina na tela "Clique para começar a aula", que desbloqueia o AudioContext (GDD 15.5).
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.preload);
  }

  preload(): void {
    queueAtlases(this);
    // this.load.audio('tema-presente', 'assets/audio/music/tema-presente.ogg');
  }

  create(): void {
    this.makePlaceholderTextures();
    registerAtlasAnimations(this);

    const cx = GAME_WIDTH / 2;
    chalkText(this, cx, GAME_HEIGHT / 2 - 10, 'Clique para começar a aula', { size: 12, align: 'center' }).setOrigin(0.5);
    if (!save.persistente) {
      chalkText(this, cx, GAME_HEIGHT / 2 + 14, 'Aviso: o progresso não será salvo neste navegador.', {
        size: 8,
        color: INK.perigo,
        align: 'center',
      }).setOrigin(0.5);
    }

    this.input.once('pointerdown', () => {
      const ctx = (this.sound as Phaser.Sound.WebAudioSoundManager).context;
      void ctx?.resume();
      this.game.canvas.focus();
      this.scene.start(SCENE_KEYS.title);
    });
  }

  private makePlaceholderTextures(): void {
    const g = this.make.graphics({}, false);

    g.fillStyle(0xffffff).fillRect(0, 0, 2, 2);
    g.generateTexture('pixel', 2, 2).clear();

    for (const h of HEROES) {
      const cor = hexToNumber(h.cor);
      g.fillStyle(0x000000).fillRect(0, 0, 12, 16);
      g.fillStyle(cor).fillRect(1, 1, 10, 14);
      g.fillStyle(COLORS.giz).fillRect(3, 4, 2, 2).fillRect(7, 4, 2, 2);
      g.generateTexture(`hero-${h.id}`, 12, 16).clear();
    }

    g.fillStyle(0x000000).fillCircle(6, 6, 6);
    g.fillStyle(0xd8d0b8).fillCircle(6, 6, 5);
    g.fillStyle(COLORS.perigo).fillRect(3, 4, 2, 2).fillRect(7, 4, 2, 2);
    g.generateTexture('enemy-PASSADO', 12, 12).clear();

    g.fillStyle(0x000000).fillRect(0, 0, 12, 12);
    g.fillStyle(0x5ad1e0).fillRect(1, 1, 10, 10);
    g.fillStyle(0xff3fa0).fillRect(2, 5, 8, 2);
    g.generateTexture('enemy-FUTURO', 12, 12).clear();

    g.fillStyle(COLORS.giz).fillCircle(2, 2, 2);
    g.generateTexture('projectile', 4, 4).clear();

    g.fillStyle(COLORS.perigo).fillCircle(3, 3, 3);
    g.fillStyle(0xffd0c0).fillCircle(3, 3, 1);
    g.generateTexture('enemyShot', 6, 6).clear();

    // Estandarte (fase 2 do Rei Sem Rosto)
    g.fillStyle(0x3a2a1a).fillRect(1, 0, 2, 18);
    g.fillStyle(0x8a1a2a).fillRect(3, 1, 9, 10);
    g.fillStyle(COLORS.dourado).fillRect(6, 4, 3, 3);
    g.generateTexture('banner', 12, 18).clear();

    g.destroy();
  }
}
