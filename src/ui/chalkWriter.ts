import Phaser from 'phaser';
import { CHALK_CHARS_PER_SECOND, dustCursors, revealedLength, revealedText, totalChars, writingDurationMs, type ChalkCursor } from '@/core/chalkWriting';
import { chalkText, hexToNumber, INK } from './text';

export interface ChalkWriteOptions {
  size?: number;
  color?: string;
  wrap?: number;
  align?: 'left' | 'center' | 'right';
  charsPerSecond?: number;
  dust?: boolean;
}

export interface ChalkWriting {
  readonly text: Phaser.GameObjects.Text;
  readonly durationMs: number;
  finish(): void;
}

const DUST_TEXTURE = 'pixel';
const DUST_PER_PUFF = 2;
const DUST_MAX_LIVE = 40;
const DUST_DEPTH_GAP = 0.1;
const DUST_LIFESPAN_MAX_MS = 450;
const DUST_CONFIG: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig = {
  emitting: false,
  speed: { min: 6, max: 18 },
  angle: { min: 40, max: 140 },
  gravityY: 30,
  lifespan: { min: 250, max: DUST_LIFESPAN_MAX_MS },
  scale: 0.5,
  alpha: { start: 0.9, end: 0 },
  maxAliveParticles: DUST_MAX_LIVE,
};

export function writeInChalk(scene: Phaser.Scene, x: number, y: number, content: string, opts: ChalkWriteOptions = {}): ChalkWriting {
  const text = chalkText(scene, x, y, content, opts);
  const lines = text.getWrappedText(content);
  text.setWordWrapWidth(null).setText(lines.join('\n'));
  const layout = measureLayout(text, lines);
  const total = totalChars(lines);
  const cps = opts.charsPerSecond ?? CHALK_CHARS_PER_SECOND;
  const durationMs = writingDurationMs(total, cps);
  const startedAt = scene.time.now;
  const dust = opts.dust === false ? null : scene.add.particles(0, 0, DUST_TEXTURE, { ...DUST_CONFIG, tint: hexToNumber(opts.color ?? INK.giz) });
  let shown = 0;
  let stopped = false;

  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    scene.events.off(Phaser.Scenes.Events.UPDATE, tick);
    if (dust) scene.time.delayedCall(DUST_LIFESPAN_MAX_MS, () => dust.destroy());
  };
  const reveal = (count: number): void => {
    if (count === shown) return;
    if (dust) puffDust(dust, text, layout, dustCursors(lines, shown, count));
    shown = count;
    text.setText(revealedText(lines, count));
  };
  const tick = (): void => {
    if (!text.active) return stop();
    reveal(revealedLength(total, scene.time.now - startedAt, cps));
    if (shown >= total) stop();
  };

  text.setText(revealedText(lines, 0));
  text.once(Phaser.GameObjects.Events.DESTROY, stop);
  scene.events.on(Phaser.Scenes.Events.UPDATE, tick);
  return {
    text,
    durationMs,
    finish: () => {
      if (!text.active) return;
      reveal(total);
      stop();
    },
  };
}

interface TextLayout {
  charWidth: number;
  lineHeight: number;
  lineLengths: number[];
  widest: number;
}

function measureLayout(text: Phaser.GameObjects.Text, lines: readonly string[]): TextLayout {
  const lineLengths = lines.map((l) => l.length);
  const widest = Math.max(1, ...lineLengths);
  return { charWidth: text.width / widest, lineHeight: text.height / Math.max(1, lines.length), lineLengths, widest };
}

function puffDust(dust: Phaser.GameObjects.Particles.ParticleEmitter, text: Phaser.GameObjects.Text, layout: TextLayout, cursors: readonly ChalkCursor[]): void {
  if (cursors.length === 0) return;
  dust.setDepth(depthOf(text) + DUST_DEPTH_GAP);
  for (const c of cursors) {
    const p = tipPosition(text, layout, c);
    dust.explode(DUST_PER_PUFF, p.x, p.y);
  }
}

function tipPosition(text: Phaser.GameObjects.Text, layout: TextLayout, cursor: ChalkCursor): { x: number; y: number } {
  const bounds = text.getBounds();
  const scale = bounds.width / Math.max(1, layout.widest * layout.charWidth);
  const lineWidth = (layout.lineLengths[cursor.line] ?? 0) * layout.charWidth;
  const alignShift = alignOffset(text.style.align, layout.widest * layout.charWidth, lineWidth);
  return {
    x: bounds.x + (alignShift + cursor.column * layout.charWidth) * scale,
    y: bounds.y + ((cursor.line + 1) * layout.lineHeight - 1) * scale,
  };
}

function alignOffset(align: string, blockWidth: number, lineWidth: number): number {
  if (align === 'center') return (blockWidth - lineWidth) / 2;
  if (align === 'right') return blockWidth - lineWidth;
  return 0;
}

function depthOf(obj: Phaser.GameObjects.Text): number {
  return obj.parentContainer ? obj.parentContainer.depth : obj.depth;
}
