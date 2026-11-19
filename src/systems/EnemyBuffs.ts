// GDD 7.4 — buffs do vilão (ponteiro vermelho). Valem para todos os inimigos até o fim do capítulo.
// Este módulo só CALCULA o efeito somado dos buffs ativos; Arena/WorldScene aplicam no mundo.
import { RARIDADES, type Raridade, type Tag } from '@/config/constants';
import type { EnemyBuffDef } from '@/data/types';

export interface EnemyBuffMods {
  /** X01 Fúria Inimiga: multiplicador de dano. */
  dano: number;
  /** X02 Elite Inspirado: multiplicador de HP só de elites. */
  hpElite: number;
  /** X03 Blindagem: escudo inicial como fração do HP. */
  escudo: number;
  /** X04 Mira Treinada: multiplicador da velocidade dos projéteis. */
  velProjetil: number;
  /** X05 Passos Rápidos: multiplicador de velocidade. */
  vel: number;
  /** X06 Emboscada: inimigos extras às costas do aluno na 1ª onda. */
  emboscada: number;
  /** X07 Regeneração: fração do HP por segundo após 3 s sem dano. */
  regen: number;
  /** X08 Juramento: ao morrer, cura aliados em 64 px por esta fração. */
  juramento: number;
  /** X09 Explosivos: raio da explosão ao morrer (0 = sem). */
  explosivos: number;
  /** X10 Maldição do Giz: redução do ganho de Giz (fração). */
  gizPenalidade: number;
  /** Tags dos buffs ativos, para a aura (contorno) dos inimigos. */
  tags: Tag[];
}

export const SEM_BUFFS: EnemyBuffMods = {
  dano: 1,
  hpElite: 1,
  escudo: 0,
  velProjetil: 1,
  vel: 1,
  emboscada: 0,
  regen: 0,
  juramento: 0,
  explosivos: 0,
  gizPenalidade: 0,
  tags: [],
};

export function computeEnemyMods(ativos: readonly { id: string; raridade: Raridade }[], catalogo: readonly EnemyBuffDef[]): EnemyBuffMods {
  const m: EnemyBuffMods = { ...SEM_BUFFS, tags: [] };
  for (const { id, raridade } of ativos) {
    const def = catalogo.find((d) => d.id === id);
    if (!def) continue;
    const v = def.valores[RARIDADES.indexOf(raridade)];
    if (!m.tags.includes(def.tag)) m.tags.push(def.tag);
    switch (id) {
      case 'X01':
        m.dano += v / 100;
        break;
      case 'X02':
        m.hpElite += v / 100;
        break;
      case 'X03':
        m.escudo += v / 100;
        break;
      case 'X04':
        m.velProjetil += v / 100;
        break;
      case 'X05':
        m.vel += v / 100;
        break;
      case 'X06':
        m.emboscada += v;
        break;
      case 'X07':
        m.regen += v / 100;
        break;
      case 'X08':
        m.juramento += v / 100;
        break;
      case 'X09':
        m.explosivos = Math.max(m.explosivos, v); // raios não somam: vale o maior
        break;
      case 'X10':
        m.gizPenalidade = Math.min(0.9, m.gizPenalidade + v / 100);
        break;
    }
  }
  return m;
}
