import { activeHeroId, type HeroRunData, type RunState } from '@/core/RunState';
import type { HeroId } from '@/data/types';

export const DEBUG_HERO_CYCLE_CHORD = ['KeyZ', 'KeyX'] as const;

export interface HeroCycleResult {
  leaving: HeroId;
  entering: HeroId;
}

export function nextTurmaHero(turma: readonly HeroId[], current: HeroId): HeroId {
  const index = turma.indexOf(current);
  return turma[(index + 1) % turma.length];
}

export function cycleActiveHero(run: RunState): HeroCycleResult {
  const leaving = activeHeroId(run);
  const entering = nextTurmaHero(run.turma, leaving);
  const enteringSlot = run.party.indexOf(entering);
  if (enteringSlot >= 0) run.party[enteringSlot] = leaving;
  run.party[run.ativo] = entering;
  readyForTesting(run.heroes[entering]);
  return { leaving, entering };
}

function readyForTesting(hero: HeroRunData): void {
  if (hero.hp <= 0) hero.hp = hero.hpMax;
  hero.entradaProntaEm = 0;
  hero.habilidadeProntaEm = 0;
}

export class KeyChord {
  private readonly held = new Set<string>();

  constructor(private readonly codes: readonly string[]) {}

  includes(code: string): boolean {
    return this.codes.includes(code);
  }

  press(code: string): boolean {
    if (!this.includes(code) || this.held.has(code)) return false;
    this.held.add(code);
    return this.held.size === this.codes.length;
  }

  release(code: string): void {
    this.held.delete(code);
  }

  clear(): void {
    this.held.clear();
  }
}
