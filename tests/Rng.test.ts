import { describe, expect, it } from 'vitest';
import { Rng, hash, randomSeed, shuffle, weighted } from '@/core/Rng';

describe('Rng', () => {
  it('é reprodutível pela seed', () => {
    const a = new Rng('7F3K29').stream('roleta');
    const b = new Rng('7F3K29').stream('roleta');
    expect(Array.from({ length: 5 }, a)).toEqual(Array.from({ length: 5 }, b));
  });

  it('streams nomeados são independentes (uma escolha não desalinha o resto da run)', () => {
    const r1 = new Rng('SEED01');
    const r2 = new Rng('SEED01');
    r1.stream('loot')(); // consome outro stream só em r1
    r1.stream('loot')();
    expect(r1.stream('map:cap1')()).toBe(r2.stream('map:cap1')());
  });

  it('hash FNV-1a conhecido', () => {
    expect(hash('')).toBe(0x811c9dc5);
  });

  it('shuffle preserva os elementos', () => {
    const rnd = new Rng('X').stream('s');
    expect(shuffle(rnd, [1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('weighted respeita pesos zero', () => {
    const rnd = new Rng('X').stream('w');
    for (let i = 0; i < 50; i++) expect(weighted(rnd, { a: 0, b: 1 })).toBe('b');
  });

  it('randomSeed gera 6 caracteres', () => {
    expect(randomSeed()).toMatch(/^[2-9A-Z]{6}$/);
  });
});
