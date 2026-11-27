import { describe, expect, it } from 'vitest';
import ponte from '@/data/scenes/passado_ponte.json';
import mercado from '@/data/scenes/futuro_mercado.json';
import { Rng } from '@/core/Rng';
import { carteira } from '@/core/RunState';
import type { HeroId, NarrativeScene } from '@/data/types';
import { NarrationSystem, type BuiltOption, type OpeningRules } from '@/systems/NarrationSystem';
import { heroDef, makeRun } from './helpers';

const scenes = [ponte, mercado] as NarrativeScene[];

function pairOf(option: BuiltOption): HeroId[] {
  return option.dupla ?? [];
}

const firstOpening: OpeningRules = { keepPartyText: '…e os quatro seguem juntos: {party}.', grantMorals: false };
const laterOpening: OpeningRules = { keepPartyText: '…e a mesma turma segue: {party}.', grantMorals: true };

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

describe('NarrationSystem: opening options', () => {
  function buildOpening(rules: OpeningRules) {
    const run = makeRun();
    run.era = 'PASSADO';
    return { run, cena: new NarrationSystem(scenes, heroDef).build(run, new Rng('N').stream('narracao'), 3, rules) };
  }

  it('offers keeping the current party first, naming the four students', () => {
    const { cena } = buildOpening(firstOpening);
    const [keep] = cena.opcoes;
    expect(keep.dupla).toBeNull();
    expect(keep.texto).toBe('…e os quatro seguem juntos: Dona Cida, Kenji, Lívia e Duda.');
  });

  it('fills the other two slots with different pairs from the bench', () => {
    const { run, cena } = buildOpening(firstOpening);
    const pairs = cena.opcoes.slice(1).map(pairOf);
    expect(cena.opcoes).toHaveLength(3);
    expect(new Set(pairs.map((p) => p.join('+'))).size).toBe(2);
    for (const pair of pairs) expect(pair.every((id) => carteira(run).includes(id))).toBe(true);
  });

  it('grants no Moral and shows no clue at the start of the run', () => {
    const { cena } = buildOpening(firstOpening);
    for (const o of cena.opcoes) {
      expect(o.moral).toBeNull();
      expect(o.pista).toBeNull();
      expect(o.texto).not.toContain('__');
    }
  });

  it('keeps the Morals of the pair options in later chapter openings, but not on the keep option', () => {
    const { cena } = buildOpening(laterOpening);
    expect(cena.opcoes[0].moral).toBeNull();
    for (const o of cena.opcoes.slice(1)) expect(o.moral).not.toBeNull();
  });

  it('spins the keep option on the active student favorite tag with no Exagero', () => {
    const { run, cena } = buildOpening(firstOpening);
    expect(cena.opcoes[0].tag).toBe(heroDef(run.party[run.ativo]).tagFavorita);
    expect(cena.opcoes[0].exagero).toBe(0);
  });

  it('does not record a Moral when the chosen option has none', () => {
    const { run, cena } = buildOpening(firstOpening);
    new NarrationSystem(scenes, heroDef).aplicarEscolha(run, cena.id, cena.opcoes[0]);
    expect(run.morais).toEqual([]);
    expect(run.cenasUsadas).toContain(cena.id);
  });
});
