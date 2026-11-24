import Phaser from 'phaser';
import type { Matrix3 } from '@/core/colorFilters';

const FRAGMENT_SHADER = `
precision mediump float;
uniform sampler2D uMainSampler;
uniform mat3 uMatrix;
varying vec2 outTexCoord;

void main() {
  vec4 color = texture2D(uMainSampler, outTexCoord);
  gl_FragColor = vec4(clamp(uMatrix * color.rgb, 0.0, 1.0), color.a);
}
`;

export const COLOR_FILTER_KEY = 'ColorFilter';

export class ColorFilterPipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  private columnMajor = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);

  constructor(game: Phaser.Game) {
    super({ game, name: COLOR_FILTER_KEY, fragShader: FRAGMENT_SHADER });
  }

  setMatrix(rowMajor: Matrix3): void {
    this.columnMajor = new Float32Array([
      rowMajor[0], rowMajor[3], rowMajor[6],
      rowMajor[1], rowMajor[4], rowMajor[7],
      rowMajor[2], rowMajor[5], rowMajor[8],
    ]);
  }

  onPreRender(): void {
    this.setMatrix3fv('uMatrix', false, this.columnMajor);
  }
}
