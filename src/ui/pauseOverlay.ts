import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';
import { MenuList } from './menu';
import { chalkText, INK } from './text';
import { tr } from '@/core/i18n';

export interface PauseActions {
  resume: () => void;
  options: () => void;
  collection: () => void;
  quit: () => void;
}

const DEPTH = 99;
const CX = GAME_WIDTH / 2;
const DIM_ALPHA = 0.72;
const DIM_COVER_SCALE = 4;
const PANEL = { width: 210, height: 158, y: GAME_HEIGHT / 2 } as const;
const PANEL_TOP = PANEL.y - PANEL.height / 2;
const TITLE_Y = PANEL_TOP + 18;
const UNDERLINE = { width: 60, offsetY: 10 } as const;
const INFO_Y = PANEL_TOP + 38;
const MENU_Y = PANEL_TOP + 60;
const MENU_SPACING = 16;
const WARNING_Y = PANEL_TOP + 128;
const FOOTER_Y = PANEL_TOP + PANEL.height - 11;

export class PauseOverlay {
  private readonly parts: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text)[];
  private readonly info: Phaser.GameObjects.Text;
  private readonly warning: Phaser.GameObjects.Text;
  private readonly menu: MenuList;
  private quitArmed = false;

  constructor(scene: Phaser.Scene, private readonly actions: PauseActions) {
    const dim = scene.add
      .rectangle(CX, GAME_HEIGHT / 2, GAME_WIDTH * DIM_COVER_SCALE, GAME_HEIGHT * DIM_COVER_SCALE, COLORS.noite, DIM_ALPHA)
      .setInteractive();
    const panel = scene.add.rectangle(CX, PANEL.y, PANEL.width, PANEL.height, COLORS.lousa).setStrokeStyle(3, COLORS.lousaBorda);
    const title = chalkText(scene, CX, TITLE_Y, tr('Pausa'), { size: 14, align: 'center', color: INK.dourado }).setOrigin(0.5);
    const underline = scene.add.rectangle(CX, TITLE_Y + UNDERLINE.offsetY, UNDERLINE.width, 1, COLORS.giz, 0.5);
    this.info = chalkText(scene, CX, INFO_Y, '', { size: 8, align: 'center', color: INK.apagado }).setOrigin(0.5);
    this.warning = chalkText(scene, CX, WARNING_Y, '', { size: 7, align: 'center', color: INK.perigo, wrap: PANEL.width - 24 }).setOrigin(0.5);
    const footer = chalkText(scene, CX, FOOTER_Y, tr('Esc continua'), { size: 7, align: 'center', color: INK.apagado }).setOrigin(0.5);
    this.parts = [dim, panel, title, underline, this.info, this.warning, footer];
    for (const part of this.parts) part.setDepth(DEPTH);

    this.menu = new MenuList(
      scene,
      CX,
      MENU_Y,
      [
        { label: () => tr('Continuar'), onConfirm: () => actions.resume() },
        { label: () => tr('Opções'), onConfirm: () => actions.options() },
        { label: () => tr('Coleção de cartas'), onConfirm: () => actions.collection() },
        { label: () => (this.quitArmed ? tr('Sair mesmo?') : tr('Sair para o título')), onConfirm: () => this.confirmQuit() },
      ],
      { size: 10, spacing: MENU_SPACING, width: PANEL.width - 40, onSelect: () => this.disarmQuit() },
    ).setDepth(DEPTH + 1);
    this.setVisible(false);
  }

  show(info: string): void {
    this.info.setText(info);
    this.disarmQuit();
    this.setVisible(true);
    this.menu.select(0);
  }

  hide(): void {
    this.setVisible(false);
  }

  set menuEnabled(enabled: boolean) {
    this.menu.enabled = enabled;
  }

  private confirmQuit(): void {
    if (this.quitArmed) return this.actions.quit();
    this.quitArmed = true;
    this.warning.setText(tr('A aula de hoje será perdida. Enter de novo para sair.'));
  }

  private disarmQuit(): void {
    this.quitArmed = false;
    this.warning.setText('');
    this.menu.refresh();
  }

  private setVisible(visible: boolean): void {
    for (const part of this.parts) part.setVisible(visible);
    this.menu.setVisible(visible);
  }
}
