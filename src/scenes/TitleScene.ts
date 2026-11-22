import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { startRun } from '@/core/services';
import { openOptions } from '@/scenes/OptionsScene';
import { MenuList } from '@/ui/menu';
import { chalkText, INK } from '@/ui/text';

export class TitleScene extends Phaser.Scene {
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
    const ajuda = chalkText(this, cx, 214, controles.join('\n'), { size: 7, color: INK.apagado, align: 'center' }).setOrigin(0.5);

    const creditos = chalkText(this, cx, 214, 'SHIFT: Turno da Noite — Monkeys Games\nCréditos completos em breve.', {
      size: 8,
      align: 'center',
    })
      .setOrigin(0.5)
      .setVisible(false);

    let started = false;
    const menu = new MenuList(
      this,
      cx,
      118,
      [
        {
          label: () => 'Começar a aula',
          onConfirm: () => {
            if (started) return;
            started = true;
            startRun();
            this.scene.start(SCENE_KEYS.classroom, { motivo: 'abertura' });
          },
        },
        {
          label: () => 'Opções',
          onConfirm: () => {
            menu.enabled = false;
            openOptions(this);
          },
        },
        { label: () => 'Créditos', onConfirm: () => ajuda.setVisible(!creditos.setVisible(!creditos.visible).visible) },
      ],
      { size: 11, spacing: 18, width: 160 },
    );
    this.events.on('options:closed', () => (menu.enabled = true));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('options:closed'));
  }
}
