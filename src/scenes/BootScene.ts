import Phaser from 'phaser';
import { SCENE_KEYS } from '@/config/constants';
import { MONKEYS_LOGO_KEY, MONKEYS_LOGO_PATH } from '@/scenes/CreditsScene';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.boot);
  }

  preload(): void {
    this.load.image(MONKEYS_LOGO_KEY, MONKEYS_LOGO_PATH);
  }

  create(): void {
    this.scene.start(SCENE_KEYS.preload);
  }
}
