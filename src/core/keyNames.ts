import { tr } from '@/core/i18n';
const FIXED_NAMES: Record<string, string> = {
  ShiftLeft: 'L-Shift',
  ShiftRight: 'R-Shift',
  Space: tr('Espaço'),
  Escape: 'Esc',
  Enter: 'Enter',
  NumpadEnter: 'Enter',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  CapsLock: 'Caps',
};

export type KeyboardLayout = ReadonlyMap<string, string>;

export type LayoutMapReader = () => Promise<KeyboardLayout>;

let layout: KeyboardLayout = new Map();

function browserLayoutReader(): LayoutMapReader | undefined {
  const navigator: object | undefined = globalThis.navigator;
  if (!navigator || !('keyboard' in navigator)) return undefined;
  const keyboard = navigator.keyboard;
  if (typeof keyboard !== 'object' || keyboard === null || !('getLayoutMap' in keyboard)) return undefined;
  const getLayoutMap = keyboard.getLayoutMap;
  if (typeof getLayoutMap !== 'function') return undefined;
  return () => getLayoutMap.call(keyboard);
}

export async function loadKeyboardLayout(read: LayoutMapReader | undefined = browserLayoutReader()): Promise<void> {
  if (!read) return;
  try {
    layout = await read();
  } catch {
    layout = new Map();
  }
}

const US_LAYOUT_NAMES: Record<string, string> = {
  Slash: '/',
  Backslash: '\\',
  Period: '.',
  Comma: ',',
  Semicolon: ';',
  Quote: "'",
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backquote: '`',
};

function fallbackName(code: string): string {
  const usName = US_LAYOUT_NAMES[code];
  if (usName) return usName;
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  return code;
}

export function keyLabel(code: string): string {
  const fixed = FIXED_NAMES[code];
  if (fixed) return fixed;
  const fromLayout = layout.get(code);
  if (fromLayout && fromLayout.trim()) return fromLayout.toUpperCase();
  return fallbackName(code);
}

export function keysLabel(codes: readonly string[], separator = ' / '): string {
  return codes.map(keyLabel).join(separator);
}
