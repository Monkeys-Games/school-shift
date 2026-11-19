import { describe, expect, it } from 'vitest';
import ponte from '@/data/scenes/passado_ponte.json';
import mercado from '@/data/scenes/futuro_mercado.json';
import { Rng } from '@/core/Rng';
import { carteira } from '@/core/RunState';
import type { NarrativeScene } from '@/data/types';
import { NarrationSystem } from '@/systems/NarrationSystem';
import { heroDef, makeRun } from './helpers';

const scenes = [ponte, mercado] as NarrativeScene[];

describe('NarrationSystem (GDD 7.6)', () => {
  it('monta opções da era atual com duplas distintas vindas da carteira', () => {
    const run = makeRun();
    run.era = 'PASSADO';
    const cena = new NarrationSystem(scenes, heroDef).build(run, new Rng('N').stream('narracao'));
    expect(cena.id).toBe('PASSADO_PONTE');
    expect(cena.opcoes).toHaveLength(3);
    const naCarteira = carteira(run);
    const duplas = cena.opcoes.map((o) => o.dupla.join('+'));
    expect(new Set(duplas).size).toBe(3);
    for (const o of cena.opcoes) {
      expect(o.dupla.every((id) => naCarteira.includes(id))).toBe(true);
      expect(o.texto).not.toMatch(/\{a\}|\{b\}|__/);
      expect(o.texto).toContain(heroDef(o.dupla[0]).nome);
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
    for (const o of cena.opcoes) expect([...o.dupla].sort()).toEqual(['bene', 'rafa']);
  });
});
