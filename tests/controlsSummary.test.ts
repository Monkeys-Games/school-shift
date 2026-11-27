import { describe, expect, it } from 'vitest';
import { titleControls } from '@/core/controlsSummary';
import { defaultBinds, effectiveBinds } from '@/core/keyBindings';

describe('titleControls', () => {
  it('describes the default keys like the original title screen', () => {
    expect(titleControls(defaultBinds())).toEqual([
      'WASD mover · Clique/J atacar · Clique dir./K habilidade · Espaço/L dash',
      'L-SHIFT / T  →  ir para a aula (precisa de Giz cheio)',
      'R-SHIFT / E  →  trocar de aluno',
      'P / Esc  →  pausa',
    ]);
  });

  it('follows the one-hand layout', () => {
    const [combat, time, swap] = titleControls(effectiveBinds(defaultBinds(), true));
    expect(combat).toBe('WASD mover · Clique/F atacar · Clique dir./R habilidade · Espaço dash');
    expect(time).toContain('Q  →');
    expect(swap).toBe('E  →  trocar de aluno');
  });

  it('shows rebound keys, including an extra key for the party swap', () => {
    const binds = defaultBinds();
    binds.attack = ['KeyU'];
    binds.partySwap = ['ShiftRight', 'KeyZ'];
    const [combat, , swap] = titleControls(binds);
    expect(combat).toContain('Clique/U atacar');
    expect(swap).toBe('R-SHIFT / Z  →  trocar de aluno');
  });
});
