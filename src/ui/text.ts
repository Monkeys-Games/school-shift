// Texto "a giz" provisório. Quando a fonte bitmap chegar (public/assets/fonts), troque aqui.
import Phaser from 'phaser';
import { textResolution } from './display';

export const FONT_FAMILY = 'monospace';

export const INK = {
  giz: '#f2efe6',
  apagado: '#9aa39c',
  dourado: '#f2c14e',
  perigo: '#ff6b5e',
  azul: '#8fc3ff',
} as const;

export function chalkText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  opts: { size?: number; color?: string; wrap?: number; align?: 'left' | 'center' | 'right' } = {},
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, {
    fontFamily: FONT_FAMILY,
    fontSize: `${opts.size ?? 10}px`,
    color: opts.color ?? INK.giz,
    align: opts.align ?? 'left',
    wordWrap: opts.wrap ? { width: opts.wrap, useAdvancedWrap: true } : undefined,
    lineSpacing: 1,
    resolution: textResolution(), // desenha o texto já no tamanho final da tela (nítido)
  });
}

export function hexToNumber(hex: string): number {
  return Phaser.Display.Color.HexStringToColor(hex).color;
}
