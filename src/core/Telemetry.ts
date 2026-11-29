import type { EventBus } from './EventBus';
import type { GameEvents } from './events';

export interface TelemetryEntry {
  t: number;
  event: string;
  payload: unknown;
}

export const TELEMETRY_MAX_ENTRIES = 5000;
export const TELEMETRY_DUMP_CODE = 'F9';

const NOISY_EVENT = /^(input:|ui:navigate$|ui:confirm$|roulette:tick$|giz:changed$|player:(swing|attack|hit|crit|skill|chargeReleased|idle1s)$)/;

type Primitive = string | number | boolean | null;

function isPrimitive(value: unknown): value is Primitive {
  return value === null || ['string', 'number', 'boolean'].includes(typeof value);
}

function isPlainValue(value: unknown): boolean {
  if (isPrimitive(value)) return true;
  return Array.isArray(value) && value.every(isPrimitive);
}

function plainSnapshot(payload: unknown): unknown {
  if (payload === undefined || isPlainValue(payload)) return payload;
  if (typeof payload !== 'object') return undefined;
  const fields = Object.entries(payload as Record<string, unknown>).filter(([, value]) => isPlainValue(value));
  return Object.fromEntries(fields.map(([key, value]) => [key, Array.isArray(value) ? [...value] : value]));
}

export class Telemetry {
  private log: TelemetryEntry[] = [];

  constructor(
    bus: EventBus<GameEvents>,
    private readonly now: () => number = () => performance.now(),
  ) {
    bus.onAny((event, payload) => this.record(event, payload));
  }

  entries(): readonly TelemetryEntry[] {
    return this.log;
  }

  count(event: string): number {
    return this.log.filter((e) => e.event === event).length;
  }

  dump(): string {
    const json = JSON.stringify(this.log);
    void navigator.clipboard?.writeText(json).catch(() => undefined);
    return json;
  }

  private record(event: string, payload: unknown): void {
    if (NOISY_EVENT.test(event)) return;
    this.log.push({ t: Math.round(this.now()), event, payload: plainSnapshot(payload) });
    if (this.log.length > TELEMETRY_MAX_ENTRIES) this.log.shift();
  }
}
