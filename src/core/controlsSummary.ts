import type { Binds } from '@/config/binds';
import { keyLabel, keysLabel } from './keyNames';

const MOVE_ACTIONS = ['moveUp', 'moveLeft', 'moveDown', 'moveRight'] as const;

function firstLabels(binds: Binds, actions: readonly (keyof Binds)[], separator: string): string {
  return actions
    .map((action) => binds[action][0])
    .filter((code): code is string => !!code)
    .map(keyLabel)
    .join(separator);
}

export function titleControls(binds: Binds): string[] {
  return [
    `${firstLabels(binds, MOVE_ACTIONS, '')} mover · Clique/${keysLabel(binds.attack, '/')} atacar · Clique dir./${keysLabel(binds.skill, '/')} habilidade · ${keysLabel(binds.dash, '/')} dash`,
    `${keysLabel(binds.timeShift).toUpperCase()}  →  ir para a aula (precisa de Giz cheio)`,
    `${keysLabel(binds.partySwap).toUpperCase()}  →  trocar de aluno`,
    `${keysLabel(binds.pause)}  →  pausa`,
  ];
}
