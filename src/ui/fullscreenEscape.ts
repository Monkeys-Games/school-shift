export interface KeyboardLock {
  lock(codes: string[]): Promise<void>;
  unlock(): void;
}

const LOCKED_CODES = ['Escape'];

export function keyboardLockOf(nav: Navigator): KeyboardLock | undefined {
  const candidate = (nav as Navigator & { keyboard?: Partial<KeyboardLock> }).keyboard;
  if (typeof candidate?.lock !== 'function' || typeof candidate.unlock !== 'function') return undefined;
  return candidate as KeyboardLock;
}

export function syncEscapeLock(fullscreen: boolean, keyboard: KeyboardLock | undefined): void {
  if (!keyboard) return;
  if (!fullscreen) return keyboard.unlock();
  keyboard.lock(LOCKED_CODES).catch(() => undefined);
}

export function keepEscapeInFullscreen(doc: Document, nav: Navigator): void {
  const keyboard = keyboardLockOf(nav);
  if (!keyboard) return;
  doc.addEventListener('fullscreenchange', () => syncEscapeLock(doc.fullscreenElement !== null, keyboard));
}
