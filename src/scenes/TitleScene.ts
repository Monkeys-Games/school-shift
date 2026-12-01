import Phaser from 'phaser';
import { SCENE_KEYS } from '@/config/constants';
import { bus, startRun } from '@/core/services';
import { openOptions } from '@/scenes/OptionsScene';
import { zoomIntoBoard, zoomOutOfBoard, type TitleMenuItem, type TitleSceneData } from '@/ui/boardTransition';
import { MenuList } from '@/ui/menu';
import { chalkText } from '@/ui/text';
import { drawChalkPanel, drawTitleBackdrop } from '@/ui/titleBackdrop';
import { tr } from '@/core/i18n';

const GAME_TITLE = 'School Shift';
const BOARD_CENTER = { x: 242, y: 25 } as const;
const BOARD_SHADE = { width: 150, height: 34, alpha: 0.55 } as const;
const MENU_PANEL = { x: 243, y: 223, width: 132, height: 66 } as const;
const MENU_TOP_Y = 202;
const MENU_SPACING = 14;
const MENU_ORDER: readonly (TitleMenuItem | 'colecao')[] = ['jogar', 'opcoes', 'colecao', 'creditos'];

export class TitleScene extends Phaser.Scene {
  private menu!: MenuList;
  private busy = false;

  constructor() {
    super(SCENE_KEYS.title);
  }

  create(data?: TitleSceneData): void {
    this.busy = false;
    drawTitleBackdrop(this);
    this.add.rectangle(BOARD_CENTER.x, BOARD_CENTER.y, BOARD_SHADE.width, BOARD_SHADE.height, 0x000000, BOARD_SHADE.alpha);
    chalkText(this, BOARD_CENTER.x, BOARD_CENTER.y, GAME_TITLE, { size: 20, align: 'center' }).setOrigin(0.5);
    drawChalkPanel(this, MENU_PANEL.x, MENU_PANEL.y, MENU_PANEL.width, MENU_PANEL.height);

    this.menu = new MenuList(
      this,
      MENU_PANEL.x,
      MENU_TOP_Y,
      [
        { label: () => tr('Começar a aula'), onConfirm: () => this.enterBoard(() => this.startClass()) },
        { label: () => tr('Opções'), onConfirm: () => this.enterBoard(() => openOptions(this)) },
        { label: () => tr('Coleção de cartas'), onConfirm: () => bus.emit('ui:openCollection') },
        { label: () => tr('Créditos'), onConfirm: () => this.enterBoard(() => this.scene.start(SCENE_KEYS.credits)) },
      ],
      { size: 10, spacing: MENU_SPACING, width: MENU_PANEL.width - 8 },
    );
    this.events.on('options:closed', () => this.leaveBoard());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('options:closed'));

    if (!data?.fromBoard) return;
    this.menu.select(MENU_ORDER.indexOf(data.fromBoard));
    this.events.once(Phaser.Scenes.Events.CREATE, () => this.leaveBoard());
  }

  private startClass(): void {
    startRun();
    this.scene.start(SCENE_KEYS.classroom, { motivo: 'abertura', fromBoard: true });
  }

  private enterBoard(onInside: () => void): void {
    if (this.busy) return;
    this.busy = true;
    this.menu.enabled = false;
    zoomIntoBoard(this, onInside);
  }

  private leaveBoard(): void {
    this.busy = true;
    this.menu.enabled = false;
    zoomOutOfBoard(this, () => {
      this.busy = false;
      this.menu.enabled = true;
    });
  }
}
