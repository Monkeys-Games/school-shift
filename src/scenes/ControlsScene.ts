import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { titleControls } from '@/core/controlsSummary';
import { Subscriptions } from '@/core/EventBus';
import { activeBinds, bus } from '@/core/services';
import { enterFromBoard, leaveToTitle } from '@/ui/boardTransition';
import { chalkText, INK } from '@/ui/text';

const TITLE_Y = 46;
const PROMPT_Y = 236;
const INPUT_DELAY_MS = 300;

export class ControlsScene extends Phaser.Scene {
  private subs = new Subscriptions();

  constructor() {
    super(SCENE_KEYS.controls);
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    this.add.rectangle(cx, GAME_HEIGHT / 2, GAME_WIDTH - 24, GAME_HEIGHT - 24, COLORS.lousa).setStrokeStyle(4, COLORS.lousaBorda);
    chalkText(this, cx, TITLE_Y, 'Controles', { size: 16, align: 'center', color: INK.dourado }).setOrigin(0.5);
    chalkText(this, cx, GAME_HEIGHT / 2, titleControls(activeBinds()).join('\n\n'), { size: 9, align: 'center' }).setOrigin(0.5);
    chalkText(this, cx, PROMPT_Y, 'Enter / Esc / clique — voltar', { size: 8, align: 'center', color: INK.apagado }).setOrigin(0.5);
    enterFromBoard(this);
    this.bindBack();
  }

  private bindBack(): void {
    let leaving = false;
    const back = () => {
      if (leaving || !this.scene.isActive()) return;
      leaving = true;
      leaveToTitle(this, 'controles');
    };
    this.time.delayedCall(INPUT_DELAY_MS, () => {
      this.subs.add(bus.on('input:confirm', back));
      this.subs.add(bus.on('input:pause', back));
      this.input.once('pointerdown', back);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.subs.dispose());
  }
}
