import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';
import { INTRO_TIMING, chalkLineProgress, introStage, isIntroFinished } from '@/core/introTimeline';
import { logoOffsetY, logoShadowScale } from '@/core/logoMotion';
import { chalkText, INK } from '@/ui/text';
import { tr } from '@/core/i18n';

export interface IntroOptions {
  logoKey: string;
  animated: boolean;
  saveWarning: boolean;
  onFinish: () => void;
}

const CX = GAME_WIDTH / 2;
const LOGO_Y = 110;
const SHADOW_OFFSET_Y = 38;
const STUDIO_Y = 168;
const PRESENTS_Y = 184;
const LINE = { left: 130, right: 350, y: 146, width: 2 } as const;
const BOARD_TEXT_Y = 170;
const WARNING_Y = 214;
const CHALK_STICK = { width: 14, height: 4, offsetY: -3 } as const;

export class IntroSequence {
  private startedAt: number | null = null;
  private begun = false;
  private loadProgress = 0;
  private loaded = false;
  private finished = false;
  private studioShown = false;
  private boardShown = false;
  private readonly logo: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly studioTexts: Phaser.GameObjects.Text[];
  private readonly board: Phaser.GameObjects.Container;
  private readonly line: Phaser.GameObjects.Graphics;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly options: IntroOptions,
  ) {
    this.shadow = scene.add.ellipse(CX, LOGO_Y + SHADOW_OFFSET_Y, 64, 7, 0x000000, 0.45).setVisible(false);
    this.logo = scene.add.image(CX, LOGO_Y, options.logoKey).setVisible(false);
    this.studioTexts = [
      chalkText(scene, CX, STUDIO_Y, 'Monkeys Games', { size: 13, align: 'center', color: INK.dourado }).setOrigin(0.5),
      chalkText(scene, CX, PRESENTS_Y, tr('apresenta'), { size: 8, align: 'center', color: INK.apagado }).setOrigin(0.5),
    ];
    for (const t of this.studioTexts) t.setAlpha(0);
    this.line = scene.add.graphics();
    this.board = this.buildBoard();
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.tick, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, this.tick, this));
  }

  begin(): void {
    this.begun = true;
    this.logo.setVisible(true);
    this.shadow.setVisible(true);
  }

  setLoadProgress(progress: number): void {
    this.loadProgress = progress;
  }

  markLoaded(): void {
    this.loaded = true;
    this.loadProgress = 1;
  }

  private buildBoard(): Phaser.GameObjects.Container {
    const children: Phaser.GameObjects.GameObject[] = [
      this.scene.add.rectangle(CX, GAME_HEIGHT / 2, GAME_WIDTH - 24, GAME_HEIGHT - 24, COLORS.lousa).setStrokeStyle(4, COLORS.lousaBorda),
      this.line,
      chalkText(this.scene, CX, BOARD_TEXT_Y, tr('Preparando a aula…'), { size: 10, align: 'center' }).setOrigin(0.5),
    ];
    if (this.options.saveWarning) {
      children.push(
        chalkText(this.scene, CX, WARNING_Y, tr('Aviso: o progresso não será salvo neste navegador.'), { size: 8, align: 'center', color: INK.perigo }).setOrigin(0.5),
      );
    }
    return this.scene.add.container(0, 0, children).setAlpha(0).setVisible(false);
  }

  private tick(): void {
    if (this.finished || !this.begun) return;
    this.startedAt ??= this.scene.time.now;
    const elapsed = this.scene.time.now - this.startedAt;
    this.animateLogo(elapsed);
    if (!this.studioShown && elapsed >= INTRO_TIMING.studioTextDelayMs) this.showStudio();
    if (!this.boardShown && introStage(elapsed) === 'board') this.showBoard();
    this.drawLine(chalkLineProgress(elapsed, this.loadProgress));
    if (isIntroFinished(elapsed, this.loaded)) this.finish();
  }

  private animateLogo(elapsedMs: number): void {
    const offsetY = this.options.animated ? logoOffsetY(elapsedMs) : 0;
    this.logo.setY(LOGO_Y + offsetY);
    this.shadow.setScale(logoShadowScale(offsetY));
  }

  private showStudio(): void {
    this.studioShown = true;
    this.scene.tweens.add({ targets: this.studioTexts, alpha: 1, duration: 300 });
  }

  private showBoard(): void {
    this.boardShown = true;
    this.board.setVisible(true);
    this.scene.tweens.add({ targets: this.board, alpha: 1, duration: INTRO_TIMING.boardFadeMs });
  }

  private drawLine(progress: number): void {
    this.line.clear();
    if (progress <= 0) return;
    const tipX = LINE.left + (LINE.right - LINE.left) * progress;
    this.line.lineStyle(LINE.width, COLORS.giz, 0.9);
    this.line.lineBetween(LINE.left, LINE.y, tipX, LINE.y);
    this.line.fillStyle(COLORS.giz, 1);
    this.line.fillRoundedRect(tipX - 2, LINE.y + CHALK_STICK.offsetY - CHALK_STICK.height, CHALK_STICK.width, CHALK_STICK.height, 1.5);
  }

  private finish(): void {
    this.finished = true;
    this.options.onFinish();
  }
}
