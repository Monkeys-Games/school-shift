import { describe, expect, it } from 'vitest';
import { CONTROL_CONTEXTS, controlRows, controlsPlacement, hiddenPanelLabel, optionKeysLabel, topContext } from '@/core/controlsPanel';
import { SIDE_COLUMN_WIDTH } from '@/core/hudLayout';
import { assignKey, defaultBinds, effectiveBinds } from '@/core/keyBindings';

const labels = (rows: { label: string }[]) => rows.map((row) => row.label);
const keysOf = (rows: { keys: string; label: string }[], label: string) => rows.find((row) => row.label === label)?.keys;

describe('controlRows', () => {
  it('lists the fight controls with both keys and the mouse in a combat room', () => {
    const rows = controlRows('combat', defaultBinds());
    expect(labels(rows)).toEqual(['Mover', 'Atacar', 'Habilidade', 'Dash', 'Trocar aluno', 'Voltar à aula', 'Pausa', 'Guia da tela', 'Coleção de cartas', 'Ocultar']);
    expect(keysOf(rows, 'Mover')).toBe('WASD, ↑←↓→');
    expect(keysOf(rows, 'Atacar')).toBe('J, clique');
    expect(keysOf(rows, 'Habilidade')).toBe('K, clique dir.');
    expect(keysOf(rows, 'Voltar à aula')).toBe('L-Shift, T');
    expect(keysOf(rows, 'Ocultar')).toBe('H, /');
  });

  it('names the option keys for as many choices as the board shows', () => {
    expect(optionKeysLabel(defaultBinds(), 3)).toBe('1-3');
    expect(optionKeysLabel(defaultBinds(), 2)).toBe('1-2');
  });

  it('leaves out what the screen already writes down', () => {
    for (const context of ['era', 'story', 'roulette', 'cards', 'recompose', 'map', 'mapPanel', 'options'] as const) {
      expect(labels(controlRows(context, defaultBinds())).filter((label) => !['Guia da tela', 'Coleção de cartas', 'Ocultar'].includes(label))).toEqual([]);
    }
    expect(labels(controlRows('pause', defaultBinds()))).toEqual(['Escolher', 'Confirmar', 'Guia da tela', 'Coleção de cartas', 'Ocultar']);
  });

  it('lists every fight control in the boss arena except going back to class', () => {
    expect(labels(controlRows('boss', defaultBinds()))).toEqual(['Mover', 'Atacar', 'Habilidade', 'Dash', 'Trocar aluno', 'Pausa', 'Guia da tela', 'Coleção de cartas', 'Ocultar']);
  });

  it('starts every title and action with a capital letter', () => {
    for (const context of CONTROL_CONTEXTS) {
      for (const row of controlRows(context, defaultBinds())) expect(row.label[0]).toBe(row.label[0].toUpperCase());
    }
  });

  it('offers the guide key only where the screen has a guide', () => {
    expect(labels(controlRows('recompose', defaultBinds()))).not.toContain('Guia da tela');
    expect(labels(controlRows('map', defaultBinds()))).toContain('Guia da tela');
  });

  it('offers the card collection key in every screen of a class but not in the options', () => {
    expect(keysOf(controlRows('map', defaultBinds()), 'Coleção de cartas')).toBe('C, B');
    expect(labels(controlRows('cards', defaultBinds()))).toContain('Coleção de cartas');
    expect(labels(controlRows('options', defaultBinds()))).not.toContain('Coleção de cartas');
  });

  it('always ends with the key that hides the window', () => {
    for (const context of CONTROL_CONTEXTS) expect(controlRows(context, defaultBinds()).at(-1)?.label).toBe('Ocultar');
  });

  it('follows the keys the player rebinds', () => {
    const result = assignKey(defaultBinds(), 'attack', 0, 'KeyU');
    if (!result.ok) throw new Error('rebind failed');
    expect(keysOf(controlRows('combat', result.binds), 'Atacar')).toBe('U, clique');
  });

  it('shows the one-hand layout when that mode is on', () => {
    const rows = controlRows('combat', effectiveBinds(defaultBinds(), true));
    expect(keysOf(rows, 'Voltar à aula')).toBe('Q');
    expect(keysOf(rows, 'Guia da tela')).toBe('I');
  });
});

describe('hiddenPanelLabel', () => {
  it('tells which key brings the window back', () => {
    expect(hiddenPanelLabel(defaultBinds())).toBe('H · Controles');
  });
});

describe('topContext', () => {
  it('picks the first screen that has controls, from the top down', () => {
    expect(topContext([null, 'pause', 'combat'])).toBe('pause');
    expect(topContext([null, null])).toBeNull();
  });
});

describe('controlsPlacement', () => {
  const arena = { left: 0, top: -48, right: 480, bottom: 272 };
  const screenHeight = 270;

  it('keeps the window left of the arena on every screen', () => {
    for (const context of CONTROL_CONTEXTS) {
      const place = controlsPlacement(context, arena, screenHeight);
      expect(place.x + place.width).toBeLessThanOrEqual(arena.left);
      expect(place.x).toBeGreaterThanOrEqual(arena.left - SIDE_COLUMN_WIDTH);
    }
  });

  it('sits at the foot of the left HUD column during a fight', () => {
    const place = controlsPlacement('combat', arena, screenHeight);
    expect(place.bottom).toBe(arena.bottom);
    expect(place.span).toEqual({ top: arena.top - 8, bottom: arena.bottom + 32 });
  });

  it('sits beside the board on the classroom and map screens', () => {
    const place = controlsPlacement('map', arena, screenHeight);
    expect(place.bottom).toBeLessThanOrEqual(screenHeight);
    expect(place.span).toEqual({ top: 0, bottom: screenHeight });
  });
});
