import Phaser from 'phaser';
import { transitionFxFrame, type TransitionDirection, type TransitionFxFrame } from '@/core/timeTransitionFx';
import { CHROMATIC_ABERRATION_KEY, ChromaticAberrationPipeline } from '@/shaders/ChromaticAberrationPipeline';

export interface TransitionFxPlay {
  direction: TransitionDirection;
  durationMs: number;
  reduceFlashes: boolean;
  hueStartDegrees: number;
}

export class TimeTransitionFx {
  private readonly colorMatrix?: Phaser.FX.ColorMatrix;
  private tween?: Phaser.Tweens.Tween;
  private finalFrame?: TransitionFxFrame;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly camera: Phaser.Cameras.Scene2D.Camera,
  ) {
    const renderer = scene.game.renderer;
    if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;
    registerAberrationPipeline(renderer);
    this.colorMatrix = camera.postFX.addColorMatrix();
  }

  get supported(): boolean {
    return this.colorMatrix !== undefined;
  }

  play(request: TransitionFxPlay): void {
    if (!this.supported) return;
    this.tween?.stop();
    const aberration = this.attachAberration(request.reduceFlashes);
    const progress = { value: 0 };
    const applyProgress = () => this.apply(transitionFxFrame({ ...request, progress: progress.value }), aberration);
    this.finalFrame = transitionFxFrame({ ...request, progress: 1 });
    applyProgress();
    this.tween = this.scene.tweens.add({
      targets: progress,
      value: 1,
      duration: request.durationMs,
      onUpdate: applyProgress,
      onComplete: () => this.settle(),
    });
  }

  finish(): void {
    if (!this.supported) return;
    this.tween?.stop();
    this.settle();
  }

  private settle(): void {
    this.tween = undefined;
    if (this.finalFrame) this.apply(this.finalFrame);
    this.detachAberration();
  }

  private apply(frame: TransitionFxFrame, aberration?: ChromaticAberrationPipeline): void {
    const matrix = this.colorMatrix;
    if (!matrix) return;
    matrix.reset();
    if (frame.desaturation > 0) matrix.grayscale(frame.desaturation, true);
    if (frame.hueDegrees !== 0) matrix.hue(frame.hueDegrees, true);
    if (aberration) aberration.amount = frame.aberration;
  }

  private attachAberration(reduceFlashes: boolean): ChromaticAberrationPipeline | undefined {
    this.detachAberration();
    if (reduceFlashes) return undefined;
    this.camera.setPostPipeline(CHROMATIC_ABERRATION_KEY);
    const pipeline = this.camera.getPostPipeline(CHROMATIC_ABERRATION_KEY);
    return pipeline instanceof ChromaticAberrationPipeline ? pipeline : undefined;
  }

  private detachAberration(): void {
    this.camera.removePostPipeline(CHROMATIC_ABERRATION_KEY);
  }
}

function registerAberrationPipeline(renderer: Phaser.Renderer.WebGL.WebGLRenderer): void {
  if (renderer.pipelines.postPipelineClasses.has(CHROMATIC_ABERRATION_KEY)) return;
  renderer.pipelines.addPostPipeline(CHROMATIC_ABERRATION_KEY, ChromaticAberrationPipeline);
}
