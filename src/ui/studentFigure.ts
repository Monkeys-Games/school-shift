import Phaser from 'phaser';
import { animKey, artScaleFor, heroAnimPrefix, resolveAnim } from '@/core/animations';
import { AURA_OUTLINE_OFFSETS } from '@/core/enemyAura';
import type { HeroId } from '@/data/types';
import type { ArtEra } from '@/ui/studentThumbnail';

const FEET_ORIGIN_Y = 62 / 64;
const FALLEN_TINT = 0x5a5a5a;
const PLACEHOLDER_FALLEN_ALPHA = 0.4;

export interface StudentFigure {
  view: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
  height: number;
}

export function addStudentFigure(scene: Phaser.Scene, id: HeroId, era: ArtEra, alive: boolean, feetY: number): StudentFigure {
  const prefix = heroAnimPrefix(id, era);
  const idle = scene.anims.get(animKey(prefix, 'idle', 'down'));
  const first = idle?.frames[0];
  if (!idle || !first) {
    const placeholder = scene.add.image(0, feetY, `hero-${id}`).setOrigin(0.5, 1).setAlpha(alive ? 1 : PLACEHOLDER_FALLEN_ALPHA);
    return { view: placeholder, height: placeholder.displayHeight };
  }
  const sprite = scene.add.sprite(0, feetY, first.textureKey, first.textureFrame).setOrigin(0.5, FEET_ORIGIN_Y).setScale(artScaleFor(prefix));
  if (alive) sprite.play(idle);
  else sprite.setTint(FALLEN_TINT);
  return { view: sprite, height: sprite.displayHeight * FEET_ORIGIN_Y };
}

export function playStudentAnim(figure: StudentFigure['view'], id: HeroId, era: ArtEra, action: 'walk' | 'idle', facingX: number): void {
  if (!(figure instanceof Phaser.GameObjects.Sprite)) {
    figure.setFlipX(action === 'walk' && facingX < 0);
    return;
  }
  const facingY = action === 'idle' ? 1 : 0;
  const anim = resolveAnim((key) => figure.scene.anims.exists(key), heroAnimPrefix(id, era), action, facingX, facingY);
  if (!anim) return;
  figure.setFlipX(anim.flipX);
  figure.play(anim.key, true);
}

export function addFigureOutline(scene: Phaser.Scene, figure: StudentFigure['view'], color: number): Phaser.GameObjects.Image[] {
  if (scene.sys.renderer.type !== Phaser.WEBGL) return [];
  const copies = AURA_OUTLINE_OFFSETS.map((offset) =>
    scene.add
      .image(figure.x + offset.x, figure.y + offset.y, figure.texture.key, figure.frame.name)
      .setOrigin(figure.originX, figure.originY)
      .setScale(figure.scaleX, figure.scaleY)
      .setTintFill(color),
  );
  const follow = (): void => {
    for (const copy of copies) if (copy.active) copy.setFrame(figure.frame.name).setFlipX(figure.flipX);
  };
  figure.on(Phaser.Animations.Events.ANIMATION_UPDATE, follow);
  figure.once(Phaser.GameObjects.Events.DESTROY, () => figure.off(Phaser.Animations.Events.ANIMATION_UPDATE, follow));
  return copies;
}
