import { describe, expect, it } from 'vitest';
import enemies from '@/data/enemies.json';
import { Rng } from '@/core/Rng';
import type { EnemyDef } from '@/data/types';
import { CURVA, POOL_POR_CAPITULO, multiplicadores, planRoom } from '@/systems/SpawnDirector';

const ENEMIES = enemies as EnemyDef[];
const custo = (id: string) => ENEMIES.find((e) => e.id === id)!.custo;
const elite = (id: string) => ENEMIES.find((e) => e.id === id)!.elite;

describe('SpawnDirector (GDD 8.3 / 8.4)', () => {
  it('respeita orçamento, número de ondas e pool do capítulo', () => {
    for (let cap = 1; cap <= 3; cap++) {
      for (let camada = 1; camada <= 5; camada++) {
        for (let i = 0; i < 40; i++) {
          const p = planRoom({ capitulo: cap, camada, tipo: 'combate', rnd: new Rng(`${cap}-${camada}-${i}`).stream('spawn'), enemies: ENEMIES });
          const linha = CURVA[cap - 1][camada - 1];
          expect(p.ondas).toHaveLength(linha.ondas);
          const total = p.ondas.flat().reduce((s, id) => s + custo(id), 0);
          expect(total).toBeLessThanOrEqual(linha.orcamento + 1e-9);
          const pool = POOL_POR_CAPITULO[cap - 1];
          for (const id of p.ondas.flat()) expect([...pool.comuns, ...pool.elites]).toContain(id);
        }
      }
    }
  });

  it('restrições por onda: ≤ 2 Suportes, ≤ 1 Enxame, ≤ 1 Investida no Cap. 1, sem Bombardeiro na camada 1', () => {
    for (let i = 0; i < 300; i++) {
      const cap = (i % 3) + 1;
      const camada = (i % 5) + 1;
      const p = planRoom({ capitulo: cap, camada, tipo: 'combate', rnd: new Rng(`R${i}`).stream('spawn'), enemies: ENEMIES });
      for (const onda of p.ondas) {
        const n = (id: string) => onda.filter((x) => x === id).length;
        expect(n('E05')).toBeLessThanOrEqual(2);
        expect(n('E04')).toBeLessThanOrEqual(1);
        if (cap === 1) expect(n('E03')).toBeLessThanOrEqual(1);
        if (camada === 1) expect(n('E06')).toBe(0);
      }
    }
  });

  it('nó Elite: 1 elite garantido e orçamento + 6', () => {
    for (let i = 0; i < 50; i++) {
      const p = planRoom({ capitulo: 1, camada: 3, tipo: 'elite', rnd: new Rng(`E${i}`).stream('spawn'), enemies: ENEMIES });
      const elites = p.ondas.flat().filter(elite);
      expect(elites.length).toBe(1);
      const total = p.ondas.flat().reduce((s, id) => s + custo(id), 0);
      expect(total).toBeLessThanOrEqual(CURVA[0][2].orcamento + 6);
    }
  });

  it('multiplicadores batem com a tabela 8.3', () => {
    expect(multiplicadores(1, 1).hp).toBeCloseTo(1.0);
    expect(multiplicadores(1, 5).hp).toBeCloseTo(1.2);
    expect(multiplicadores(2, 2).hp).toBeCloseTo(1.4175); // tabela: 1,42
    expect(multiplicadores(3, 5).hp).toBeCloseTo(2.16);
    expect(multiplicadores(3, 1).dano).toBeCloseTo(1.4);
  });

  it('A Virada só em salas de 3 ondas', () => {
    const p = planRoom({ capitulo: 1, camada: 5, tipo: 'combate', rnd: new Rng('V').stream('spawn'), enemies: ENEMIES });
    expect(p.virada).toBe(true);
    const q = planRoom({ capitulo: 1, camada: 1, tipo: 'combate', rnd: new Rng('V').stream('spawn'), enemies: ENEMIES });
    expect(q.virada).toBe(false);
  });
});
