import Phaser from 'phaser';
import { SCENE_KEYS } from '@/config/constants';

/** Carrega o mínimo para a tela de loading (logo, fonte) e passa para o Preload. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.boot);
  }

  create(): void {
    this.scene.start(SCENE_KEYS.preload);
  }
}
