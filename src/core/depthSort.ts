const SORTED_LAYER_BASE = 5;
const PIXELS_PER_DEPTH_UNIT = 1000;

export function depthForBaseY(baseY: number): number {
  return SORTED_LAYER_BASE + Math.max(0, baseY) / PIXELS_PER_DEPTH_UNIT;
}

export function shade(color: number, factor: number): number {
  const channel = (shift: number) => Math.min(255, Math.round(((color >> shift) & 0xff) * factor));
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}
