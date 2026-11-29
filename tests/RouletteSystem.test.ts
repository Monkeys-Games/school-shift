import { describe, expect, it } from 'vitest';
import buffs from '@/data/buffs.json';
import enemyBuffs from '@/data/enemyBuffs.json';
import { BALANCE } from '@/config/balance';
import { Rng } from '@/core/Rng';
import type { BuffDef, EnemyBuffDef } from '@/data/types';
import { composeWheel, quadBrakeDurationMs, sliceCrossingSpeed, spinWheel } from '@/systems/RouletteSystem';

const BUFFS = buffs as BuffDef[];
const ENEMY = enemyBuffs as EnemyBuffDef[];

describe('RouletteSystem (GDD 7.1)', () => {
  it('12 fatias: 4 da tag foco + 2 de cada outra', () => {
    const fatias = composeWheel('caos', new Rng('A').stream('r'));
    expect(fatias).toHaveLength(12);
    expect(fatias.filter((t) => t === 'caos')).toHaveLength(4);
    expect(fatias.filter((t) => t === 'bravura')).toHaveLength(2);
  });

  it('pesos de raridade somam 100 em cada nível de Exagero', () => {
    for (const col of BALANCE.roleta.raridadePorExagero) {
      expect(Object.values(col).reduce((a, b) => a + b, 0)).toBe(100);
    }
  });

  it('3 dourados + 1 vermelho a 90°, sem buff repetido', () => {
    for (let i = 0; i < 200; i++) {
      const r = spinWheel({ tagFoco: 'bravura', exagero: 2, rnd: new Rng(`S${i}`).stream('roleta'), buffs: BUFFS, enemyBuffs: ENEMY, pilhas: {} });
      expect(r.ponteiros.map((p) => p.dono)).toEqual(['jogador', 'jogador', 'jogador', 'vilao']);
      expect(r.ponteiros.map((p) => (p.fatia - r.offset + 12) % 12)).toEqual([0, 3, 6, 9]);
      const ids = r.buffsJogador.filter((b) => b).map((b) => b!.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const p of r.ponteiros.filter((x) => x.dono === 'jogador')) expect(p.tag).toBe(r.fatias[p.fatia]);
    }
  });

  it('Paradoxo: 6 ponteiros a 60° (4 dourados, 2 vermelhos)', () => {
    const r = spinWheel({ tagFoco: 'caos', exagero: 0, rnd: new Rng('P').stream('roleta'), buffs: BUFFS, enemyBuffs: ENEMY, pilhas: {}, ponteirosJogador: 4, ponteirosVilao: 2 });
    expect(r.ponteiros.filter((p) => p.dono === 'vilao')).toHaveLength(2);
    expect(r.buffsJogador).toHaveLength(4);
  });

  it('buff no limite é trocado; sem nenhum disponível vira +20 Notas', () => {
    const cheio = Object.fromEntries(BUFFS.map((b) => [b.id, b.max]));
    const r = spinWheel({ tagFoco: 'engenho', exagero: 0, rnd: new Rng('F').stream('roleta'), buffs: BUFFS, enemyBuffs: ENEMY, pilhas: cheio });
    expect(r.buffsJogador.every((b) => b === null)).toBe(true);
    expect(r.notasExtras).toBe(60);
  });

  it('mesma seed → mesmo resultado (DA-15)', () => {
    const run = () => spinWheel({ tagFoco: 'astucia', exagero: 1, rnd: new Rng('7F3K29').stream('roleta'), buffs: BUFFS, enemyBuffs: ENEMY, pilhas: {} });
    expect(run()).toEqual(run());
  });
});

describe('roulette ratchet ticks', () => {
  const turn = { sliceCount: 12, deltaMs: 1000 / 60, freeSpinSpeed: 600 };

  it('stays silent while the pointer is still over the same slice', () => {
    expect(sliceCrossingSpeed({ ...turn, fromAngle: 2, toAngle: 12 })).toBeNull();
  });

  it('ticks at full speed when a slice passes during the free spin', () => {
    expect(sliceCrossingSpeed({ ...turn, fromAngle: 25, toAngle: 35 })).toBe(1);
  });

  it('reports a slower tick as the brake slows the wheel down', () => {
    expect(sliceCrossingSpeed({ ...turn, fromAngle: 59, toAngle: 61 })).toBeCloseTo(0.2);
  });

  it('never ticks on a wheel without slices', () => {
    expect(sliceCrossingSpeed({ ...turn, sliceCount: 0, fromAngle: 0, toAngle: 90 })).toBeNull();
  });
});

describe('roulette brake', () => {
  it('starts braking at the free spin speed so the ratchet never speeds up', () => {
    const quadEaseOut = (progress: number) => progress * (2 - progress);
    const distance = 540;
    const firstFrameMs = 1000 / 60;
    const turned = distance * quadEaseOut(firstFrameMs / quadBrakeDurationMs(distance, 600));
    expect((turned * 1000) / firstFrameMs).toBeCloseTo(600, -1);
  });

  it('takes longer when the wheel has more to turn', () => {
    expect(quadBrakeDurationMs(720, 600)).toBeGreaterThan(quadBrakeDurationMs(360, 600));
  });
});
