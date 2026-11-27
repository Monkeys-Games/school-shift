import { describe, expect, it } from 'vitest';
import { DEFAULT_BINDS } from '@/config/binds';
import { effectiveBinds } from '@/core/keyBindings';
import { OnboardingGuide } from '@/core/onboarding';
import { hintContent, stickyKeysTip } from '@/core/onboardingHints';
import { recordingBus } from './helpers';

function guide(opts: { enabled?: boolean; learned?: string[]; gizFull?: boolean } = {}) {
  const { bus, log } = recordingBus();
  const state = { enabled: opts.enabled ?? true, learned: opts.learned ?? [], gizFull: opts.gizFull ?? false, saves: 0 };
  new OnboardingGuide(bus, {
    enabled: () => state.enabled,
    learned: () => state.learned,
    persist: () => state.saves++,
    gizFull: () => state.gizFull,
  });
  const hints = () => log.filter((entry) => entry.event === 'onboarding:hint').map((entry) => (entry.payload as { hint: string }).hint);
  const learned = () => log.filter((entry) => entry.event === 'onboarding:learned').map((entry) => (entry.payload as { hint: string }).hint);
  return { bus, state, hints, learned };
}

describe('OnboardingGuide (GDD 14.3)', () => {
  it('teaches moving and attacking when a room starts, until the first hit', () => {
    const { bus, hints, state } = guide();
    bus.emit('room:enter', { sala: 1 });
    bus.emit('player:hit', { alvo: null, dano: 5, crit: false, x: 0, y: 0 });
    bus.emit('room:enter', { sala: 2 });
    expect(hints()).toEqual(['move']);
    expect(state.learned).toEqual(['move']);
    expect(state.saves).toBe(1);
  });

  it('asks for the Right Shift after the first kill and stops once the player swaps', () => {
    const { bus, hints, learned } = guide({ learned: ['move'] });
    bus.emit('enemy:killed', { enemyId: 'E01', elite: false });
    bus.emit('party:swapIn', { heroId: 'livia', perfect: false, forced: false });
    bus.emit('enemy:killed', { enemyId: 'E01', elite: false });
    expect(hints()).toEqual(['partySwap']);
    expect(learned()).toEqual(['partySwap']);
  });

  it('does not count a forced swap as learning the Right Shift', () => {
    const { bus, state } = guide();
    bus.emit('party:swapIn', { heroId: 'duda', perfect: false, forced: true });
    expect(state.learned).toEqual([]);
  });

  it('points to the Left Shift when the room is cleared with the chalk full', () => {
    const { bus, hints } = guide({ learned: ['move', 'partySwap'], gizFull: true });
    bus.emit('room:cleared', { sala: 1, semDano: true });
    expect(hints()).toEqual(['timeShift']);
  });

  it('waits for the room to be cleared before pointing to the Left Shift when the chalk fills mid-fight', () => {
    const { bus, hints, state } = guide({ learned: ['move', 'partySwap'] });
    bus.emit('room:enter', { sala: 1 });
    state.gizFull = true;
    bus.emit('giz:changed', { valor: 100, desperdicio: 0 });
    bus.emit('giz:changed', { valor: 100, desperdicio: 10 });
    expect(hints()).toEqual([]);
    bus.emit('room:cleared', { sala: 1, semDano: false });
    expect(hints()).toEqual(['timeShift']);
  });

  it('points to the Left Shift when the chalk fills after the room is already clear', () => {
    const { bus, hints, state } = guide({ learned: ['move', 'partySwap'] });
    bus.emit('room:enter', { sala: 1 });
    bus.emit('room:cleared', { sala: 1, semDano: false });
    state.gizFull = true;
    bus.emit('giz:changed', { valor: 100, desperdicio: 0 });
    expect(hints()).toEqual(['timeShift']);
  });

  it('learns the Left Shift only from a voluntary trip to the Present', () => {
    const { bus, state } = guide();
    bus.emit('time:presentEnter', { motivo: 'sinal' });
    expect(state.learned).toEqual([]);
    bus.emit('time:presentEnter', { motivo: 'voluntario' });
    expect(state.learned).toEqual(['timeShift']);
  });

  it('teaches the roulette brake and learns it from a Shift while the wheel spins', () => {
    const { bus, hints, state } = guide();
    bus.emit('input:brake');
    bus.emit('roulette:spinStart');
    bus.emit('input:brake');
    expect(hints()).toEqual(['brake']);
    expect(state.learned).toEqual(['brake']);
  });

  it('reminds which Shift is which once per room when the player swaps instead of going to class', () => {
    const { bus, hints } = guide({ learned: ['move', 'partySwap', 'timeShift'], gizFull: true });
    bus.emit('room:enter', { sala: 1 });
    bus.emit('room:cleared', { sala: 1, semDano: false });
    bus.emit('party:swapIn', { heroId: 'kenji', perfect: false, forced: false });
    bus.emit('party:swapDenied', { reason: 'cooldown' });
    expect(hints()).toEqual(['shiftSides']);
  });

  it('does not remind during combat', () => {
    const { bus, hints } = guide({ learned: ['move', 'partySwap'], gizFull: true });
    bus.emit('room:enter', { sala: 1 });
    bus.emit('party:swapIn', { heroId: 'kenji', perfect: false, forced: false });
    expect(hints()).toEqual([]);
  });

  it('shows nothing when the player turns the hints off, but still remembers what was learned', () => {
    const { bus, hints, state } = guide({ enabled: false, gizFull: true });
    bus.emit('room:enter', { sala: 1 });
    bus.emit('room:cleared', { sala: 1, semDano: true });
    bus.emit('party:swapIn', { heroId: 'kenji', perfect: false, forced: false });
    expect(hints()).toEqual([]);
    expect(state.learned).toEqual(['partySwap']);
  });
});

describe('hintContent', () => {
  it('shows the keys the player is actually using', () => {
    expect(hintContent('move', DEFAULT_BINDS)).toEqual({ keys: 'WASD', text: 'move · clique ou J ataca', anchor: 'center' });
    expect(hintContent('partySwap', DEFAULT_BINDS).keys).toBe('R-Shift / E');
    expect(hintContent('timeShift', DEFAULT_BINDS)).toMatchObject({ keys: 'L-Shift / T', anchor: 'left' });
    expect(hintContent('brake', DEFAULT_BINDS).keys).toBe('L-Shift / R-Shift');
  });

  it('follows the one-hand mode', () => {
    const oneHand = effectiveBinds(DEFAULT_BINDS, true);
    expect(hintContent('timeShift', oneHand).keys).toBe('Q');
    expect(hintContent('move', oneHand).text).toBe('move · clique ou F ataca');
  });

  it('puts the time hint on the left and the party hint on the right, like the keyboard', () => {
    expect(hintContent('timeShift', DEFAULT_BINDS).anchor).toBe('left');
    expect(hintContent('partySwap', DEFAULT_BINDS).anchor).toBe('right');
  });
});

describe('stickyKeysTip', () => {
  it('suggests the keys that are not Shift by default', () => {
    expect(stickyKeysTip(DEFAULT_BINDS)).toBe('Muitos Shifts seguidos? Use E para trocar e T para a aula.');
  });

  it('points to the options to pick a party swap key when only Right Shift swaps', () => {
    expect(stickyKeysTip({ ...DEFAULT_BINDS, partySwap: ['ShiftRight'] })).toBe(
      'Muitos Shifts seguidos? Use T para a aula e escolha outra tecla para trocar de aluno em Opções > Controles.',
    );
  });

  it('suggests the extra keys when the player has them', () => {
    expect(stickyKeysTip({ ...DEFAULT_BINDS, partySwap: ['ShiftRight', 'KeyZ'] })).toBe('Muitos Shifts seguidos? Use Z para trocar e T para a aula.');
  });

  it('suggests the one-hand keys', () => {
    expect(stickyKeysTip(effectiveBinds(DEFAULT_BINDS, true))).toBe('Muitos Shifts seguidos? Use E para trocar e Q para a aula.');
  });

  it('points to the options for every action that only has Shift', () => {
    expect(stickyKeysTip({ ...DEFAULT_BINDS, partySwap: ['ShiftRight'], timeShift: ['ShiftLeft'] })).toBe(
      'Muitos Shifts seguidos? Escolha outra tecla para trocar de aluno e ir para a aula em Opções > Controles.',
    );
  });
});
