import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { Subscriptions } from '@/core/EventBus';
import { isLogoBlinking, logoOffsetY, logoShadowScale } from '@/core/logoMotion';
import { bus, save } from '@/core/services';
import { CREDITS } from '@/data/content';
import type { CreditDef } from '@/data/types';
import { chalkText, INK } from '@/ui/text';
import { enterFromBoard, leaveToTitle } from '@/ui/boardTransition';
import { tr } from '@/core/i18n';

export const MONKEYS_LOGO_KEY = 'monkeys-logo';
export const MONKEYS_LOGO_PATH = 'assets/ui/monkeys_logo.png';

const LOGO_Y = 74;
const SHADOW_OFFSET_Y = 38;
const SHADOW_WIDTH = 64;
const SHADOW_HEIGHT = 7;
const STUDIO_Y = 128;
const TEAM_TOP_Y = 152;
const TEAM_ROW_HEIGHT = 28;
const TEAM_COLUMN_OFFSET_X = 80;
const THANKS_Y = 218;
const PROMPT_Y = 242;
const INPUT_DELAY_MS = 400;

const LOGO_SKIN_COLOR = 0xf2c894;
const LOGO_PUPIL_COLOR = 0x0d1117;
const LOGO_EYES = [
  { x: -20, y: -9, width: 11, height: 12 },
  { x: 0.75, y: -9, width: 11, height: 12 },
] as const;

export class CreditsScene extends Phaser.Scene {
  private subs = new Subscriptions();
  private logo!: Phaser.GameObjects.Container;
  private eyelids!: Phaser.GameObjects.Graphics;
  private shadow!: Phaser.GameObjects.Ellipse;
  private startedAt = 0;
  private animated = true;

  constructor() {
    super(SCENE_KEYS.credits);
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    this.add.rectangle(cx, GAME_HEIGHT / 2, GAME_WIDTH - 24, GAME_HEIGHT - 24, COLORS.lousa).setStrokeStyle(4, COLORS.lousaBorda);
    this.animated = !save.data.opcoes.reduzirFlashes;
    this.startedAt = this.game.loop.time;

    this.shadow = this.add.ellipse(cx, LOGO_Y + SHADOW_OFFSET_Y, SHADOW_WIDTH, SHADOW_HEIGHT, 0x000000, 0.35);
    this.eyelids = this.drawEyelids();
    this.logo = this.add.container(cx, LOGO_Y, [this.add.image(0, 0, MONKEYS_LOGO_KEY), this.eyelids]);
    this.placeLogo(this.animated ? 0 : null);

    chalkText(this, cx, STUDIO_Y, 'Monkeys Games', { size: 13, align: 'center', color: INK.dourado }).setOrigin(0.5);
    this.drawTeam(CREDITS);
    chalkText(this, cx, THANKS_Y, tr('★  Obrigado por jogar!  ★'), { size: 10, align: 'center', color: INK.dourado }).setOrigin(0.5);
    chalkText(this, cx, PROMPT_Y, tr('Enter / Esc / clique — voltar'), { size: 8, align: 'center', color: INK.apagado }).setOrigin(0.5);

    enterFromBoard(this);
    this.bindBack();
  }

  update(time: number): void {
    if (!this.animated) return;
    this.placeLogo(time - this.startedAt);
  }

  private placeLogo(elapsedMs: number | null): void {
    const offsetY = elapsedMs === null ? 0 : logoOffsetY(elapsedMs);
    this.logo.setY(LOGO_Y + offsetY);
    this.shadow.setScale(logoShadowScale(offsetY));
    this.eyelids.setVisible(elapsedMs !== null && isLogoBlinking(elapsedMs));
  }

  private drawEyelids(): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    for (const eye of LOGO_EYES) {
      g.fillStyle(LOGO_SKIN_COLOR, 1);
      g.fillRect(eye.x, eye.y, eye.width, eye.height);
      g.fillStyle(LOGO_PUPIL_COLOR, 1);
      g.fillRect(eye.x, eye.y + eye.height / 2, eye.width, 1);
    }
    return g;
  }

  private drawTeam(team: CreditDef[]): void {
    team.forEach((member, i) => {
      const column = i % 2 === 0 ? -1 : 1;
      const x = GAME_WIDTH / 2 + column * TEAM_COLUMN_OFFSET_X;
      const y = TEAM_TOP_Y + Math.floor(i / 2) * TEAM_ROW_HEIGHT;
      chalkText(this, x, y, member.nome, { size: 10, align: 'center' }).setOrigin(0.5);
      chalkText(this, x, y + 11, member.funcao, { size: 8, align: 'center', color: INK.apagado }).setOrigin(0.5);
    });
  }

  private bindBack(): void {
    let leaving = false;
    const back = () => {
      if (leaving || !this.scene.isActive()) return;
      leaving = true;
      leaveToTitle(this, 'creditos');
    };
    this.time.delayedCall(INPUT_DELAY_MS, () => {
      this.subs.add(bus.on('input:confirm', back));
      this.subs.add(bus.on('input:pause', back));
      this.input.once('pointerdown', back);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.subs.dispose());
  }
}
