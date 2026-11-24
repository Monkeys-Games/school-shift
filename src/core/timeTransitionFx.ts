import { BALANCE } from '@/config/balance';
import type { Era } from '@/config/constants';

export type TransitionDirection = 'exit' | 'return';

export interface TransitionFxFrame {
  desaturation: number;
  aberration: number;
  hueDegrees: number;
}

export interface TransitionFxRequest {
  direction: TransitionDirection;
  progress: number;
  reduceFlashes: boolean;
  hueStartDegrees: number;
}

const FX = BALANCE.timeShift.transitionFx;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

function reducedFrame(direction: TransitionDirection, progress: number): TransitionFxFrame {
  const desaturation = direction === 'exit' ? progress : 1 - progress;
  return { desaturation, aberration: 0, hueDegrees: 0 };
}

function exitFrame(progress: number): TransitionFxFrame {
  const brake = easeOutQuad(clamp01(progress / FX.exitBrakeFraction));
  return {
    desaturation: brake,
    aberration: FX.exitAberration * Math.sin(Math.PI * progress),
    hueDegrees: 0,
  };
}

function returnFrame(progress: number, hueStartDegrees: number): TransitionFxFrame {
  const colorBack = easeOutQuad(clamp01(progress / FX.returnColorFraction));
  const remaining = 1 - progress;
  return {
    desaturation: 1 - colorBack,
    aberration: FX.returnAberration * remaining * remaining,
    hueDegrees: hueStartDegrees * (1 - colorBack),
  };
}

export function transitionFxFrame(request: TransitionFxRequest): TransitionFxFrame {
  const progress = clamp01(request.progress);
  if (request.reduceFlashes) return reducedFrame(request.direction, progress);
  if (request.direction === 'exit') return exitFrame(progress);
  return returnFrame(progress, request.hueStartDegrees);
}

export function returnHueStartDegrees(era: Era, eraFlipped: boolean): number {
  if (eraFlipped) return FX.eraFlipHueDegrees;
  return era === 'PASSADO' ? FX.returnHueDegrees : -FX.returnHueDegrees;
}
