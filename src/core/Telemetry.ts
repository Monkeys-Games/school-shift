// GDD 17.1 — log local de playtest. Grava todos os eventos do bus em memória (sem rede).
// No console do navegador: `shiftTelemetry.dump()` copia o JSON para a área de transferência.
import type { EventBus } from './EventBus';
import type { GameEvents } from './events';

interface Entry {
  t: number;
  event: string;
  payload: unknown;
}

const IGNORAR = /^(input:move|ui:navigate|player:swing)/;

export class Telemetry {
  private entries: Entry[] = [];
  private readonly max = 5000;

  constructor(bus: EventBus<GameEvents>) {
    bus.onAny((event, payload) => {
      if (IGNORAR.test(event)) return;
      this.entries.push({ t: Math.round(performance.now()), event, payload });
      if (this.entries.length > this.max) this.entries.shift();
    });
  }

  count(event: string): number {
    return this.entries.filter((e) => e.event === event).length;
  }

  dump(): string {
    const json = JSON.stringify(this.entries);
    void navigator.clipboard?.writeText(json).catch(() => undefined);
    return json;
  }
}
