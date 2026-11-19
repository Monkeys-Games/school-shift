// GDD 3.1 Q6 — Giz (0–100) habilita o Left Shift voluntário. Ganho só em combate, sem acúmulo
// além de 100 (o excesso "esfarela" e é reportado como desperdício para a UI).
import { BALANCE } from '@/config/balance';
import type { EventBus } from '@/core/EventBus';
import type { GameEvents } from '@/core/events';
import type { RunState } from '@/core/RunState';

export class GizMeter {
  /**
   * @param ganhoMult multiplicador de ganho (B23 Pacto do Giz +40%, X10 Maldição do Giz −15…35%).
   */
  constructor(
    private run: RunState,
    private bus: EventBus<GameEvents>,
    private ganhoMult: () => number = () => 1,
  ) {}

  get valor(): number {
    return this.run.giz;
  }

  get cheio(): boolean {
    return this.run.giz >= BALANCE.giz.max;
  }

  add(qtd: number): void {
    if (qtd <= 0) return;
    const bruto = this.run.giz + Math.round(qtd * this.ganhoMult());
    const novo = Math.min(BALANCE.giz.max, bruto);
    const desperdicio = Math.max(0, bruto - BALANCE.giz.max);
    if (novo === this.run.giz && desperdicio === 0) return;
    this.run.giz = novo;
    this.bus.emit('giz:changed', { valor: novo, desperdicio });
  }

  /** Gasta a carga cheia. Retorna false se não estava cheio. */
  consume(): boolean {
    if (!this.cheio) return false;
    this.run.giz = 0;
    this.bus.emit('giz:changed', { valor: 0, desperdicio: 0 });
    return true;
  }
}
