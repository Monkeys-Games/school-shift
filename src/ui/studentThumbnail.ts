import Phaser from 'phaser';
import type { HeroId } from '@/data/types';

const THUMBNAIL_ATLAS = 'atlas:retratos_alunos';
const THUMBNAIL_SCALE = 0.5;

export type ArtEra = 'passado' | 'futuro';

function thumbnailFrame(id: HeroId, era: ArtEra, alive: boolean): string {
  const base = `miniatura_${id}_${era}`;
  return alive ? base : `${base}_caido`;
}

export function showStudentThumbnail(image: Phaser.GameObjects.Image, id: HeroId, era: ArtEra, alive: boolean): boolean {
  const frame = thumbnailFrame(id, era, alive);
  if (!image.scene.textures.get(THUMBNAIL_ATLAS).has(frame)) return false;
  if (image.texture.key === THUMBNAIL_ATLAS && image.frame.name === frame) return true;
  image.setTexture(THUMBNAIL_ATLAS, frame).setCrop().setOrigin(0.5).setScale(THUMBNAIL_SCALE);
  return true;
}
