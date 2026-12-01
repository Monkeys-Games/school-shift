import { ACTIONS, DEFAULT_BINDS, ONE_HAND_OVERRIDES, SHIFT_CODES, type Action, type Binds } from '@/config/binds';
import { TELEMETRY_DUMP_CODE } from './Telemetry';

export const REBINDABLE_ACTIONS = [
  'moveUp',
  'moveDown',
  'moveLeft',
  'moveRight',
  'attack',
  'skill',
  'dash',
  'timeShift',
  'partySwap',
  'interact',
  'help',
  'guide',
  'collection',
] as const satisfies readonly Action[];
export type RebindableAction = (typeof REBINDABLE_ACTIONS)[number];

export const BIND_SLOTS = [0, 1] as const;
export type BindSlot = (typeof BIND_SLOTS)[number];

export const RESERVED_CODES: readonly string[] = [
  'Escape',
  'Backspace',
  'Delete',
  'Tab',
  'F5',
  TELEMETRY_DUMP_CODE,
  'F11',
  'F12',
  'ControlLeft',
  'ControlRight',
  'MetaLeft',
  'MetaRight',
  'AltLeft',
  'AltRight',
  'ContextMenu',
];

const GAMEPLAY_ACTIONS: readonly Action[] = [...REBINDABLE_ACTIONS, 'pause'];

export type RebindFailure = 'reserved' | 'lastKey' | 'oneHandLocked' | 'oneHandKey';
export type RebindResult = { ok: true; binds: Binds; displaced: Action | null } | { ok: false; reason: RebindFailure };

export function cloneBinds(binds: Binds): Binds {
  return Object.fromEntries(ACTIONS.map((action) => [action, [...binds[action]]])) as Binds;
}

export function defaultBinds(): Binds {
  return cloneBinds(DEFAULT_BINDS);
}

export function isOneHandLocked(action: Action, oneHand: boolean): boolean {
  return oneHand && ONE_HAND_OVERRIDES[action] !== undefined;
}

const ONE_HAND_CODES: readonly string[] = Object.values(ONE_HAND_OVERRIDES).flat();

export function isOneHandKey(code: string, oneHand: boolean): boolean {
  return oneHand && ONE_HAND_CODES.includes(code);
}

function withoutGaps(codes: readonly (string | undefined)[]): string[] {
  return [...new Set(codes.filter((code): code is string => !!code))];
}

function holderOf(binds: Binds, code: string, except: Action): Action | null {
  return GAMEPLAY_ACTIONS.find((action) => action !== except && binds[action].includes(code)) ?? null;
}

export function assignKey(binds: Binds, action: RebindableAction, slot: BindSlot, code: string, oneHand = false): RebindResult {
  if (RESERVED_CODES.includes(code)) return { ok: false, reason: 'reserved' };
  if (isOneHandKey(code, oneHand)) return { ok: false, reason: 'oneHandKey' };
  const next = cloneBinds(binds);
  const own: (string | undefined)[] = [...next[action]];
  const previous = own[slot];
  if (previous === code) return { ok: true, binds: next, displaced: null };

  const displaced = holderOf(next, code, action);
  if (displaced) {
    const keys: (string | undefined)[] = [...next[displaced]];
    keys[keys.indexOf(code)] = previous;
    const remaining = withoutGaps(keys);
    if (remaining.length === 0) return { ok: false, reason: 'lastKey' };
    next[displaced] = remaining;
  }

  const otherSlot = own.indexOf(code);
  if (otherSlot >= 0) own[otherSlot] = previous;
  own[slot] = code;
  next[action] = withoutGaps(own);
  return { ok: true, binds: next, displaced };
}

export function clearKey(binds: Binds, action: RebindableAction, slot: BindSlot): RebindResult {
  const keys = binds[action];
  if (keys[slot] === undefined) return { ok: true, binds: cloneBinds(binds), displaced: null };
  if (keys.length <= 1) return { ok: false, reason: 'lastKey' };
  const next = cloneBinds(binds);
  next[action] = keys.filter((_, i) => i !== slot);
  return { ok: true, binds: next, displaced: null };
}

const withoutOneHandCodes = (codes: readonly string[]) => codes.filter((code) => !ONE_HAND_CODES.includes(code));

export function effectiveBinds(binds: Binds, oneHand: boolean): Binds {
  if (!oneHand) return binds;
  const next = cloneBinds(binds);
  for (const action of GAMEPLAY_ACTIONS) {
    const kept = withoutOneHandCodes(next[action]);
    next[action] = kept.length > 0 ? kept : withoutOneHandCodes(DEFAULT_BINDS[action]);
  }
  for (const [action, codes] of Object.entries(ONE_HAND_OVERRIDES) as [Action, string[]][]) next[action] = [...codes];
  return next;
}

const isRebindable = (action: Action): action is RebindableAction => (REBINDABLE_ACTIONS as readonly Action[]).includes(action);

const withoutReservedCodes = (codes: readonly string[]) => codes.filter((code) => !RESERVED_CODES.includes(code));

export function sanitizeBinds(raw: unknown): Binds {
  const saved = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const binds = defaultBinds();
  for (const action of ACTIONS) {
    const value = saved[action];
    if (!Array.isArray(value)) continue;
    const strings = value.filter((code): code is string => typeof code === 'string');
    const codes = withoutGaps(isRebindable(action) ? withoutReservedCodes(strings) : strings);
    if (codes.length > 0) binds[action] = codes;
  }
  return withoutTakenDefaults(binds, (action) => Array.isArray(saved[action]));
}

function withoutTakenDefaults(binds: Binds, wasSaved: (action: Action) => boolean): Binds {
  const savedCodes = new Set(GAMEPLAY_ACTIONS.filter(wasSaved).flatMap((action) => binds[action]));
  for (const action of GAMEPLAY_ACTIONS) {
    if (wasSaved(action)) continue;
    const free = binds[action].filter((code) => !savedCodes.has(code));
    if (free.length > 0) binds[action] = free;
  }
  return binds;
}

const isShiftCode = (code: string) => (SHIFT_CODES as readonly string[]).includes(code);

export function preferShiftKeys(codes: readonly string[]): readonly string[] {
  const shifts = codes.filter(isShiftCode);
  return shifts.length > 0 ? shifts : codes;
}

export function nonShiftKeys(codes: readonly string[]): readonly string[] {
  return codes.filter((code) => !isShiftCode(code));
}
