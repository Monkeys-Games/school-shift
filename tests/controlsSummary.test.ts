import { describe, expect, it } from 'vitest';
import { titleControls } from '@/core/controlsSummary';
import { defaultBinds, effectiveBinds } from '@/core/keyBindings';

describe('titleControls', () => {
  it('describes the default keys like the original title screen', () => {
    expect(titleControls(defaultBinds())).toEqual([
      'WASD mover · Clique/J atacar · Clique dir./K habilidade · Espaço/L dash',
      'L-SHIFT / T  →  ir para a aula (precisa de Giz cheio)',
      'R-SHIFT / E / roda / 1–4  →  trocar de aluno',
      'P / Esc  →  pausa',
    ]);
  });

  it('follows the one-hand layout', () => {
    const [combat, time, swap] = titleControls(effectiveBinds(defaultBinds(), true));
    expect(combat).toBe('WASD mover · Clique/F atacar · Clique dir./R habilidade · Espaço dash');
    expect(time).toContain('Q  →');
    expect(swap.startsWith('E / roda')).toBe(true);
  });

  it('shows rebound keys and lists heroes one by one when they leave the digit row', () => {
    const binds = defaultBinds();
    binds.attack = ['KeyU'];
    binds.hero2 = ['KeyZ'];
    const [combat, , swap] = titleControls(binds);
    expect(combat).toContain('Clique/U atacar');
    expect(swap).toContain('1 Z 3 4');
  });
});
