import type { Binds } from '@/config/binds';
import { TUTORIAL_TEXTS } from '@/data/content';
import { nonShiftKeys, preferShiftKeys } from './keyBindings';
import { keyLabel, keysLabel } from './keyNames';
import type { OnboardingHint } from './onboarding';
import { fillTemplate } from './textTemplate';
import { tr } from '@/core/i18n';

export type HintAnchor = 'left' | 'center' | 'right';

export interface HintContent {
  keys: string;
  text: string;
  anchor: HintAnchor;
}

const HINTS = TUTORIAL_TEXTS.dicas;
const STICKY_KEYS = TUTORIAL_TEXTS.teclasDeAderencia;

function firstKeys(binds: Binds, actions: readonly (keyof Binds)[]): string {
  return actions.map((action) => (binds[action][0] ? keyLabel(binds[action][0]) : '')).join('');
}

export function hintContent(hint: OnboardingHint, binds: Binds): HintContent {
  switch (hint) {
    case 'move':
      return {
        keys: firstKeys(binds, ['moveUp', 'moveLeft', 'moveDown', 'moveRight']),
        text: fillTemplate(HINTS.move, { ataque: keysLabel(binds.attack) }),
        anchor: 'center',
      };
    case 'partySwap':
      return { keys: keysLabel(binds.partySwap), text: HINTS.partySwap, anchor: 'right' };
    case 'timeShift':
      return { keys: keysLabel(binds.timeShift), text: HINTS.timeShift, anchor: 'left' };
    case 'brake':
      return { keys: keysLabel(preferShiftKeys(binds.brake)), text: HINTS.brake, anchor: 'left' };
    case 'shiftSides':
      return { keys: '', text: HINTS.shiftSides, anchor: 'center' };
  }
}

export function stickyKeysTip(binds: Binds): string {
  const swap = nonShiftKeys(binds.partySwap);
  const time = nonShiftKeys(binds.timeShift);
  const uses = [
    swap.length > 0 ? fillTemplate(STICKY_KEYS.usarTroca, { teclas: keysLabel(swap) }) : null,
    time.length > 0 ? fillTemplate(STICKY_KEYS.usarAula, { teclas: keysLabel(time) }) : null,
  ].filter((use): use is string => use !== null);
  const missing = [swap.length === 0 ? STICKY_KEYS.acaoTroca : null, time.length === 0 ? STICKY_KEYS.acaoAula : null].filter(
    (action): action is string => action !== null,
  );
  const useText = uses.length > 0 ? fillTemplate(STICKY_KEYS.usar, { usos: uses.join(` ${tr('e')} `) }) : '';
  const optionsText = missing.length > 0 ? fillTemplate(STICKY_KEYS.semTecla, { acoes: missing.join(` ${tr('e')} `) }) : '';
  const advice = [useText, optionsText].filter((part) => part !== '').join(` ${tr('e')} `);
  return `${STICKY_KEYS.abertura} ${advice.charAt(0).toUpperCase()}${advice.slice(1)}.`;
}
