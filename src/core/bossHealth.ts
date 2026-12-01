export function bossHealthFraction(hp: number, hpMax: number): number {
  if (hpMax <= 0) return 0;
  return Math.min(1, Math.max(0, hp / hpMax));
}

export interface PhaseMarker {
  fraction: number;
  passed: boolean;
}

export function phaseMarkers(marks: readonly number[], healthFraction: number): PhaseMarker[] {
  return marks.filter((f) => f > 0 && f < 1).map((fraction) => ({ fraction, passed: healthFraction <= fraction }));
}
