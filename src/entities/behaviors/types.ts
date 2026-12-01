import type Phaser from 'phaser';
import type { Arena } from '@/combat/Arena';
import type { Enemy } from '../Enemy';

/**
 * Comportamento de um inimigo (GDD 6.2/6.3). Todo ataque precisa de telégrafo ≥ 0,4 s (GDD 6.1):
 * use `arena.telegraph*` antes de causar dano.
 */
export interface EnemyBehavior {
  update(e: Enemy, arena: Arena, now: number, dt: number): void;
  /** Ajusta o dano recebido (armadura frontal, lado que brilha…). `origem` = de onde veio o golpe. */
  modDano?(e: Enemy, dano: number, origem: Phaser.Math.Vector2 | undefined, now: number): number;
  onDeath?(e: Enemy, arena: Arena): void;
  onDestroy?(e: Enemy): void;
  /** Marcadores de fase na barra de vida (chefes). */
  marcas?: number[];
  objective?(): string | undefined;
}
