import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';

export const TITLE_ART_KEY = 'title-classroom';
export const TITLE_ART_PATH = 'assets/ui/title_classroom.jpg';

const PANEL_ALPHA = 0.88;
const PANEL_BORDER_PX = 3;

export function drawTitleBackdrop(scene: Phaser.Scene): void {
  scene.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, TITLE_ART_KEY).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
}

export function drawChalkPanel(scene: Phaser.Scene, x: number, y: number, width: number, height: number): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(x, y, width, height, COLORS.lousa, PANEL_ALPHA).setStrokeStyle(PANEL_BORDER_PX, COLORS.lousaBorda);
}
