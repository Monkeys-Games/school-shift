import { afterEach, describe, expect, it } from 'vitest';
import { keyLabel, keysLabel, loadKeyboardLayout } from '@/core/keyNames';

describe('keyLabel', () => {
  afterEach(() => loadKeyboardLayout(async () => new Map()));

  it('names the keys without a layout', () => {
    expect(keysLabel(['KeyW', 'ArrowUp'])).toBe('W / ↑');
    expect(keyLabel('Digit3')).toBe('3');
    expect(keyLabel('ShiftLeft')).toBe('L-Shift');
    expect(keyLabel('Numpad2')).toBe('Num 2');
  });

  it('names punctuation keys by the US layout when the browser gives no layout', () => {
    expect(keyLabel('Slash')).toBe('/');
    expect(keyLabel('Backslash')).toBe('\\');
  });

  it('uses the player keyboard layout when the browser provides one', async () => {
    await loadKeyboardLayout(async () => new Map([['KeyQ', 'a'], ['Semicolon', 'ç']]));
    expect(keyLabel('KeyQ')).toBe('A');
    expect(keyLabel('Semicolon')).toBe('Ç');
    expect(keyLabel('ShiftRight')).toBe('R-Shift');
  });

  it('keeps the fallback names when reading the layout fails', async () => {
    await loadKeyboardLayout(async () => {
      throw new Error('blocked');
    });
    expect(keyLabel('KeyQ')).toBe('Q');
  });
});
