import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { Subscriptions } from '@/core/EventBus';
import { bus, startRun } from '@/core/services';
import { chalkText, INK } from '@/ui/text';

export class TitleScene extends Phaser.Scene {
  private subs = new Subscriptions();

  constructor() {
    super(SCENE_KEYS.title);
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    this.add.rectangle(cx, GAME_HEIGHT / 2, GAME_WIDTH - 24, GAME_HEIGHT - 24, COLORS.lousa).setStrokeStyle(4, COLORS.lousaBorda);

    chalkText(this, cx, 52, 'SHIFT', { size: 32, align: 'center' }).setOrigin(0.5);
    chalkText(this, cx, 80, 'Turno da Noite', { size: 12, color: INK.dourado, align: 'center' }).setOrigin(0.5);

    const controles = [
      'WASD mover · Clique/J atacar · Clique dir./K habilidade · Espaço/L dash',
      'L-SHIFT / T  →  ir para a aula (precisa de Giz cheio)',
      'R-SHIFT / E / roda / 1–4  →  trocar de aluno',
      'P / Esc  →  pausa',
    ];
    chalkText(this, cx, 140, controles.join('\n'), { size: 8, color: INK.apagado, align: 'center' }).setOrigin(0.5);

    const start = chalkText(this, cx, 205, 'Enter ou clique — começar a aula', { size: 10, align: 'center' }).setOrigin(0.5);
    this.tweens.add({ targets: start, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });

    let started = false;
    const go = () => {
      if (started) return;
      started = true;
      startRun();
      this.scene.start(SCENE_KEYS.classroom, { motivo: 'abertura' });
    };
    this.subs.add(bus.on('input:confirm', () => this.scene.isActive() && go()));
    this.input.once('pointerdown', go);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.subs.dispose());
  }
}
