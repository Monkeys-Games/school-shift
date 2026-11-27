export const LOGO_MOTION = {
  dropMs: 700,
  dropHeightPx: 70,
  floatAmplitudePx: 4,
  floatPeriodMs: 2400,
  blinkEveryMs: 3200,
  blinkMs: 140,
  shadowShrinkPx: 24,
  minShadowScale: 0.6,
  maxShadowScale: 1.1,
} as const;

export function logoOffsetY(elapsedMs: number): number {
  if (elapsedMs < LOGO_MOTION.dropMs) return -LOGO_MOTION.dropHeightPx * (1 - bounceOut(elapsedMs / LOGO_MOTION.dropMs));
  const floatMs = elapsedMs - LOGO_MOTION.dropMs;
  return -LOGO_MOTION.floatAmplitudePx * Math.sin((2 * Math.PI * floatMs) / LOGO_MOTION.floatPeriodMs);
}

export function logoShadowScale(offsetY: number): number {
  const scale = 1 + offsetY / LOGO_MOTION.shadowShrinkPx;
  return Math.min(LOGO_MOTION.maxShadowScale, Math.max(LOGO_MOTION.minShadowScale, scale));
}

export function isLogoBlinking(elapsedMs: number): boolean {
  if (elapsedMs < LOGO_MOTION.dropMs) return false;
  const sinceLanding = elapsedMs - LOGO_MOTION.dropMs;
  return sinceLanding % LOGO_MOTION.blinkEveryMs >= LOGO_MOTION.blinkEveryMs - LOGO_MOTION.blinkMs;
}

function bounceOut(t: number): number {
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t - 1.5 / d) ** 2 + 0.75;
  if (t < 2.5 / d) return n * (t - 2.25 / d) ** 2 + 0.9375;
  return n * (t - 2.625 / d) ** 2 + 0.984375;
}
