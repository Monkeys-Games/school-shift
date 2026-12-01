import { describe, expect, it } from 'vitest';
import { keyboardLockOf, syncEscapeLock, type KeyboardLock } from '@/ui/fullscreenEscape';

function fakeKeyboard(): KeyboardLock & { locked: string[] | null } {
  const keyboard = {
    locked: null as string[] | null,
    lock(codes: string[]) {
      keyboard.locked = codes;
      return Promise.resolve();
    },
    unlock() {
      keyboard.locked = null;
    },
  };
  return keyboard;
}

describe('syncEscapeLock', () => {
  it('keeps Escape for the game while in fullscreen', () => {
    const keyboard = fakeKeyboard();
    syncEscapeLock(true, keyboard);
    expect(keyboard.locked).toEqual(['Escape']);
  });

  it('gives Escape back to the browser after leaving fullscreen', () => {
    const keyboard = fakeKeyboard();
    syncEscapeLock(true, keyboard);
    syncEscapeLock(false, keyboard);
    expect(keyboard.locked).toBeNull();
  });

  it('ignores a refused lock', async () => {
    const keyboard: KeyboardLock = { lock: () => Promise.reject(new Error('denied')), unlock: () => undefined };
    expect(() => syncEscapeLock(true, keyboard)).not.toThrow();
    await Promise.resolve();
  });

  it('does nothing in browsers without keyboard lock', () => {
    expect(() => syncEscapeLock(true, undefined)).not.toThrow();
  });
});

describe('keyboardLockOf', () => {
  it('finds no lock when the browser lacks the API', () => {
    expect(keyboardLockOf({} as Navigator)).toBeUndefined();
  });

  it('finds the browser keyboard lock', () => {
    const keyboard = fakeKeyboard();
    expect(keyboardLockOf({ keyboard } as unknown as Navigator)).toBe(keyboard);
  });
});
