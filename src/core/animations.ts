import { CHARACTER_ART_DENSITY } from '@/config/constants';

export const DIRECTIONS = ['down', 'up', 'side', 'left', 'right'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export type AnimAction = string;

export const LOOPING_ACTIONS: ReadonlySet<string> = new Set([
  'idle',
  'walk',
  'stunned',
  'skill_hold',
  'trono',
  'espectro',
  'superaquecer',
  'vulneravel',
  'fuse',
  'spin',
]);

const NON_BASE_LOOPS: ReadonlySet<string> = new Set(['stunned', 'skill_hold', 'fuse', 'spin']);

export const DEFAULT_FRAME_RATE = 10;

export interface AnimFrameRef {
  frame: string;
  duration?: number;
}

export type AnimTable = Map<string, AnimFrameRef[]>;

export interface AsepriteFrameTag {
  name: string;
  from: number;
  to: number;
  direction?: string;
}

export interface ResolvedAnim {
  key: string;
  flipX: boolean;
}

type DurationLookup = (frame: string) => number | undefined;

const FRAME_SUFFIX = /^(.+)_(\d+)(?:\.(?:png|aseprite|ase))?$/i;

const HERO_PREFIX = 'aluno_';
const ENEMY_PREFIX = 'inimigo_';
const BOSS_PREFIX = 'chefe_';
const CHARACTER_PREFIXES = [HERO_PREFIX, ENEMY_PREFIX, BOSS_PREFIX] as const;

export function heroAnimPrefix(heroId: string, era: string): string {
  return `${HERO_PREFIX}${heroId}_${era}`.toLowerCase();
}

export function artScaleFor(prefix: string): number {
  return CHARACTER_PREFIXES.some((p) => prefix.startsWith(p)) ? 1 / CHARACTER_ART_DENSITY : 1;
}

export function enemyAnimPrefix(enemyId: string, era: string, form?: string): string {
  const base = `${ENEMY_PREFIX}${enemyId}_${era}`;
  return (form ? `${base}_${form}` : base).toLowerCase();
}

export function enemyArtId(def: { id: string; artId?: string }): string {
  return def.artId ?? def.id;
}

export function bossAnimPrefix(bossId: string, phaseIndex: number): string {
  return `${BOSS_PREFIX}${bossId}_f${phaseIndex + 1}`.toLowerCase();
}

export function animKey(prefix: string, action: AnimAction, direction?: Direction): string {
  return direction ? `${prefix}_${action}_${direction}` : `${prefix}_${action}`;
}

export function isLoopingAnimKey(key: string): boolean {
  const withoutDirection = stripDirection(key);
  return [...LOOPING_ACTIONS].some((action) => withoutDirection.endsWith(`_${action}`));
}

export function availableActions(animKeys: Iterable<string>, prefix: string): Set<AnimAction> {
  const actions = new Set<AnimAction>();
  const start = `${prefix}_`;
  for (const key of animKeys) {
    if (!key.startsWith(start)) continue;
    actions.add(stripDirection(key.slice(start.length)));
  }
  return actions;
}

export function baseActionOrder(actions: ReadonlySet<AnimAction>, moving: boolean): AnimAction[] {
  const primary = moving ? ['walk', 'idle'] : ['idle', 'walk'];
  const otherLoops = [...actions].filter((a) => LOOPING_ACTIONS.has(a) && !NON_BASE_LOOPS.has(a) && !primary.includes(a)).sort();
  return [...primary.filter((a) => actions.has(a)), ...otherLoops];
}

function stripDirection(actionWithDirection: string): AnimAction {
  const direction = DIRECTIONS.find((d) => actionWithDirection.endsWith(`_${d}`));
  return direction ? actionWithDirection.slice(0, -(direction.length + 1)) : actionWithDirection;
}

export function directionFromVector(x: number, y: number): { direction: Direction; facingLeft: boolean } {
  if (x !== 0 && Math.abs(x) >= Math.abs(y)) return { direction: 'side', facingLeft: x < 0 };
  return { direction: y < 0 ? 'up' : 'down', facingLeft: false };
}

export function resolveAnim(
  exists: (key: string) => boolean,
  prefix: string,
  action: AnimAction,
  facingX: number,
  facingY: number,
): ResolvedAnim | null {
  const { direction, facingLeft } = directionFromVector(facingX, facingY);
  const horizontal = direction === 'side';
  for (const candidate of candidateDirections(direction, facingLeft)) {
    const key = candidate ? animKey(prefix, action, candidate) : animKey(prefix, action);
    if (!exists(key)) continue;
    return { key, flipX: horizontal && shouldFlip(candidate, facingLeft) };
  }
  return null;
}

function candidateDirections(direction: Direction, facingLeft: boolean): (Direction | null)[] {
  if (direction !== 'side') return [direction, null, 'side', 'down', 'up'];
  return facingLeft ? ['left', 'side', null, 'right', 'down', 'up'] : ['right', 'side', null, 'left', 'down', 'up'];
}

function shouldFlip(candidate: Direction | null, facingLeft: boolean): boolean {
  if (candidate === 'side' || candidate === null) return facingLeft;
  if (candidate === 'right') return facingLeft;
  if (candidate === 'left') return !facingLeft;
  return false;
}

export function groupFramesByName(frameNames: Iterable<string>, durationOf?: DurationLookup): AnimTable {
  const groups = new Map<string, { index: number; frame: string }[]>();
  for (const frame of frameNames) {
    const match = FRAME_SUFFIX.exec(frame);
    if (!match) continue;
    const key = match[1].toLowerCase();
    const group = groups.get(key) ?? [];
    group.push({ index: Number(match[2]), frame });
    groups.set(key, group);
  }
  const table: AnimTable = new Map();
  for (const [key, group] of groups) {
    group.sort((a, b) => a.index - b.index);
    table.set(
      key,
      group.map(({ frame }) => frameRef(frame, durationOf)),
    );
  }
  return table;
}

export function groupFramesByTags(frameNames: readonly string[], tags: readonly AsepriteFrameTag[], durationOf?: DurationLookup): AnimTable {
  const table: AnimTable = new Map();
  for (const tag of tags) {
    if (!isValidTag(tag, frameNames.length)) continue;
    table.set(
      tag.name.toLowerCase(),
      tagFrameIndices(tag).map((index) => frameRef(frameNames[index], durationOf)),
    );
  }
  return table;
}

export function buildAnimTable(frameNames: readonly string[], tags: readonly AsepriteFrameTag[] | undefined, durationOf?: DurationLookup): AnimTable {
  const table = groupFramesByName(frameNames, durationOf);
  if (!tags?.length) return table;
  for (const [key, frames] of groupFramesByTags(frameNames, tags, durationOf)) table.set(key, frames);
  return table;
}

function isValidTag(tag: AsepriteFrameTag, frameCount: number): boolean {
  return Boolean(tag?.name) && tag.from >= 0 && tag.to < frameCount && tag.from <= tag.to;
}

function tagFrameIndices(tag: AsepriteFrameTag): number[] {
  const forward = Array.from({ length: tag.to - tag.from + 1 }, (_, offset) => tag.from + offset);
  if (tag.direction === 'reverse') return forward.reverse();
  if (tag.direction === 'pingpong') return forward.concat(forward.slice(1, -1).reverse());
  return forward;
}

function frameRef(frame: string, durationOf?: DurationLookup): AnimFrameRef {
  const duration = durationOf?.(frame);
  return duration && duration > 0 ? { frame, duration } : { frame };
}
