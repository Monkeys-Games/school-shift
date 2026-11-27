import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '@/config/constants';
import { boardCameraAt, type Rect } from '@/core/boardZoom';
import { baseZoom } from '@/ui/display';

export type TitleMenuItem = 'jogar' | 'opcoes' | 'creditos';

export interface TitleSceneData {
  fromBoard?: TitleMenuItem;
}

const TITLE_BOARD: Rect = { x: 169, y: 8, width: 147, height: 81 };
const VIEW = { width: GAME_WIDTH, height: GAME_HEIGHT } as const;
const ZOOM_MS = 550;
const FADE_MS = 220;
const LOUSA_RGB = Phaser.Display.Color.IntegerToRGB(COLORS.lousa);

function placeCamera(scene: Phaser.Scene, progress: number): void {
  const frame = boardCameraAt(progress, TITLE_BOARD, VIEW);
  const cam = scene.cameras.main;
  cam.setZoom(baseZoom() * frame.zoomFactor);
  cam.centerOn(frame.centerX, frame.centerY);
}

function tweenBoardZoom(scene: Phaser.Scene, from: number, to: number, ease: string, onComplete?: () => void): void {
  const state = { progress: from };
  placeCamera(scene, from);
  scene.tweens.add({
    targets: state,
    progress: to,
    duration: ZOOM_MS,
    ease,
    onUpdate: () => placeCamera(scene, state.progress),
    onComplete: () => {
      placeCamera(scene, to);
      onComplete?.();
    },
  });
}

export function zoomIntoBoard(scene: Phaser.Scene, onInside: () => void): void {
  tweenBoardZoom(scene, 0, 1, 'Quad.easeIn');
  scene.time.delayedCall(ZOOM_MS - FADE_MS, () => {
    if (!scene.scene.isActive()) return;
    scene.cameras.main.fadeOut(FADE_MS, LOUSA_RGB.r, LOUSA_RGB.g, LOUSA_RGB.b);
  });
  scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => scene.scene.isActive() && onInside());
}

export function zoomOutOfBoard(scene: Phaser.Scene, onOutside?: () => void): void {
  scene.cameras.main.fadeIn(FADE_MS, LOUSA_RGB.r, LOUSA_RGB.g, LOUSA_RGB.b);
  tweenBoardZoom(scene, 1, 0, 'Quad.easeOut', () => scene.scene.isActive() && onOutside?.());
}

export function enterFromBoard(scene: Phaser.Scene): void {
  scene.cameras.main.fadeIn(FADE_MS, LOUSA_RGB.r, LOUSA_RGB.g, LOUSA_RGB.b);
}

export function returnToTitle(scene: Phaser.Scene): void {
  scene.scene.start(SCENE_KEYS.title, {} satisfies TitleSceneData);
}

export function leaveToTitle(scene: Phaser.Scene, fromBoard: TitleMenuItem): void {
  const cam = scene.cameras.main;
  cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
    if (scene.scene.isActive()) scene.scene.start(SCENE_KEYS.title, { fromBoard } satisfies TitleSceneData);
  });
  cam.fadeOut(FADE_MS, LOUSA_RGB.r, LOUSA_RGB.g, LOUSA_RGB.b);
}
