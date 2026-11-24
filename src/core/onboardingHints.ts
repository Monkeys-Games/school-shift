import type { Binds } from '@/config/binds';
import { preferShiftKeys } from './keyBindings';
import { keyLabel, keysLabel } from './keyNames';
import type { OnboardingHint } from './onboarding';

export type HintAnchor = 'left' | 'center' | 'right';

export interface HintContent {
  keys: string;
  text: string;
  anchor: HintAnchor;
}

function firstKeys(binds: Binds, actions: readonly (keyof Binds)[]): string {
  return actions.map((action) => (binds[action][0] ? keyLabel(binds[action][0]) : '')).join('');
}

export function hintContent(hint: OnboardingHint, binds: Binds): HintContent {
  switch (hint) {
    case 'move':
      return { keys: firstKeys(binds, ['moveUp', 'moveLeft', 'moveDown', 'moveRight']), text: `move · clique ou ${keysLabel(binds.attack)} ataca`, anchor: 'center' };
    case 'partySwap':
      return { keys: keysLabel(binds.partySwap), text: 'troca de aluno, e quem entra já ataca!', anchor: 'right' };
    case 'timeShift':
      return { keys: keysLabel(binds.timeShift), text: 'Giz cheio! Volte para a aula.', anchor: 'left' };
    case 'brake':
      return { keys: keysLabel(preferShiftKeys(binds.brake)), text: 'freia a roleta', anchor: 'left' };
    case 'shiftSides':
      return { keys: '', text: 'Esquerda = tempo · Direita = turma', anchor: 'center' };
  }
}
