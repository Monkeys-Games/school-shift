import { describe, expect, it } from 'vitest';
import { DEFAULT_BINDS, ONE_HAND_OVERRIDES, type Action } from '@/config/binds';
import { TELEMETRY_DUMP_CODE } from '@/core/Telemetry';
import {
  REBINDABLE_ACTIONS,
  assignKey,
  clearKey,
  defaultBinds,
  effectiveBinds,
  isOneHandLocked,
  nonShiftKeys,
  preferShiftKeys,
  sanitizeBinds,
} from '@/core/keyBindings';

function rebound(result: ReturnType<typeof assignKey>) {
  if (!result.ok) throw new Error(`rebind refused: ${result.reason}`);
  return result;
}

describe('assignKey (GDD 14.1 rebind)', () => {
  it('puts the new key in the chosen slot and keeps the other one', () => {
    const { binds, displaced } = rebound(assignKey(defaultBinds(), 'attack', 1, 'KeyU'));
    expect(binds.attack).toEqual(['KeyJ', 'KeyU']);
    expect(displaced).toBeNull();
  });

  it('swaps keys when the new key already belongs to another action', () => {
    const { binds, displaced } = rebound(assignKey(defaultBinds(), 'attack', 0, 'KeyK'));
    expect(binds.attack).toEqual(['KeyK']);
    expect(binds.skill).toEqual(['KeyJ']);
    expect(displaced).toBe('skill');
  });

  it('takes the key away from the other action when the slot was empty', () => {
    const { binds, displaced } = rebound(assignKey(defaultBinds(), 'attack', 1, 'KeyL'));
    expect(binds.attack).toEqual(['KeyJ', 'KeyL']);
    expect(binds.dash).toEqual(['Space']);
    expect(displaced).toBe('dash');
  });

  it('refuses to leave another action without any key', () => {
    expect(assignKey(defaultBinds(), 'attack', 1, 'KeyK')).toEqual({ ok: false, reason: 'lastKey' });
  });

  it('moves the key between the two slots of the same action', () => {
    const { binds } = rebound(assignKey(defaultBinds(), 'moveUp', 0, 'ArrowUp'));
    expect(binds.moveUp).toEqual(['ArrowUp', 'KeyW']);
  });

  it('refuses keys the game reserves', () => {
    for (const code of ['Escape', 'Backspace', 'F11', 'Tab']) expect(assignKey(defaultBinds(), 'dash', 0, code)).toEqual({ ok: false, reason: 'reserved' });
  });

  it('refuses the telemetry report key', () => {
    expect(assignKey(defaultBinds(), 'dash', 0, TELEMETRY_DUMP_CODE)).toEqual({ ok: false, reason: 'reserved' });
  });

  it('can take P from the pause, which keeps Esc', () => {
    const { binds, displaced } = rebound(assignKey(defaultBinds(), 'interact', 0, 'KeyP'));
    expect(displaced).toBe('pause');
    expect(binds.pause).toEqual(['KeyF', 'Escape']);
  });

  it('ignores the keys of the Present, which share digits with the action keys on purpose', () => {
    const { binds, displaced } = rebound(assignKey(defaultBinds(), 'interact', 0, 'Digit1'));
    expect(displaced).toBeNull();
    expect(binds.option1).toEqual(DEFAULT_BINDS.option1);
  });

  it('does not change the binds it receives', () => {
    const before = defaultBinds();
    assignKey(before, 'attack', 0, 'KeyK');
    expect(before).toEqual(DEFAULT_BINDS);
  });

  it('never leaves two gameplay actions sharing a key', () => {
    let binds = defaultBinds();
    const codes = ['KeyQ', 'KeyK', 'KeyW', 'Space', 'ShiftLeft', 'Digit2', 'KeyJ'];
    REBINDABLE_ACTIONS.forEach((action, i) => {
      const result = assignKey(binds, action, (i % 2) as 0 | 1, codes[i % codes.length]!);
      if (result.ok) binds = result.binds;
    });
    const owners = new Map<string, Action>();
    for (const action of [...REBINDABLE_ACTIONS, 'pause'] as const) {
      expect(binds[action].length).toBeGreaterThan(0);
      for (const code of binds[action]) {
        expect(owners.get(code)).toBeUndefined();
        owners.set(code, action);
      }
    }
  });
});

describe('assignKey with one-hand mode on', () => {
  it('refuses a key the one-hand layout already uses and keeps the old one', () => {
    for (const code of ['KeyQ', 'KeyE', 'KeyR', 'KeyF', 'KeyG', 'Space']) {
      expect(assignKey(defaultBinds(), 'moveUp', 0, code, true)).toEqual({ ok: false, reason: 'oneHandKey' });
    }
  });

  it('still accepts keys outside the one-hand layout', () => {
    const { binds } = rebound(assignKey(defaultBinds(), 'moveUp', 1, 'KeyI', true));
    expect(binds.moveUp).toEqual(['KeyW', 'KeyI']);
  });

  it('lets the same keys be used when the mode is off', () => {
    const { binds } = rebound(assignKey(defaultBinds(), 'moveUp', 1, 'KeyR'));
    expect(binds.moveUp).toEqual(['KeyW', 'KeyR']);
  });
});

describe('clearKey', () => {
  it('removes the key in the slot', () => {
    const result = clearKey(defaultBinds(), 'dash', 1);
    expect(result.ok && result.binds.dash).toEqual(['Space']);
  });

  it('keeps the last key of an action', () => {
    expect(clearKey(defaultBinds(), 'attack', 0)).toEqual({ ok: false, reason: 'lastKey' });
  });
});

describe('effectiveBinds (one-hand mode, GDD 14.1)', () => {
  it('keeps every action reachable when one-hand mode takes its only key', () => {
    const custom = { ...defaultBinds(), moveUp: ['KeyR'] };
    const binds = effectiveBinds(custom, true);
    expect(binds.moveUp).toEqual(['KeyW', 'ArrowUp']);
    expect(binds.skill).toEqual(['KeyR']);
    expect(custom.moveUp).toEqual(['KeyR']);
  });

  it('keeps the remaining custom keys of an action that loses only one of them', () => {
    const binds = effectiveBinds({ ...defaultBinds(), moveUp: ['KeyR', 'KeyI'] }, true);
    expect(binds.moveUp).toEqual(['KeyI']);
  });

  it('keeps the binds as they are when the mode is off', () => {
    const binds = defaultBinds();
    expect(effectiveBinds(binds, false)).toBe(binds);
  });

  it('moves every action to the left side of the keyboard', () => {
    const binds = effectiveBinds(defaultBinds(), true);
    expect(binds.timeShift).toEqual(['KeyQ']);
    expect(binds.partySwap).toEqual(['KeyE']);
    expect(binds.skill).toEqual(['KeyR']);
    expect(binds.dash).toEqual(['Space']);
    expect(binds.attack).toEqual(['KeyF']);
    expect(binds.interact).toEqual(['KeyG']);
  });

  it('frees the override keys from the actions that used them', () => {
    const custom = rebound(assignKey(defaultBinds(), 'interact', 0, 'KeyQ')).binds;
    const binds = effectiveBinds(custom, true);
    expect(binds.timeShift).toEqual(['KeyQ']);
    expect(binds.interact).toEqual(['KeyG']);
  });

  it('locks only the actions the mode overrides', () => {
    for (const action of Object.keys(ONE_HAND_OVERRIDES) as Action[]) expect(isOneHandLocked(action, true)).toBe(true);
    expect(isOneHandLocked('moveUp', true)).toBe(false);
    expect(isOneHandLocked('skill', false)).toBe(false);
  });
});

describe('sanitizeBinds', () => {
  it('falls back to the default for missing, empty or broken actions', () => {
    const binds = sanitizeBinds({ attack: ['KeyU', 3, 'KeyU'], skill: [], dash: 'Space', bogus: ['KeyZ'] });
    expect(binds.attack).toEqual(['KeyU']);
    expect(binds.skill).toEqual(DEFAULT_BINDS.skill);
    expect(binds.dash).toEqual(DEFAULT_BINDS.dash);
    expect('bogus' in binds).toBe(false);
  });

  it('drops reserved keys an old save left on a rebindable action', () => {
    const binds = sanitizeBinds({ attack: ['F9', 'KeyU'], skill: ['F9'], dash: ['Tab', 'F5'] });
    expect(binds.attack).toEqual(['KeyU']);
    expect(binds.skill).toEqual(DEFAULT_BINDS.skill);
    expect(binds.dash).toEqual(DEFAULT_BINDS.dash);
  });

  it('keeps Escape on pause, which is not rebindable', () => {
    expect(sanitizeBinds({ pause: ['KeyP', 'Escape'] }).pause).toEqual(['KeyP', 'Escape']);
  });

  it('gives a new action only the default keys an older save left free', () => {
    const binds = sanitizeBinds({ attack: ['KeyH'], skill: ['KeyK'] });
    expect(binds.attack).toEqual(['KeyH']);
    expect(binds.help).toEqual(['Slash']);
    expect(binds.guide).toEqual(DEFAULT_BINDS.guide);
  });

  it('returns the defaults for anything that is not an object', () => {
    expect(sanitizeBinds(null)).toEqual(DEFAULT_BINDS);
  });

  it('swaps the party with Right Shift or E by default', () => {
    expect(DEFAULT_BINDS.partySwap).toEqual(['ShiftRight', 'KeyE']);
  });
});

describe('Shift preference', () => {
  it('picks the Shift keys of an action for the roulette hint', () => {
    expect(preferShiftKeys(DEFAULT_BINDS.brake)).toEqual(['ShiftLeft', 'ShiftRight']);
    expect(preferShiftKeys(['Space'])).toEqual(['Space']);
  });

  it('lists only the keys that are not Shift for the Sticky Keys tip', () => {
    expect(nonShiftKeys(DEFAULT_BINDS.timeShift)).toEqual(['KeyT']);
    expect(nonShiftKeys(DEFAULT_BINDS.partySwap)).toEqual(['KeyE']);
    expect(nonShiftKeys(['ShiftRight'])).toEqual([]);
  });
});
