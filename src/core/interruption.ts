export const INTERRUPTING_CONTROL_MS = 150;

export function interruptsWindup(controlMs: number): boolean {
  return controlMs >= INTERRUPTING_CONTROL_MS;
}

export interface Interruptible {
  readonly interruptions: number;
}

export class InterruptionWatch {
  private seen: number | null = null;

  check(target: Interruptible): boolean {
    const interrupted = this.seen !== null && target.interruptions !== this.seen;
    this.seen = target.interruptions;
    return interrupted;
  }
}
