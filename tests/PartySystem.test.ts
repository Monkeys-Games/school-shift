import { describe, expect, it } from 'vitest';
import { carteira } from '@/core/RunState';
import type { HeroId } from '@/data/types';
import { PartySystem } from '@/systems/PartySystem';
import { makeRun, recordingBus } from './helpers';

function setup() {
  const run = makeRun(); // party: cida, kenji, livia, duda
  const { bus, log, names } = recordingBus();
  return { run, party: new PartySystem(run, bus), log, names };
}

describe('PartySystem — Right Shift (GDD 3.3)', () => {
  it('cicla pelos 4 alunos respeitando o CD global de 0,8 s', () => {
    const { run, party } = setup();
    expect(party.swapNext(0)).toBe(true);
    expect(party.activeId).toBe('kenji');
    expect(party.swapNext(500)).toBe(false); // em CD
    expect(party.swapNext(800)).toBe(true);
    expect(party.swapNext(1600)).toBe(true);
    expect(party.swapNext(2400)).toBe(true);
    expect(run.party[run.ativo]).toBe('cida'); // deu a volta
  });

  it('pula alunos caídos', () => {
    const { run, party } = setup();
    run.heroes.kenji.hp = 0;
    party.swapNext(0);
    expect(party.activeId).toBe('livia');
  });

  it('Troca Perfeita: acerto nos últimos 0,4 s', () => {
    const { party, log } = setup();
    party.registrarAcerto(1000);
    party.swapNext(1300);
    const swapIn = log.find((l) => l.event === 'party:swapIn');
    expect(swapIn?.payload).toMatchObject({ heroId: 'kenji', perfect: true });
  });

  it('Entrada respeita o CD de 6 s por herói', () => {
    const { party, names } = setup();
    party.swapNext(0); // → kenji (entrada)
    party.swapTo(0, 1000); // → cida (entrada)
    party.swapTo(1, 2000); // → kenji de novo, entrada em CD
    expect(names().filter((n) => n === 'party:entryFired')).toHaveLength(2);
  });

  it('Refrão: as próximas 2 trocas não têm CD global; a 3ª volta a ter', () => {
    const { party } = setup();
    party.concederTrocasSemCd(2);
    expect(party.swapNext(0)).toBe(true);
    expect(party.swapNext(10)).toBe(true);
    expect(party.trocasLivres).toBe(0);
    expect(party.swapNext(20)).toBe(true); // ainda sem CD: a 2ª troca livre não gerou CD
    expect(party.swapNext(30)).toBe(false); // a 3ª gerou CD de 0,8 s
  });

  it('quem entra na história volta com as recargas zeradas', () => {
    const { run, party } = setup();
    run.heroes.rafa.habilidadeProntaEm = 99_999;
    party.recompose(['rafa', 'tati']);
    expect(run.heroes.rafa.habilidadeProntaEm).toBe(0);
  });

  it('bloqueios (dash, transição) negam a troca', () => {
    const { party, log } = setup();
    party.bloquear('dash');
    expect(party.swapNext(0)).toBe(false);
    expect(log.at(-1)?.payload).toEqual({ reason: 'bloqueado' });
  });

  it('morte do ativo → troca forçada sem Entrada; último vivo → party:wiped', () => {
    const { run, party, names } = setup();
    party.damageActive(999, 0);
    expect(party.activeId).toBe('kenji');
    expect(names()).not.toContain('party:entryFired');
    run.heroes.livia.hp = 0;
    run.heroes.duda.hp = 0;
    party.damageActive(999, 100);
    expect(names()).toContain('party:wiped');
  });
});

describe('PartySystem — recomposição (GDD 3.1 Q4)', () => {
  it('Protagonista fica, dupla entra, saem os 2 há mais tempo na história', () => {
    const { run, party } = setup();
    party.swapTo(2, 0); // livia em campo = protagonista
    const r = party.recompose(['rafa', 'tati']);
    expect(r.saem).toEqual(['cida', 'kenji']); // entraram antes de duda
    expect(run.party).toEqual(['livia', 'duda', 'rafa', 'tati']);
    expect(run.ativo).toBe(0);
    expect(carteira(run).sort()).toEqual(['bene', 'cida', 'jonas', 'kenji']);
  });

  it('empate de antiguidade: sai quem tem menor % de HP', () => {
    const { run, party } = setup();
    run.heroes.kenji.entrouEm = run.heroes.livia.entrouEm = run.heroes.duda.entrouEm = 5;
    run.heroes.duda.hp = 10;
    run.heroes.kenji.hp = 20;
    const r = party.recompose(['rafa', 'tati']);
    expect(r.saem).toEqual(['duda', 'kenji']);
  });

  it('quem entra volta com no mínimo 50% de HP', () => {
    const { run, party } = setup();
    run.heroes.rafa.hp = 0;
    party.recompose(['rafa', 'tati']);
    expect(run.heroes.rafa.hp).toBe(Math.ceil(run.heroes.rafa.hpMax / 2));
  });

  it('rejeita dupla que não está na carteira', () => {
    const { party } = setup();
    expect(() => party.recompose(['cida', 'rafa'])).toThrow();
  });

  it('Salvo pelo Sinal troca a party inteira pelos da carteira', () => {
    const { run, party } = setup();
    party.emergencyRecompose(['jonas', 'bene']);
    expect(run.party).toEqual(['jonas', 'bene', 'rafa', 'tati']);
  });
});

describe('PartySystem: entering the story and the Entry cooldown', () => {
  it('brings a student back with at least half HP, cleared cooldowns and the newest entry order', () => {
    const { run, party } = setup();
    Object.assign(run.heroes.bene, { hp: 0, entradaProntaEm: 9000, habilidadeProntaEm: 9000 });
    const newestBefore = run.contadorEntrada;
    party.enterStory('bene');
    expect(run.heroes.bene.hp).toBe(Math.ceil(run.heroes.bene.hpMax * 0.5));
    expect(run.heroes.bene).toMatchObject({ entradaProntaEm: 0, habilidadeProntaEm: 0, entrouEm: newestBefore + 1 });
  });

  it('fires the Entry once and starts its 6 s cooldown', () => {
    const { run, party, names } = setup();
    expect(party.fireEntry('bene', 1000, false)).toBe(true);
    expect(run.heroes.bene.entradaProntaEm).toBe(7000);
    expect(party.fireEntry('bene', 6999, false)).toBe(false);
    expect(names().filter((n) => n === 'party:entryFired')).toHaveLength(1);
  });
});

describe('PartySystem: replacing the whole party at the start of the run', () => {
  it('puts the chosen team in the story, first member in the field', () => {
    const { run, party, log } = setup();
    const result = party.replaceParty(['bene', 'rafa', 'kenji', 'jonas']);
    expect(run.party).toEqual(['bene', 'rafa', 'kenji', 'jonas']);
    expect(party.activeId).toBe('bene');
    expect(result.entram).toEqual(['bene', 'rafa', 'jonas']);
    expect(result.saem).toEqual(['cida', 'livia', 'duda']);
    expect(log.at(-1)).toEqual({ event: 'party:recomposed', payload: { entram: ['bene', 'rafa', 'jonas'], saem: ['cida', 'livia', 'duda'] } });
  });

  it('orders the newcomers by entry, so the next return sends the first ones back', () => {
    const { run, party } = setup();
    party.replaceParty(['bene', 'rafa', 'kenji', 'jonas']);
    const newcomers: HeroId[] = ['bene', 'rafa', 'jonas'];
    const order = newcomers.map((id) => run.heroes[id].entrouEm);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('keeps the entry time of members who were already in the story', () => {
    const { run, party } = setup();
    const kenjiEntry = run.heroes.kenji.entrouEm;
    party.replaceParty(['bene', 'rafa', 'kenji', 'jonas']);
    expect(run.heroes.kenji.entrouEm).toBe(kenjiEntry);
    expect(run.heroes.bene.entrouEm).toBeGreaterThan(kenjiEntry);
  });
});
