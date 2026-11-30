import { describe, expect, it } from 'vitest';
import { ARENA_THEMES, themeAtlas, themeForEra, themeFrame } from '@/core/arenaTheme';

describe('arena themes', () => {
  it('keeps the Passado frames as they are', () => {
    expect(themeFrame('ts01_piso_2', 'passado')).toBe('ts01_piso_2');
    expect(themeFrame('pr05_tocha_idle_0', 'passado')).toBe('pr05_tocha_idle_0');
  });

  it('maps every Passado tile to the Futuro tile with the same role', () => {
    expect(themeFrame('ts01_piso_2', 'futuro')).toBe('ts03_piso_2');
    expect(themeFrame('ts02_parede_frente_1', 'futuro')).toBe('ts04_parede_frente_1');
    expect(themeFrame('pr01_pilar_topo_0', 'futuro')).toBe('pr02_pilar_topo_0');
    expect(themeFrame('pr04_porta_aberta_0', 'futuro')).toBe('pr07_porta_aberta_0');
    expect(themeFrame('pr05_estandarte_rasgado_1', 'futuro')).toBe('pr06_estandarte_rasgado_1');
  });

  it('finds the atlas of each themed frame', () => {
    expect(themeAtlas('ts03_piso_0', 'futuro')).toBe('atlas:ts03_terreno_futuro');
    expect(themeAtlas('pr05_velas_0', 'passado')).toBe('atlas:pr05_decoracao_passado');
  });

  it('picks the theme from the era', () => {
    expect(themeForEra('PASSADO')).toBe('passado');
    expect(themeForEra('FUTURO')).toBe('futuro');
  });

  it('lights the Futuro with neon instead of fire', () => {
    expect(ARENA_THEMES.futuro.flicker).toBe('neon');
    expect(ARENA_THEMES.passado.flicker).toBe('fire');
    expect(ARENA_THEMES.futuro.lightColors.guard).not.toBe(ARENA_THEMES.passado.lightColors.guard);
  });

  it('gives each Futuro depth its own light color on the way to the boss', () => {
    const colors = Object.values(ARENA_THEMES.futuro.lightColors);
    expect(new Set(colors).size).toBe(colors.length);
  });
});
