import Phaser from 'phaser';
import { COLORS, SCENE_KEYS } from '@/config/constants';
import { bus, save } from '@/core/services';
import { HEROES } from '@/data/content';
import { queueAtlases, registerAtlasAnimations } from '@/systems/AtlasLoader';
import { hexToNumber } from '@/ui/text';
import { MONKEYS_LOGO_KEY } from '@/scenes/CreditsScene';
import { leaveToTitle } from '@/ui/boardTransition';
import { IntroSequence } from '@/ui/introSequence';
import { waitForFirstInput } from '@/ui/startPrompt';
import { TITLE_ART_KEY, TITLE_ART_PATH } from '@/ui/titleBackdrop';

export class PreloadScene extends Phaser.Scene {
  private intro!: IntroSequence;
  private leaving = false;

  constructor() {
    super(SCENE_KEYS.preload);
  }

  preload(): void {
    this.leaving = false;
    const animated = !save.data.opcoes.reduzirFlashes;
    this.intro = new IntroSequence(this, {
      logoKey: MONKEYS_LOGO_KEY,
      animated,
      saveWarning: !save.persistente,
      onFinish: () => this.goToTitle(),
    });
    waitForFirstInput(this, animated, () => {
      bus.emit('ui:gameStarted');
      this.intro.begin();
    });
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => this.intro.setLoadProgress(progress));
    queueAtlases(this);
    this.load.image(TITLE_ART_KEY, TITLE_ART_PATH);
  }

  create(): void {
    this.makePlaceholderTextures();
    registerAtlasAnimations(this);
    this.intro.markLoaded();
    this.scene.launch(SCENE_KEYS.controls);
    this.scene.launch(SCENE_KEYS.collection);
  }

  private goToTitle(): void {
    if (this.leaving) return;
    this.leaving = true;
    leaveToTitle(this, 'jogar');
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
