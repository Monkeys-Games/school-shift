// GDD 3.2.2 — Máquina de estados global de tempo.
// Tabela explícita estado × evento → próximo estado. Toda tentativa inválida de Left Shift
// emite `time:shiftDenied(reason)`; a UI decide o feedback.
import { BALANCE } from '@/config/balance';
import type { EventBus } from './EventBus';
import type { GameEvents, ShiftDenyReason } from './events';

export type TimeState =
  | 'ABERTURA' // Presente: Aula de Abertura
  | 'RETORNO' // Transição de retorno (700 ms)
  | 'ACAO'
  | 'SAIDA' // Transição de saída (600 ms)
  | 'PRESENTE'
  | 'BOLETIM' // Presente: Boletim do capítulo
  | 'VITORIA'
  | 'DERROTA';

export type ActionSubState = 'EXPLORANDO' | 'COMBATE' | 'CHEFE';
export type PresentStep = 'NARRACAO' | 'ROLETA' | 'REVELACAO' | 'RECOMPOSICAO';

export type TimeEvent =
  | 'presenteConcluido' // narração + roleta + recomposição concluídas (Abertura ou visita)
  | 'retornoConcluido'
  | 'leftShift'
  | 'salvoPeloSinal'
  | 'visitaGratuita' // nó "Sala de Aula" do mapa: vai ao Presente sem gastar Giz (GDD 9.2)
  | 'partyCaiu'
  | 'chefeDerrotado'
  | 'congelamentoConcluido'
  | 'proximoCapitulo'
  | 'ultimoCapitulo';

const TRANSITIONS: Record<TimeState, Partial<Record<TimeEvent, TimeState>>> = {
  ABERTURA: { presenteConcluido: 'RETORNO' },
  RETORNO: { retornoConcluido: 'ACAO' },
  ACAO: {
    leftShift: 'SAIDA',
    salvoPeloSinal: 'SAIDA',
    visitaGratuita: 'SAIDA',
    partyCaiu: 'DERROTA',
    chefeDerrotado: 'BOLETIM',
  },
  SAIDA: { congelamentoConcluido: 'PRESENTE' },
  PRESENTE: { presenteConcluido: 'RETORNO' },
  BOLETIM: { proximoCapitulo: 'ABERTURA', ultimoCapitulo: 'VITORIA' },
  VITORIA: {},
  DERROTA: {},
};

const PRESENT_ORDER: PresentStep[] = ['NARRACAO', 'ROLETA', 'REVELACAO', 'RECOMPOSICAO'];

export interface LeftShiftContext {
  giz: number;
  /** Relógio do mundo de ação (ms). */
  now: number;
  heroiMorrendo?: boolean;
  menuAberto?: boolean;
}

export class TimeStateMachine {
  state: TimeState = 'ABERTURA';
  actionSub: ActionSubState = 'EXPLORANDO';
  presentStep: PresentStep = 'NARRACAO';
  private lastReturnAt = Number.NEGATIVE_INFINITY;

  constructor(private bus?: EventBus<GameEvents>) {}

  can(event: TimeEvent): boolean {
    return TRANSITIONS[this.state][event] !== undefined;
  }

  /** Aplica um evento. Retorna false (sem efeito) se a transição não existe no estado atual. */
  send(event: TimeEvent, now = 0): boolean {
    const from = this.state;
    const to = TRANSITIONS[from][event];
    if (!to) return false;
    this.state = to;

    if (to === 'PRESENTE' || to === 'ABERTURA') this.presentStep = 'NARRACAO';
    if (from === 'BOLETIM' && to === 'ABERTURA') this.actionSub = 'EXPLORANDO';
    if (from === 'RETORNO' && to === 'ACAO') this.lastReturnAt = now;

    this.bus?.emit('time:stateChanged', { from, to });
    return true;
  }

  /** Motivo pelo qual o Left Shift voluntário está bloqueado agora, ou null se está liberado. */
  leftShiftBlocker(ctx: LeftShiftContext): ShiftDenyReason | null {
    if (this.state !== 'ACAO') return 'transicao';
    if (this.actionSub === 'CHEFE') return 'arenaChefe';
    if (ctx.heroiMorrendo) return 'heroiMorrendo';
    if (ctx.menuAberto) return 'menuAberto';
    if (ctx.now - this.lastReturnAt < BALANCE.timeShift.antiDuploToqueMs) return 'antiDuploToque';
    if (ctx.giz < BALANCE.timeShift.custo) return 'gizInsuficiente';
    return null;
  }

  /** Pedido do jogador (Left Shift / T). Emite os eventos do GDD e transita para SAIDA se permitido. */
  requestLeftShift(ctx: LeftShiftContext): boolean {
    this.bus?.emit('time:shiftRequested');
    const reason = this.leftShiftBlocker(ctx);
    if (reason) {
      this.bus?.emit('time:shiftDenied', { reason });
      return false;
    }
    return this.send('leftShift', ctx.now);
  }

  setActionSub(sub: ActionSubState): void {
    this.actionSub = sub;
  }

  /** Avança NARRACAO → ROLETA → REVELACAO → RECOMPOSICAO. Só vale no Presente/Abertura. */
  advancePresent(): PresentStep {
    if (this.state !== 'PRESENTE' && this.state !== 'ABERTURA') return this.presentStep;
    const i = PRESENT_ORDER.indexOf(this.presentStep);
    this.presentStep = PRESENT_ORDER[Math.min(i + 1, PRESENT_ORDER.length - 1)];
    return this.presentStep;
  }

  get inPresent(): boolean {
    return this.state === 'PRESENTE' || this.state === 'ABERTURA' || this.state === 'BOLETIM';
  }
}
