import Phaser from 'phaser';
import { GROUND_SHADOW_DEPTH } from '@/core/depthSort';

const SHADOW_COLOR = 0x05040a;
const SHADOW_ALPHA = 0.38;
const SHADOW_HEIGHT = 4;
const SHADOW_EXTRA_WIDTH = 4;
const SHADOW_DROP = 1;
const SHADOW_SCALE = 0.75;

export class GroundShadow {
  private readonly ellipse: Phaser.GameObjects.Ellipse;

  constructor(scene: Phaser.Scene) {
    this.ellipse = scene.add.ellipse(0, 0, SHADOW_EXTRA_WIDTH, SHADOW_HEIGHT, SHADOW_COLOR, SHADOW_ALPHA).setDepth(GROUND_SHADOW_DEPTH);
  }

  follow(body: Phaser.Physics.Arcade.Body, visible: boolean): void {
    this.ellipse.setPosition(body.center.x, body.bottom - SHADOW_DROP);
    this.ellipse.setSize((body.width + SHADOW_EXTRA_WIDTH) * SHADOW_SCALE, SHADOW_HEIGHT * SHADOW_SCALE);
    this.ellipse.setVisible(visible);
  }

  destroy(): void {
    this.ellipse.destroy();
  }
}
