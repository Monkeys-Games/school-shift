export const INTRO_TIMING = {
  splashMs: 1600,
  boardMs: 1500,
  boardFadeMs: 250,
  studioTextDelayMs: 600,
} as const;

export type IntroStage = 'splash' | 'board';

export function introStage(elapsedMs: number): IntroStage {
  return elapsedMs < INTRO_TIMING.splashMs ? 'splash' : 'board';
}

export function chalkLineProgress(elapsedMs: number, loadProgress: number): number {
  const boardElapsed = (elapsedMs - INTRO_TIMING.splashMs) / INTRO_TIMING.boardMs;
  return Math.min(clamp01(loadProgress), clamp01(boardElapsed));
}

export function isIntroFinished(elapsedMs: number, loaded: boolean): boolean {
  return loaded && elapsedMs >= INTRO_TIMING.splashMs + INTRO_TIMING.boardMs;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
