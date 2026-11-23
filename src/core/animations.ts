export const DIRECTIONS = ['down', 'up', 'side', 'left', 'right'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export type AnimAction = 'idle' | 'walk' | 'attack' | 'skill' | 'swap' | 'death' | 'telegraph' | 'stunned';

export const LOOPING_ACTIONS: ReadonlySet<string> = new Set(['idle', 'walk', 'stunned']);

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

export function heroAnimPrefix(heroId: string, era: string): string {
  return `aluno_${heroId}_${era}`.toLowerCase();
}

export function enemyAnimPrefix(enemyId: string, era: string): string {
  return `inimigo_${enemyId}_${era}`.toLowerCase();
}

export function animKey(prefix: string, action: AnimAction, direction?: Direction): string {
  return direction ? `${prefix}_${action}_${direction}` : `${prefix}_${action}`;
}

export function isLoopingAnimKey(key: string): boolean {
  return key.split('_').some((part) => LOOPING_ACTIONS.has(part));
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
