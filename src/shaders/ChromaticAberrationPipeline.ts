import Phaser from 'phaser';

const FRAGMENT_SHADER = `
precision mediump float;
uniform sampler2D uMainSampler;
uniform float uAmount;
varying vec2 outTexCoord;

void main() {
  vec2 offset = (outTexCoord - 0.5) * uAmount;
  vec4 base = texture2D(uMainSampler, outTexCoord);
  float red = texture2D(uMainSampler, outTexCoord + offset).r;
  float blue = texture2D(uMainSampler, outTexCoord - offset).b;
  gl_FragColor = vec4(red, base.g, blue, base.a);
}
`;

export const CHROMATIC_ABERRATION_KEY = 'ChromaticAberration';

export class ChromaticAberrationPipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  amount = 0;

  constructor(game: Phaser.Game) {
    super({ game, name: CHROMATIC_ABERRATION_KEY, fragShader: FRAGMENT_SHADER });
  }

  onPreRender(): void {
    this.set1f('uAmount', this.amount);
  }
}
