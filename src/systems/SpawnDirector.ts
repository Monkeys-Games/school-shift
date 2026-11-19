// GDD 8.3, 8.4 e 6.4 — o que nasce em cada sala. Lógica pura: recebe (capítulo, camada, tipo do nó,
// RNG) e devolve as ondas e os multiplicadores. Os buffs do vilão são aplicados por quem instancia.
import { pick, type RandomFn } from '@/core/Rng';
import type { EnemyDef } from '@/data/types';

interface Linha {
  orcamento: number;
  ondas: number;
  chanceElite: number;
}

/** GDD 8.3 — [capítulo][camada]. */
export const CURVA: Linha[][] = [
  [
    { orcamento: 6, ondas: 1, chanceElite: 0 },
    { orcamento: 8, ondas: 2, chanceElite: 0 },
    { orcamento: 10, ondas: 2, chanceElite: 0.1 },
    { orcamento: 11, ondas: 2, chanceElite: 0.15 },
    { orcamento: 12, ondas: 3, chanceElite: 0.2 },
  ],
  [
    { orcamento: 11, ondas: 2, chanceElite: 0.1 },
    { orcamento: 12, ondas: 2, chanceElite: 0.15 },
    { orcamento: 14, ondas: 3, chanceElite: 0.2 },
    { orcamento: 15, ondas: 3, chanceElite: 0.25 },
    { orcamento: 16, ondas: 3, chanceElite: 0.3 },
  ],
  [
    { orcamento: 15, ondas: 3, chanceElite: 0.25 },
    { orcamento: 16, ondas: 3, chanceElite: 0.3 },
    { orcamento: 18, ondas: 3, chanceElite: 0.35 },
    { orcamento: 19, ondas: 3, chanceElite: 0.4 },
    { orcamento: 20, ondas: 3, chanceElite: 0.45 },
  ],
];

/** GDD 6.4 — multiplicadores por capítulo; dentro do capítulo, +5% HP por camada. */
export const ESCALA_CAPITULO = [
  { hp: 1.0, dano: 1.0, vel: 1.0 },
  { hp: 1.35, dano: 1.2, vel: 1.05 },
  { hp: 1.8, dano: 1.4, vel: 1.1 },
];

/** GDD 6.4 — inimigos liberados por capítulo. */
export const POOL_POR_CAPITULO: { comuns: string[]; elites: string[] }[] = [
  { comuns: ['E01', 'E02', 'E03', 'E04'], elites: ['EL1'] },
  { comuns: ['E01', 'E02', 'E03', 'E04', 'E05', 'E06'], elites: ['EL1', 'EL2'] },
  { comuns: ['E01', 'E02', 'E03', 'E04', 'E05', 'E06'], elites: ['EL1', 'EL2'] },
];

const DIVISAO_ONDAS = [0.4, 0.35, 0.25];
const BONUS_NO_ELITE = 6;

export interface SpawnPlan {
  /** Ids de inimigos por onda. */
  ondas: string[][];
  mult: { hp: number; dano: number; vel: number };
  /** "A Virada" (GDD 3.4): última onda de salas com 3 ondas. */
  virada: boolean;
}

export interface PlanOptions {
  capitulo: number;
  camada: number;
  tipo: 'combate' | 'elite';
  rnd: RandomFn;
  enemies: readonly EnemyDef[];
}

export function multiplicadores(capitulo: number, camada: number): SpawnPlan['mult'] {
  const e = ESCALA_CAPITULO[capitulo - 1];
  return { hp: e.hp * (1 + 0.05 * (camada - 1)), dano: e.dano, vel: e.vel };
}

export function planRoom({ capitulo, camada, tipo, rnd, enemies }: PlanOptions): SpawnPlan {
  const linha = CURVA[capitulo - 1][camada - 1];
  const pool = POOL_POR_CAPITULO[capitulo - 1];
  const custo = (id: string) => enemies.find((e) => e.id === id)?.custo ?? Infinity;

  let orcamento = linha.orcamento;
  let elite: string | null = null;
  if (tipo === 'elite') {
    elite = pick(rnd, pool.elites);
    orcamento += BONUS_NO_ELITE - custo(elite); // "orçamento + 6 com 1 elite garantido"
  } else if (rnd() < linha.chanceElite) {
    elite = pick(rnd, pool.elites);
    orcamento = Math.max(2, orcamento - custo(elite));
  }

  const fatias = DIVISAO_ONDAS.slice(0, linha.ondas);
  const soma = fatias.reduce((a, b) => a + b, 0);
  const ondas = fatias.map((f) => buyWave((orcamento * f) / soma, { capitulo, camada, pool: pool.comuns, custo, rnd }));
  if (elite) ondas[0].unshift(elite);

  return { ondas, mult: multiplicadores(capitulo, camada), virada: ondas.length === 3 };
}

function buyWave(
  orcamento: number,
  ctx: { capitulo: number; camada: number; pool: string[]; custo: (id: string) => number; rnd: RandomFn },
): string[] {
  const onda: string[] = [];
  const conta = (id: string) => onda.filter((x) => x === id).length;
  let resto = orcamento;
  for (;;) {
    const candidatos = ctx.pool.filter((id) => {
      if (ctx.custo(id) > resto + 1e-9) return false;
      if (id === 'E05' && conta('E05') >= 2) return false; // máx. 2 Suportes por onda
      if (id === 'E04' && conta('E04') >= 1) return false; // máx. 1 Enxame por onda (F09)
      if (id === 'E03' && ctx.capitulo === 1 && conta('E03') >= 1) return false; // máx. 1 Investida no Cap. 1
      if (id === 'E06' && ctx.camada === 1) return false; // sem Bombardeiros na 1ª sala
      return true;
    });
    if (candidatos.length === 0) break;
    const id = pick(ctx.rnd, candidatos);
    onda.push(id);
    resto -= ctx.custo(id);
  }
  if (onda.length === 0) onda.push('E01'); // nunca onda vazia
  return onda;
}
