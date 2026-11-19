import type { EnemyDef } from '@/data/types';
import { Atirador, Bombardeiro, Enxame, Estatico, Investidor, Perseguidor, Suporte } from './basic';
import { Apagador, DiretoraNula, ReiSemRosto } from './bosses';
import { Brutamontes, Metamorfo } from './elites';
import type { EnemyBehavior } from './types';

export type { EnemyBehavior } from './types';

/** Um comportamento novo por inimigo (cada instância guarda o próprio estado). */
export function behaviorFor(def: EnemyDef): EnemyBehavior {
  switch (def.comportamento) {
    case 'chaser':
      return new Perseguidor();
    case 'shooter':
      return new Atirador();
    case 'charger':
      return new Investidor();
    case 'swarm':
      return new Enxame();
    case 'support':
      return new Suporte();
    case 'bomber':
      return new Bombardeiro();
    case 'brute':
      return new Brutamontes();
    case 'shapeshifter':
      return new Metamorfo();
    case 'static':
      return new Estatico();
    case 'boss':
      return def.id === 'B1' ? new ReiSemRosto() : def.id === 'B2' ? new DiretoraNula() : new Apagador();
    default:
      return new Perseguidor();
  }
}
