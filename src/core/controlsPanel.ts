import type { Action, Binds } from '@/config/binds';
import { TUTORIAL_TEXTS } from '@/data/content';
import type { ControlLabel, GuideId } from '@/data/types';
import type { ContentSpan } from './displayLayout';
import { FRAME_BORDER, framedSpan, hudRegions, type ArenaBox } from './hudLayout';
import { preferShiftKeys } from './keyBindings';
import { keyLabel } from './keyNames';

export const CONTROL_CONTEXTS = ['options', 'era', 'story', 'roulette', 'cards', 'recompose', 'map', 'mapPanel', 'combat', 'boss', 'pause'] as const;
export type ControlContext = (typeof CONTROL_CONTEXTS)[number];

type Pointer = 'click' | 'rightClick';

type KeySource =
  | { kind: 'single'; action: Action }
  | { kind: 'shiftFirst'; action: Action }
  | { kind: 'group'; actions: readonly Action[] }
  | { kind: 'range'; actions: readonly Action[] };

interface ControlSpec {
  keys: KeySource;
  pointer?: Pointer;
  label: ControlLabel;
}

export interface ControlRow {
  keys: string;
  label: string;
}

const TEXTS = TUTORIAL_TEXTS.controles;
const KEY_SEPARATOR = ', ';
const MAX_KEYS_SHOWN = 2;
const SLOTS = [0, 1] as const;
const COMPACT_GROUP_SIZE = 4;

const single = (action: Action): KeySource => ({ kind: 'single', action });
const MOVE_KEYS: KeySource = { kind: 'group', actions: ['moveUp', 'moveLeft', 'moveDown', 'moveRight'] };
const UP_DOWN_KEYS: KeySource = { kind: 'group', actions: ['moveUp', 'moveDown'] };

const NAVIGATE: ControlSpec = { keys: UP_DOWN_KEYS, label: 'escolher' };
const CONFIRM: ControlSpec = { keys: single('confirm'), pointer: 'click', label: 'confirmar' };
const MOVE: ControlSpec = { keys: MOVE_KEYS, label: 'mover' };
const ATTACK: ControlSpec = { keys: single('attack'), pointer: 'click', label: 'atacar' };
const SKILL: ControlSpec = { keys: single('skill'), pointer: 'rightClick', label: 'habilidade' };
const DASH: ControlSpec = { keys: single('dash'), label: 'dash' };
const SWAP: ControlSpec = { keys: single('partySwap'), label: 'trocar' };
const TIME_SHIFT: ControlSpec = { keys: single('timeShift'), label: 'aula' };
const PAUSE: ControlSpec = { keys: single('pause'), label: 'pausa' };

const CONTEXT_CONTROLS: Record<ControlContext, readonly ControlSpec[]> = {
  options: [],
  era: [],
  story: [],
  roulette: [],
  cards: [],
  recompose: [],
  map: [],
  mapPanel: [],
  combat: [MOVE, ATTACK, SKILL, DASH, SWAP, TIME_SHIFT, PAUSE],
  boss: [MOVE, ATTACK, SKILL, DASH, SWAP, PAUSE],
  pause: [NAVIGATE, CONFIRM],
};

export const CONTEXT_GUIDES: Record<ControlContext, readonly GuideId[]> = {
  options: [],
  era: ['aula'],
  story: ['aula'],
  roulette: ['roleta'],
  cards: ['cartas'],
  recompose: [],
  map: ['mapa'],
  mapPanel: ['mapa'],
  combat: ['salas', 'buffs'],
  boss: ['chefe', 'buffs'],
  pause: ['salas', 'buffs'],
};

const COLLECTION_CONTEXTS: readonly ControlContext[] = ['era', 'story', 'roulette', 'cards', 'recompose', 'map', 'mapPanel', 'combat', 'boss', 'pause'];

function distinctLabels(codes: readonly string[]): string[] {
  return [...new Set(codes.map(keyLabel))].slice(0, MAX_KEYS_SHOWN);
}

function groupLabel(binds: Binds, actions: readonly Action[]): string {
  const slots = SLOTS.map((slot) => actions.map((action) => binds[action][slot]))
    .filter((codes): codes is string[] => codes.every((code) => code !== undefined))
    .map((codes) => codes.map(keyLabel))
    .map((labels) => labels.join(labels.length >= COMPACT_GROUP_SIZE && labels.every((label) => label.length === 1) ? '' : '/'));
  return [...new Set(slots)].join(KEY_SEPARATOR);
}

function rangeLabel(binds: Binds, actions: readonly Action[]): string {
  const first = binds[actions[0]][0];
  const last = binds[actions[actions.length - 1]][0];
  if (!first || !last) return '';
  return `${keyLabel(first)}-${keyLabel(last)}`;
}

const OPTION_ACTIONS = ['option1', 'option2', 'option3'] as const satisfies readonly Action[];

export function optionKeysLabel(binds: Binds, count: number): string {
  return rangeLabel(binds, OPTION_ACTIONS.slice(0, Math.max(1, Math.min(count, OPTION_ACTIONS.length))));
}

export function keySourceLabel(source: KeySource, binds: Binds): string {
  switch (source.kind) {
    case 'single':
      return distinctLabels(binds[source.action]).join(KEY_SEPARATOR);
    case 'shiftFirst':
      return distinctLabels(preferShiftKeys(binds[source.action])).join(KEY_SEPARATOR);
    case 'group':
      return groupLabel(binds, source.actions);
    case 'range':
      return rangeLabel(binds, source.actions);
  }
}

const POINTER_TEXT: Record<Pointer, string> = { click: TEXTS.clique, rightClick: TEXTS.cliqueDireito };

function row(spec: ControlSpec, binds: Binds): ControlRow {
  const keys = keySourceLabel(spec.keys, binds);
  const withPointer = spec.pointer ? [keys, POINTER_TEXT[spec.pointer]].filter((part) => part !== '').join(KEY_SEPARATOR) : keys;
  return { keys: withPointer, label: TEXTS.acoes[spec.label] };
}

export function controlRows(context: ControlContext, binds: Binds): ControlRow[] {
  const rows = CONTEXT_CONTROLS[context].map((spec) => row(spec, binds));
  const guide = CONTEXT_GUIDES[context].length > 0 ? [row({ keys: single('guide'), label: 'guia' }, binds)] : [];
  const collection = COLLECTION_CONTEXTS.includes(context) ? [row({ keys: single('collection'), label: 'colecao' }, binds)] : [];
  return [...rows, ...guide, ...collection, row({ keys: single('help'), label: 'ocultar' }, binds)];
}

export function hiddenPanelLabel(binds: Binds): string {
  const first = binds.help[0];
  return first ? `${keyLabel(first)} · ${TEXTS.mostrar}` : TEXTS.mostrar;
}

export function panelTitle(): string {
  return TEXTS.titulo;
}

export function topContext(contexts: readonly (ControlContext | null)[]): ControlContext | null {
  return contexts.find((context): context is ControlContext => context !== null) ?? null;
}

const ARENA_CONTEXTS: readonly ControlContext[] = ['combat', 'boss', 'pause'];

export interface ControlsPlacement {
  x: number;
  bottom: number;
  width: number;
  span: ContentSpan;
}

export function controlsPlacement(context: ControlContext, arena: ArenaBox, screenHeight: number): ControlsPlacement {
  const column = hudRegions(arena).leftColumn;
  if (ARENA_CONTEXTS.includes(context)) return { x: column.x, bottom: column.y + column.height, width: column.width, span: framedSpan(arena) };
  return { x: column.x, bottom: screenHeight - FRAME_BORDER, width: column.width, span: { top: 0, bottom: screenHeight } };
}

export interface ControlsSource {
  controlsContext(): ControlContext | null;
}

export function isControlsSource(value: object): value is ControlsSource {
  return 'controlsContext' in value && typeof value.controlsContext === 'function';
}
