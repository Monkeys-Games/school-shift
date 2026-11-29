import type { Era } from '@/config/constants';
import type { MoodTier } from '@/core/arenaMood';
import type { ArenaTile } from '@/core/arenaTiles';
import { rooftopFrame } from '@/core/futuroRooftop';

export type ArenaTheme = 'passado' | 'futuro';
export type FlickerStyle = 'fire' | 'neon';

export interface ThemeStyle {
  atlases: Readonly<Record<string, string>>;
  prefixes: Readonly<Record<string, string>>;
  lightColors: Readonly<Record<MoodTier, number>>;
  darknessColor: number;
  sparkColors: readonly number[];
  flicker: FlickerStyle;
  backdropColor: number;
  darknessScale: number;
}

export const ARENA_THEMES: Record<ArenaTheme, ThemeStyle> = {
  passado: {
    atlases: {
      ts01: 'atlas:ts01_terreno_passado',
      ts02: 'atlas:ts02_paredes_passado',
      pr01: 'atlas:pr01_props_passado',
      pr04: 'atlas:pr04_portas_passado',
      pr05: 'atlas:pr05_decoracao_passado',
    },
    prefixes: { ts01: 'ts01', ts02: 'ts02', pr01: 'pr01', pr04: 'pr04', pr05: 'pr05' },
    lightColors: { guard: 0xffaf64, dungeon: 0xffaf64, catacomb: 0xffaf64, throne: 0xff5a3c },
    darknessColor: 0x07060d,
    sparkColors: [0xffcf6d, 0xf5a83c, 0xe07b2a],
    flicker: 'fire',
    backdropColor: 0x1b1a21,
    darknessScale: 1,
  },
  futuro: {
    atlases: {
      ts03: 'atlas:ts03_terreno_futuro',
      ts04: 'atlas:ts04_cidade_futuro',
      pr02: 'atlas:pr02_props_futuro',
      pr07: 'atlas:pr07_portas_futuro',
      pr06: 'atlas:pr06_decoracao_futuro',
    },
    prefixes: { ts01: 'ts03', ts02: 'ts04', pr01: 'pr02', pr04: 'pr07', pr05: 'pr06' },
    lightColors: { guard: 0x3fe0ff, dungeon: 0x8a6cff, catacomb: 0xff4a3c, throne: 0xff3f8a },
    darknessColor: 0x12082a,
    sparkColors: [0x3fe0ff, 0xe6f0ff, 0xff3fd2],
    flicker: 'neon',
    backdropColor: 0x0d0820,
    darknessScale: 0.85,
  },
};

export function themeForEra(era: Era): ArenaTheme {
  return era === 'FUTURO' ? 'futuro' : 'passado';
}

export function themeFrame(frame: string, theme: ArenaTheme): string {
  const split = frame.indexOf('_');
  const prefix = frame.slice(0, split);
  const themed = ARENA_THEMES[theme].prefixes[prefix];
  return themed ? `${themed}${frame.slice(split)}` : frame;
}

export function themeAtlas(themedFrame: string, theme: ArenaTheme): string {
  return ARENA_THEMES[theme].atlases[themedFrame.slice(0, themedFrame.indexOf('_'))];
}

export function themeTileFrame(tile: ArenaTile, theme: ArenaTheme): string {
  if (theme === 'futuro') return rooftopFrame(tile) ?? themeFrame(tile.frame, theme);
  return themeFrame(tile.frame, theme);
}
