import type { Binds } from '@/config/binds';
import { nonShiftKeys, preferShiftKeys } from './keyBindings';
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

const STICKY_KEYS_PREFIX = 'Muitos Shifts seguidos?';
const OPTIONS_PATH = 'Opções > Controles';

export function stickyKeysTip(binds: Binds): string {
  const swap = nonShiftKeys(binds.partySwap);
  const time = nonShiftKeys(binds.timeShift);
  const uses = [
    swap.length > 0 ? `${keysLabel(swap)} para trocar` : null,
    time.length > 0 ? `${keysLabel(time)} para a aula` : null,
  ].filter((use): use is string => use !== null);
  const missing = [swap.length === 0 ? 'trocar de aluno' : null, time.length === 0 ? 'ir para a aula' : null].filter(
    (action): action is string => action !== null,
  );
  const useText = uses.length > 0 ? `Use ${uses.join(' e ')}` : '';
  const optionsText = missing.length > 0 ? `escolha outra tecla para ${missing.join(' e ')} em ${OPTIONS_PATH}` : '';
  const advice = [useText, optionsText].filter((part) => part !== '').join(' e ');
  return `${STICKY_KEYS_PREFIX} ${advice.charAt(0).toUpperCase()}${advice.slice(1)}.`;
}
