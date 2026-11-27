import { describe, expect, it } from 'vitest';
import ponte from '@/data/scenes/passado_ponte.json';
import mercado from '@/data/scenes/futuro_mercado.json';
import convergencia from '@/data/scenes/convergencia.json';
import { Rng } from '@/core/Rng';
import { carteira } from '@/core/RunState';
import type { HeroId, NarrativeScene } from '@/data/types';
import { isSceneAvailable, NarrationSystem, type BuiltOption, type OpeningKind } from '@/systems/NarrationSystem';
import { heroDef, makeRun } from './helpers';

const scenes = [ponte, mercado] as NarrativeScene[];

function pairOf(option: BuiltOption): HeroId[] {
  return option.lineup.kind === 'pair' ? option.lineup.pair : [];
}

function teamOf(option: BuiltOption): HeroId[] {
  return option.lineup.kind === 'team' ? option.lineup.team : [];
}

describe('NarrationSystem (GDD 7.6)', () => {
  it('monta opções da era atual com duplas distintas vindas da carteira', () => {
    const run = makeRun();
    run.era = 'PASSADO';
    const cena = new NarrationSystem(scenes, heroDef).build(run, new Rng('N').stream('narracao'));
    expect(cena.id).toBe('PASSADO_PONTE');
    expect(cena.opcoes).toHaveLength(3);
    const naCarteira = carteira(run);
    const duplas = cena.opcoes.map((o) => pairOf(o).join('+'));
    expect(new Set(duplas).size).toBe(3);
    for (const o of cena.opcoes) {
      expect(pairOf(o).every((id) => naCarteira.includes(id))).toBe(true);
      expect(o.texto).not.toMatch(/\{a\}|\{b\}|__/);
      expect(o.texto).toContain(heroDef(pairOf(o)[0]).nome);
    }
    expect(cena.opcoes[0].pista).toBe('sem pensar duas vezes');
  });

  it('não oferece opção cuja Moral já está ativa (F12)', () => {
    const run = makeRun();
    run.era = 'PASSADO';
    run.morais = ['M03'];
    const cena = new NarrationSystem(scenes, heroDef).build(run, new Rng('N').stream('narracao'));
    expect(cena.opcoes.map((o) => o.moral)).not.toContain('M03');
  });

  it('turma de 6 (MVP): repete o único par possível', () => {
    const run = makeRun();
    run.era = 'FUTURO';
    run.turma = run.turma.filter((id) => id !== 'tati' && id !== 'jonas');
    const cena = new NarrationSystem(scenes, heroDef).build(run, new Rng('N').stream('narracao'));
    for (const o of cena.opcoes) expect([...pairOf(o)].sort()).toEqual(['bene', 'rafa']);
  });
});

describe('NarrationSystem: chapter openings', () => {
  function buildOpening(kind: OpeningKind, teamWeight?: (team: readonly HeroId[]) => number) {
    const run = makeRun();
    run.era = 'PASSADO';
    const narration = new NarrationSystem(scenes, heroDef, () => true, teamWeight);
    return { run, narration, cena: narration.build(run, new Rng('N').stream('narracao'), 3, kind) };
  }

  it('offers the volunteers first and two other full teams at the start of the run', () => {
    const { run, cena } = buildOpening('runStart');
    expect(cena.opcoes.map((o) => o.lineup.kind)).toEqual(['keep', 'team', 'team']);
    const teams = cena.opcoes.slice(1).map(teamOf);
    for (const team of teams) {
      expect(team).toHaveLength(4);
      expect(new Set(team).size).toBe(4);
      expect([...team].sort()).not.toEqual([...run.party].sort());
    }
    expect(teams[0].join('+')).not.toBe(teams[1].join('+'));
  });

  it('gives every option a story with a Moral, including the volunteers', () => {
    const { cena } = buildOpening('runStart');
    const morals = cena.opcoes.map((o) => o.moral);
    expect(new Set(morals).size).toBe(3);
    for (const o of cena.opcoes) expect(o.texto).not.toMatch(/\{a\}|\{b\}|__/);
  });

  it('names two members of each team in its story', () => {
    const { run, cena } = buildOpening('runStart');
    const [volunteers, ...teams] = cena.opcoes;
    const namedIn = (o: BuiltOption, members: HeroId[]) => members.filter((id) => o.texto.includes(heroDef(id).nome)).length;
    expect(namedIn(volunteers, run.party)).toBe(2);
    for (const o of teams) expect(namedIn(o, teamOf(o))).toBe(2);
  });

  it('draws teams by weight, so a team with weight zero never shows up', () => {
    const onlyWithJonas = (team: readonly HeroId[]) => (team.includes('jonas') ? 1 : 0);
    for (const seed of ['A', 'B', 'C', 'D']) {
      const run = makeRun();
      run.era = 'PASSADO';
      const cena = new NarrationSystem(scenes, heroDef, () => true, onlyWithJonas).build(run, new Rng(seed).stream('narracao'), 3, 'runStart');
      for (const o of cena.opcoes.slice(1)) expect(teamOf(o)).toContain('jonas');
    }
  });

  it('keeps the party first and brings pairs in later chapter openings, all with a Moral', () => {
    const { cena } = buildOpening('chapterStart');
    expect(cena.opcoes.map((o) => o.lineup.kind)).toEqual(['keep', 'pair', 'pair']);
    for (const o of cena.opcoes) expect(o.moral).toBeTruthy();
  });

  it('still offers three options when a story Moral is already active, filling with it last', () => {
    const run = makeRun();
    run.era = 'PASSADO';
    run.morais = ['M01'];
    const cena = new NarrationSystem([ponte] as NarrativeScene[], heroDef).build(run, new Rng('N').stream('narracao'), 3, 'chapterStart');
    expect(cena.opcoes.map((o) => o.lineup.kind)).toEqual(['keep', 'pair', 'pair']);
    expect(cena.opcoes.map((o) => o.moral).at(-1)).toBe('M01');
  });

  it('keeps the Moral list unchanged when the chosen story repeats an active Moral', () => {
    const run = makeRun();
    run.era = 'PASSADO';
    run.morais = ['M01'];
    const narration = new NarrationSystem([ponte] as NarrativeScene[], heroDef);
    const cena = narration.build(run, new Rng('N').stream('narracao'), 3, 'chapterStart');
    narration.aplicarEscolha(run, cena.id, cena.opcoes[2]);
    expect(run.morais).toEqual(['M01']);
  });

  it('records the Moral of the kept party', () => {
    const { run, narration, cena } = buildOpening('chapterStart');
    narration.aplicarEscolha(run, cena.id, cena.opcoes[0]);
    expect(run.morais).toEqual([cena.opcoes[0].moral]);
  });
});

describe('final chapter scene', () => {
  const final = convergencia as NarrativeScene;
  const past = ponte as NarrativeScene;
  const future = mercado as NarrativeScene;

  function runAt(capitulo: 1 | 2 | 3, era: 'PASSADO' | 'FUTURO') {
    const run = makeRun();
    run.capitulo = capitulo;
    run.era = era;
    return run;
  }

  it('keeps the final scene out of chapters 1 and 2', () => {
    for (const capitulo of [1, 2] as const) {
      expect(isSceneAvailable(final, runAt(capitulo, 'PASSADO'))).toBe(false);
      expect(isSceneAvailable(final, runAt(capitulo, 'FUTURO'))).toBe(false);
    }
  });

  it('allows the final scene and both eras in chapter 3', () => {
    const run = runAt(3, 'PASSADO');
    expect(isSceneAvailable(final, run)).toBe(true);
    expect(isSceneAvailable(past, run)).toBe(true);
    expect(isSceneAvailable(future, run)).toBe(true);
  });

  it('only offers scenes of the current era before chapter 3', () => {
    expect(isSceneAvailable(past, runAt(1, 'PASSADO'))).toBe(true);
    expect(isSceneAvailable(future, runAt(1, 'PASSADO'))).toBe(false);
  });

  it('opens chapter 3 with the final scene, whatever the seed', () => {
    const narration = new NarrationSystem([past, future, final], heroDef);
    for (const seed of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']) {
      const cena = narration.build(runAt(3, 'PASSADO'), new Rng(seed).stream('narracao'), 3, 'chapterStart');
      expect(cena.id).toBe(final.id);
      expect(cena.opcoes.map((o) => o.lineup.kind)).toEqual(['keep', 'pair', 'pair']);
    }
  });

  it('draws among the other scenes when the chapter 3 opening already used the final scene', () => {
    const narration = new NarrationSystem([past, future, final], heroDef);
    const run = runAt(3, 'PASSADO');
    run.cenasUsadas = [final.id];
    expect(narration.build(run, new Rng('A').stream('narracao'), 3, 'chapterStart').id).not.toBe(final.id);
  });

  it('does not force the final scene on narrations inside chapter 3', () => {
    const narration = new NarrationSystem([past, future, final], heroDef);
    const ids = new Set(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((seed) => narration.build(runAt(3, 'PASSADO'), new Rng(seed).stream('narracao')).id));
    expect(ids.size).toBeGreaterThan(1);
  });

  it('keeps the final scene out of chapter 3 narrations even after every scene was used', () => {
    const narration = new NarrationSystem([past, future, final], heroDef);
    for (const seed of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']) {
      const run = runAt(3, 'PASSADO');
      run.cenasUsadas = [past.id, future.id, final.id];
      expect(narration.build(run, new Rng(seed).stream('narracao')).id).not.toBe(final.id);
    }
  });

  it('never draws the final scene in chapter 1, whatever the seed', () => {
    const narration = new NarrationSystem([past, future, final], heroDef);
    for (const seed of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']) {
      expect(narration.build(runAt(1, 'PASSADO'), new Rng(seed).stream('narracao')).id).not.toBe(final.id);
    }
  });
});
