import { describe, expect, it } from 'vitest';
import { TimeStateMachine } from '@/core/TimeStateMachine';
import { recordingBus } from './helpers';

function emAcao(now = 0) {
  const { bus, log, names } = recordingBus();
  const tsm = new TimeStateMachine(bus);
  tsm.send('presenteConcluido');
  tsm.send('retornoConcluido', now);
  return { tsm, log, names };
}

describe('TimeStateMachine (GDD 3.2.2)', () => {
  it('fluxo Abertura → Retorno → Ação → Saída → Presente → Retorno → Ação', () => {
    const { tsm } = emAcao(0);
    expect(tsm.state).toBe('ACAO');
    expect(tsm.requestLeftShift({ giz: 100, now: 5000 })).toBe(true);
    expect(tsm.state).toBe('SAIDA');
    expect(tsm.send('congelamentoConcluido')).toBe(true);
    expect(tsm.state).toBe('PRESENTE');
    expect(tsm.presentStep).toBe('NARRACAO');
    expect(tsm.advancePresent()).toBe('ROLETA');
    tsm.send('presenteConcluido');
    tsm.send('retornoConcluido', 6000);
    expect(tsm.state).toBe('ACAO');
  });

  it('transição inexistente não muda o estado', () => {
    const tsm = new TimeStateMachine();
    expect(tsm.send('leftShift')).toBe(false);
    expect(tsm.state).toBe('ABERTURA');
  });

  it('nega Left Shift sem Giz cheio e emite o motivo', () => {
    const { tsm, log } = emAcao(0);
    expect(tsm.requestLeftShift({ giz: 99, now: 5000 })).toBe(false);
    expect(tsm.state).toBe('ACAO');
    expect(log.at(-1)).toEqual({ event: 'time:shiftDenied', payload: { reason: 'gizInsuficiente' } });
  });

  it('bloqueio anti-duplo-toque de 2 s após o retorno', () => {
    const { tsm } = emAcao(1000);
    expect(tsm.leftShiftBlocker({ giz: 100, now: 2500 })).toBe('antiDuploToque');
    expect(tsm.leftShiftBlocker({ giz: 100, now: 3000 })).toBeNull();
  });

  it('bloqueado na arena de chefe (DA-11)', () => {
    const { tsm } = emAcao(0);
    tsm.setActionSub('CHEFE');
    expect(tsm.leftShiftBlocker({ giz: 100, now: 10_000 })).toBe('arenaChefe');
  });

  it('Salvo pelo Sinal funciona mesmo no chefe; party caída sem Giz → Derrota', () => {
    const a = emAcao(0).tsm;
    a.setActionSub('CHEFE');
    expect(a.send('salvoPeloSinal')).toBe(true);
    expect(a.state).toBe('SAIDA');

    const b = emAcao(0).tsm;
    expect(b.send('partyCaiu')).toBe(true);
    expect(b.state).toBe('DERROTA');
  });

  it('Boletim → Abertura (próximo capítulo) ou Vitória', () => {
    const { tsm } = emAcao(0);
    tsm.send('chefeDerrotado');
    expect(tsm.state).toBe('BOLETIM');
    tsm.send('proximoCapitulo');
    expect(tsm.state).toBe('ABERTURA');
  });
});
