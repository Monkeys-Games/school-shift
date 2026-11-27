// GDD 3.1 Q2 e 7.1 — Roleta de giz: 12 fatias (4 da tag foco + 2 de cada outra), ponteiros fixos
// equidistantes (3 dourados + 1 vermelho; 6 com o Paradoxo). O resultado é sorteado no INÍCIO do
// giro pelo stream 'roleta' (DA-15); o aperto de Shift só controla a animação de freio.
import { BALANCE } from '@/config/balance';
import { RARIDADES, TAGS, type Raridade, type Tag } from '@/config/constants';
import { shuffle, weighted, type RandomFn } from '@/core/Rng';
import type { BuffDef, EnemyBuffDef } from '@/data/types';

export interface Pointer {
  /** Índice da fatia sob o ponteiro. */
  fatia: number;
  dono: 'jogador' | 'vilao';
  tag: Tag;
  raridade: Raridade;
}

export interface WheelResult {
  fatias: Tag[];
  /** Fatia sob o ponteiro 0 (topo) quando a roda para. */
  offset: number;
  ponteiros: Pointer[];
  /** Um por ponteiro dourado; null = nenhum buff disponível (vira Notas). */
  buffsJogador: (BuffDef | null)[];
  notasExtras: number;
  vilao: { buff: EnemyBuffDef; raridade: Raridade }[];
}

export interface SpinOptions {
  tagFoco: Tag;
  exagero: 0 | 1 | 2;
  rnd: RandomFn;
  buffs: readonly BuffDef[];
  enemyBuffs: readonly EnemyBuffDef[];
  /** Pilhas atuais do jogador (id → quantidade), para respeitar `max`. */
  pilhas: Record<string, number>;
  ponteirosJogador?: number;
  ponteirosVilao?: number;
}

export function composeWheel(tagFoco: Tag, rnd: RandomFn): Tag[] {
  const { fatiasTagFoco, fatiasOutrasTags } = BALANCE.roleta;
  const fatias: Tag[] = [];
  for (const tag of TAGS) {
    const n = tag === tagFoco ? fatiasTagFoco : fatiasOutrasTags;
    for (let i = 0; i < n; i++) fatias.push(tag);
  }
  return shuffle(rnd, fatias);
}

export function rollRarity(exagero: 0 | 1 | 2, rnd: RandomFn): Raridade {
  return weighted(rnd, BALANCE.roleta.raridadePorExagero[exagero]);
}

export function spinWheel(opts: SpinOptions): WheelResult {
  const pj = opts.ponteirosJogador ?? BALANCE.roleta.ponteirosJogador;
  const pv = opts.ponteirosVilao ?? BALANCE.roleta.ponteirosVilao;
  const total = pj + pv;
  const fatias = composeWheel(opts.tagFoco, opts.rnd);
  const n = fatias.length;
  if (n % total !== 0) throw new Error(`${total} ponteiros não dividem ${n} fatias`);

  const offset = Math.floor(opts.rnd() * n);
  const passo = n / total;
  const espacoVilao = total / pv; // ponteiros vermelhos distribuídos por igual

  const ponteiros: Pointer[] = [];
  for (let k = 0; k < total; k++) {
    const fatia = (offset + k * passo) % n;
    const dono = (k + 1) % espacoVilao === 0 ? 'vilao' : 'jogador';
    ponteiros.push({ fatia, dono, tag: fatias[fatia], raridade: rollRarity(opts.exagero, opts.rnd) });
  }

  const escolhidos = new Set<string>();
  const buffsJogador: (BuffDef | null)[] = [];
  let notasExtras = 0;
  for (const p of ponteiros.filter((x) => x.dono === 'jogador')) {
    const b = pickPlayerBuff(p, opts, escolhidos);
    if (b) {
      escolhidos.add(b.id);
      p.raridade = b.raridade; // pode ter caído de raridade no fallback
    } else {
      notasExtras += BALANCE.roleta.notasSemBuffDisponivel;
    }
    buffsJogador.push(b);
  }

  const vilao = ponteiros
    .filter((x) => x.dono === 'vilao')
    .map((p) => {
      const candidatos = opts.enemyBuffs.filter((e) => e.tag === p.tag);
      const lista = candidatos.length > 0 ? candidatos : opts.enemyBuffs;
      return { buff: lista[Math.floor(opts.rnd() * lista.length)], raridade: p.raridade };
    });

  return { fatias, offset, ponteiros, buffsJogador, notasExtras, vilao };
}

/**
 * GDD 7.1 — mesmo tag e raridade, sem repetir na mesma roleta e abaixo do `max`;
 * sem opção: uma raridade abaixo (repetindo até Comum); sem nenhuma: null (+20 Notas).
 */
function pickPlayerBuff(p: Pointer, opts: SpinOptions, escolhidos: Set<string>): BuffDef | null {
  for (let r = RARIDADES.indexOf(p.raridade); r >= 0; r--) {
    const candidatos = opts.buffs.filter(
      (b) =>
        b.tag === p.tag &&
        b.raridade === RARIDADES[r] &&
        !escolhidos.has(b.id) &&
        (opts.pilhas[b.id] ?? 0) < b.max,
    );
    if (candidatos.length > 0) return candidatos[Math.floor(opts.rnd() * candidatos.length)];
  }
  return null;
}

export interface WheelTurn {
  fromAngle: number;
  toAngle: number;
  sliceCount: number;
  deltaMs: number;
  freeSpinSpeed: number;
}

export function sliceCrossingSpeed({ fromAngle, toAngle, sliceCount, deltaMs, freeSpinSpeed }: WheelTurn): number | null {
  const sliceAngle = 360 / sliceCount;
  if (Math.floor(toAngle / sliceAngle) === Math.floor(fromAngle / sliceAngle)) return null;
  if (deltaMs <= 0) return 0;
  const degreesPerSecond = ((toAngle - fromAngle) * 1000) / deltaMs;
  return Math.min(1, degreesPerSecond / freeSpinSpeed);
}

const QUAD_EASE_OUT_START_SLOPE = 2;

export function quadBrakeDurationMs(distanceDeg: number, freeSpinSpeed: number): number {
  return (QUAD_EASE_OUT_START_SLOPE * distanceDeg * 1000) / freeSpinSpeed;
}
