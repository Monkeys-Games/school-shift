import { describe, expect, it } from 'vitest';
import { advanceChapter } from '@/core/RunState';
import { TimeStateMachine } from '@/core/TimeStateMachine';
import { makeRun } from './helpers';

describe('advanceChapter (GDD 3.1 Q1, DA-10)', () => {
  it('Cap. 2 na era oposta; Cap. 3 volta à era inicial; vilão e mapa zeram', () => {
    const run = makeRun();
    run.era = run.eraInicial = 'FUTURO';
    run.enemyBuffs = [{ id: 'X01', raridade: 'comum' }];
    run.noAtual = 'c1-boss';
    run.camada = 6;
    run.caminho = ['a', 'b'];
    advanceChapter(run);
    expect(run.capitulo).toBe(2);
    expect(run.era).toBe('PASSADO');
    expect(run.enemyBuffs).toEqual([]);
    expect([run.mapa, run.noAtual, run.camada, run.caminho]).toEqual([null, null, 0, []]);
    advanceChapter(run);
    expect(run.capitulo).toBe(3);
    expect(run.era).toBe('FUTURO');
    advanceChapter(run);
    expect(run.capitulo).toBe(3); // não passa do 3
  });
});

describe('Sala de Aula no mapa', () => {
  it('visita gratuita vai ao Presente sem checar Giz', () => {
    const tsm = new TimeStateMachine();
    tsm.send('presenteConcluido');
    tsm.send('retornoConcluido', 0);
    expect(tsm.send('visitaGratuita', 100)).toBe(true);
    expect(tsm.state).toBe('SAIDA');
  });
});
