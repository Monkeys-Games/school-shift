import { describe, expect, it } from 'vitest';
import { activeHeroId } from '@/core/RunState';
import { cycleActiveHero, DEBUG_HERO_CYCLE_CHORD, KeyChord, nextTurmaHero } from '@/core/debugHeroCycle';
import { makeRun } from './helpers';

describe('debug hero cycle', () => {
  it('walks the whole class in order and wraps around', () => {
    const turma = ['cida', 'kenji', 'livia'] as const;
    expect(nextTurmaHero(turma, 'cida')).toBe('kenji');
    expect(nextTurmaHero(turma, 'livia')).toBe('cida');
  });

  it('visits all 8 students and comes back to the first one', () => {
    const run = makeRun();
    const first = activeHeroId(run);
    const seen = new Set([first]);
    for (let i = 0; i < run.turma.length - 1; i++) seen.add(cycleActiveHero(run).entering);
    expect(seen.size).toBe(8);
    expect(cycleActiveHero(run).entering).toBe(first);
  });

  it('brings a student from the bench into the active slot', () => {
    const run = makeRun(['livia', 'cida', 'kenji', 'duda']);
    const result = cycleActiveHero(run);
    expect(result).toEqual({ leaving: 'livia', entering: 'duda' });
    expect(run.party).toEqual(['duda', 'cida', 'kenji', 'livia']);
    expect(activeHeroId(run)).toBe('duda');
  });

  it('keeps four different students when the next one is already in the party', () => {
    const run = makeRun(['cida', 'kenji', 'livia', 'duda']);
    cycleActiveHero(run);
    expect(run.party).toEqual(['kenji', 'cida', 'livia', 'duda']);
    expect(new Set(run.party).size).toBe(4);
  });

  it('revives a fallen student and clears the cooldowns so the skills can be tested', () => {
    const run = makeRun();
    const next = nextTurmaHero(run.turma, activeHeroId(run));
    Object.assign(run.heroes[next], { hp: 0, entradaProntaEm: 9000, habilidadeProntaEm: 9000 });
    cycleActiveHero(run);
    expect(run.heroes[next]).toMatchObject({ hp: run.heroes[next].hpMax, entradaProntaEm: 0, habilidadeProntaEm: 0 });
  });

  describe('Z + X chord', () => {
    it('fires once when the second key joins the first, in either order', () => {
      const zFirst = new KeyChord(DEBUG_HERO_CYCLE_CHORD);
      expect(zFirst.press('KeyZ')).toBe(false);
      expect(zFirst.press('KeyX')).toBe(true);
      const xFirst = new KeyChord(DEBUG_HERO_CYCLE_CHORD);
      expect(xFirst.press('KeyX')).toBe(false);
      expect(xFirst.press('KeyZ')).toBe(true);
    });

    it('does not fire again while both keys stay held', () => {
      const chord = new KeyChord(DEBUG_HERO_CYCLE_CHORD);
      chord.press('KeyZ');
      chord.press('KeyX');
      expect(chord.press('KeyX')).toBe(false);
      expect(chord.press('KeyZ')).toBe(false);
    });

    it('fires again after one key is released and pressed back', () => {
      const chord = new KeyChord(DEBUG_HERO_CYCLE_CHORD);
      chord.press('KeyZ');
      chord.press('KeyX');
      chord.release('KeyX');
      expect(chord.press('KeyX')).toBe(true);
    });

    it('ignores other keys and forgets held keys when the window loses focus', () => {
      const chord = new KeyChord(DEBUG_HERO_CYCLE_CHORD);
      expect(chord.press('KeyC')).toBe(false);
      chord.press('KeyZ');
      chord.clear();
      expect(chord.press('KeyX')).toBe(false);
    });
  });
});
