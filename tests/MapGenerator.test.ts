import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/Rng';
import {
  CAMADAS,
  PESOS_POR_CAMADA,
  generateMap,
  isCombat,
  nextChoices,
  pathWithFewestCombats,
  type ChapterMap,
  type MapNode,
} from '@/systems/MapGenerator';

const LAYOUTS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o'];
const gerar = (seed: string, layouts: string[] = LAYOUTS) =>
  generateMap({ capitulo: 1, rnd: new Rng(seed).stream('map:1'), layouts });

function todosOsCaminhos(m: ChapterMap): MapNode[][] {
  const byId = new Map(m.camadas.flat().map((n) => [n.id, n]));
  const out: MapNode[][] = [];
  const andar = (n: MapNode, acc: MapNode[]) => {
    const prox = n.saidas.map((id) => byId.get(id)).filter((x): x is MapNode => !!x);
    if (prox.length === 0) out.push([...acc, n]);
    for (const p of prox) andar(p, [...acc, n]);
  };
  for (const n of m.camadas[0]) andar(n, []);
  return out;
}

const SEEDS = Array.from({ length: 300 }, (_, i) => `S${i}`);

describe('MapGenerator (GDD 9.3)', () => {
  it('pesos de cada camada somam 100', () => {
    for (const p of PESOS_POR_CAMADA) expect(Object.values(p).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it('5 camadas de 2–3 nós, cada nó liga a 1–2 nós da camada seguinte, todos alcançáveis', () => {
    for (const seed of SEEDS) {
      const m = gerar(seed);
      expect(m.camadas).toHaveLength(CAMADAS);
      for (const [k, camada] of m.camadas.entries()) {
        expect(camada.length).toBeGreaterThanOrEqual(2);
        expect(camada.length).toBeLessThanOrEqual(3);
        for (const n of camada) {
          if (k < CAMADAS - 1) expect(n.saidas.length).toBeGreaterThanOrEqual(1);
          if (k < CAMADAS - 1) expect(n.saidas.length).toBeLessThanOrEqual(2);
          else expect(n.saidas).toEqual([m.chefe.id]);
        }
        if (k > 0) {
          const entradas = new Set(m.camadas[k - 1].flatMap((n) => n.saidas));
          for (const n of camada) expect(entradas.has(n.id)).toBe(true);
        }
      }
    }
  });

  it('nenhuma aresta cruza outra', () => {
    for (const seed of SEEDS) {
      const m = gerar(seed);
      for (let k = 0; k < CAMADAS - 1; k++) {
        const idx = new Map(m.camadas[k + 1].map((n) => [n.id, n.indice]));
        const arestas = m.camadas[k].flatMap((n) => n.saidas.map((id) => [n.indice, idx.get(id)!] as const));
        for (const [a, b] of arestas) for (const [c, d] of arestas) if (a < c) expect(b).toBeLessThanOrEqual(d);
      }
    }
  });

  it('garantias: camada 1 só Combate, Loja na camada 3, respiro na 4 ou 5', () => {
    for (const seed of SEEDS) {
      const m = gerar(seed);
      expect(m.camadas[0].every((n) => n.tipo === 'combate')).toBe(true);
      expect(m.camadas[2].some((n) => n.tipo === 'loja')).toBe(true);
      expect([...m.camadas[3], ...m.camadas[4]].some((n) => n.tipo === 'recreio' || n.tipo === 'salaDeAula')).toBe(true);
    }
  });

  it('todo caminho: ≥ 3 nós de combate e nunca 2 Elites seguidas', () => {
    for (const seed of SEEDS) {
      const m = gerar(seed);
      for (const caminho of todosOsCaminhos(m)) {
        expect(caminho.filter((n) => isCombat(n.tipo)).length).toBeGreaterThanOrEqual(3);
        for (let i = 1; i < caminho.length; i++) {
          expect(caminho[i - 1].tipo === 'elite' && caminho[i].tipo === 'elite').toBe(false);
        }
      }
      const byId = new Map(m.camadas.flat().map((n) => [n.id, n]));
      expect(pathWithFewestCombats(m.camadas, byId).min).toBeGreaterThanOrEqual(3);
    }
  });

  it('layouts de combate não se repetem no capítulo quando há templates suficientes', () => {
    for (const seed of SEEDS.slice(0, 50)) {
      const usados = gerar(seed).camadas.flat().filter((n) => isCombat(n.tipo)).map((n) => n.layout);
      expect(usados.every(Boolean)).toBe(true);
      expect(new Set(usados).size).toBe(usados.length);
    }
  });

  it('mesma seed → mesmo mapa', () => {
    expect(gerar('7F3K29')).toEqual(gerar('7F3K29'));
  });

  it('escolhas: camada 1 no início; depois as saídas do nó atual', () => {
    const m = gerar('X');
    expect(nextChoices(m, null)).toEqual(m.camadas[0]);
    const n = m.camadas[4][0];
    expect(nextChoices(m, n.id)).toEqual([m.chefe]);
  });
});
