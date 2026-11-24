// GDD 14.1 — mapa de controles. Valores são KeyboardEvent.code (nunca `key`/`keyCode`, GDD 15.4).
// Regra de ouro: nenhuma ação exige segurar Shift; toda ação em Shift tem alternativa ativa por padrão.

export const ACTIONS = [
  'moveUp',
  'moveDown',
  'moveLeft',
  'moveRight',
  'attack',
  'skill',
  'dash',
  'timeShift',
  'partySwap',
  'hero1',
  'hero2',
  'hero3',
  'hero4',
  'interact',
  'pause',
  // Presente (sala de aula)
  'option1',
  'option2',
  'option3',
  'confirm',
  'brake',
] as const;
export type Action = (typeof ACTIONS)[number];

export type Binds = Record<Action, string[]>;

export const DEFAULT_BINDS: Binds = {
  moveUp: ['KeyW', 'ArrowUp'],
  moveDown: ['KeyS', 'ArrowDown'],
  moveLeft: ['KeyA', 'ArrowLeft'],
  moveRight: ['KeyD', 'ArrowRight'],
  attack: ['KeyJ'], // + clique esquerdo (tratado na cena)
  skill: ['KeyK'], // + clique direito (Firefox: Shift+clique direito abre menu nativo → K)
  dash: ['Space', 'KeyL'],
  timeShift: ['ShiftLeft', 'KeyT'],
  partySwap: ['ShiftRight', 'KeyE'], // + roda do mouse
  hero1: ['Digit1'],
  hero2: ['Digit2'],
  hero3: ['Digit3'],
  hero4: ['Digit4'],
  interact: ['KeyF'],
  pause: ['KeyP', 'Escape'],
  option1: ['Digit1', 'Numpad1'],
  option2: ['Digit2', 'Numpad2'],
  option3: ['Digit3', 'Numpad3'],
  confirm: ['Enter', 'NumpadEnter', 'Space'],
  brake: ['ShiftLeft', 'ShiftRight', 'Space'], // "Presente: frear roleta — qualquer Shift"
};

/** Modo uma mão (GDD 14.1, acessibilidade). */
export const ONE_HAND_OVERRIDES: Partial<Binds> = {
  timeShift: ['KeyQ'],
  partySwap: ['KeyE'],
  skill: ['KeyR'],
  dash: ['Space'],
  attack: ['KeyF'],
  interact: ['KeyG'],
};

/** Ações que, ao serem disparadas por um Shift, contam para a detecção de Teclas de Aderência. */
export const SHIFT_CODES = ['ShiftLeft', 'ShiftRight'] as const;
