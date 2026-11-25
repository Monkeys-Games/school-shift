import Phaser from 'phaser';
import { correctionMatrix, type ColorFilter } from '@/core/colorFilters';
import { COLOR_FILTER_KEY, ColorFilterPipeline } from '@/shaders/ColorFilterPipeline';

export function applyColorFilter(scene: Phaser.Scene, filter: ColorFilter): void {
  const renderer = scene.game.renderer;
  if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;
  registerColorFilterPipeline(renderer);
  for (const camera of scene.cameras.cameras) applyToCamera(camera, filter);
}

function applyToCamera(camera: Phaser.Cameras.Scene2D.Camera, filter: ColorFilter): void {
  if (filter === 'nenhum') {
    camera.removePostPipeline(COLOR_FILTER_KEY);
    return;
  }
  if (!attachedPipeline(camera)) camera.setPostPipeline(COLOR_FILTER_KEY);
  attachedPipeline(camera)?.setMatrix(correctionMatrix(filter));
}

function attachedPipeline(camera: Phaser.Cameras.Scene2D.Camera): ColorFilterPipeline | undefined {
  const pipeline = camera.getPostPipeline(COLOR_FILTER_KEY);
  const found = Array.isArray(pipeline) ? pipeline[0] : pipeline;
  return found instanceof ColorFilterPipeline ? found : undefined;
}

function registerColorFilterPipeline(renderer: Phaser.Renderer.WebGL.WebGLRenderer): void {
  if (renderer.pipelines.postPipelineClasses.has(COLOR_FILTER_KEY)) return;
  renderer.pipelines.addPostPipeline(COLOR_FILTER_KEY, ColorFilterPipeline);
}
