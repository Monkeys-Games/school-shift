import Phaser from 'phaser';
import atlasManifest from 'virtual:atlas-manifest';
import { buildAnimTable, DEFAULT_FRAME_RATE, isLoopingAnimKey, type AsepriteFrameTag } from '@/core/animations';

const ATLAS_DIR = 'assets/atlases';

const registeredKeys = new Set<string>();

export function atlasAnimationKeys(): ReadonlySet<string> {
  return registeredKeys;
}

interface AtlasCustomData {
  meta?: { frameTags?: AsepriteFrameTag[] };
}

interface FrameCustomData {
  duration?: number;
}

function textureKeyFor(atlasName: string): string {
  return `atlas:${atlasName}`;
}

export function queueAtlases(scene: Phaser.Scene): void {
  for (const name of atlasManifest) {
    scene.load.atlas(textureKeyFor(name), `${ATLAS_DIR}/${name}.png`, `${ATLAS_DIR}/${name}.json`);
  }
}

export function registerAtlasAnimations(scene: Phaser.Scene): string[] {
  const created: string[] = [];
  for (const name of atlasManifest) {
    const textureKey = textureKeyFor(name);
    if (!scene.textures.exists(textureKey)) continue;
    created.push(...createAnimationsFromTexture(scene, textureKey));
  }
  return created;
}

function createAnimationsFromTexture(scene: Phaser.Scene, textureKey: string): string[] {
  const texture = scene.textures.get(textureKey);
  const tags = (texture.customData as AtlasCustomData).meta?.frameTags;
  const durationOf = (frame: string) => (texture.get(frame).customData as FrameCustomData | undefined)?.duration;
  const table = buildAnimTable(texture.getFrameNames(), tags, durationOf);
  const created: string[] = [];
  for (const [key, frames] of table) {
    if (scene.anims.exists(key)) {
      console.warn(`[atlas] Animation "${key}" is defined in more than one atlas; keeping the first one.`);
      continue;
    }
    scene.anims.create({
      key,
      frames: frames.map(({ frame, duration }) => ({ key: textureKey, frame, duration: duration ?? 0 })),
      frameRate: DEFAULT_FRAME_RATE,
      repeat: isLoopingAnimKey(key) ? -1 : 0,
    });
    registeredKeys.add(key);
    created.push(key);
  }
  return created;
}
