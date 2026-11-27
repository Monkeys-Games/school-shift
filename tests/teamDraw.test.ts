import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/Rng';
import { drawWeightedTeams, sameMembers } from '@/core/teamDraw';
import type { HeroId } from '@/data/types';

const turma: HeroId[] = ['cida', 'kenji', 'livia', 'duda', 'bene', 'rafa', 'tati', 'jonas'];
const volunteers: HeroId[] = ['cida', 'kenji', 'livia', 'duda'];
const even = () => 1;

describe('weighted team draw', () => {
  it('draws distinct four-student teams from the class', () => {
    const teams = drawWeightedTeams(turma, 4, 2, [], even, new Rng('T').stream('t'));
    expect(teams).toHaveLength(2);
    for (const team of teams) {
      expect(new Set(team).size).toBe(4);
      expect(team.every((id) => turma.includes(id))).toBe(true);
    }
    expect(sameMembers(teams[0], teams[1])).toBe(false);
  });

  it('never repeats an excluded team, whatever the order of its members', () => {
    for (const seed of ['A', 'B', 'C', 'D', 'E']) {
      const teams = drawWeightedTeams(turma, 4, 2, [[...volunteers].reverse()], even, new Rng(seed).stream('t'));
      for (const team of teams) expect(sameMembers(team, volunteers)).toBe(false);
    }
  });

  it('favors heavier teams and skips teams with weight zero', () => {
    const onlyTheBench = (team: readonly HeroId[]) => (sameMembers(team, ['bene', 'rafa', 'tati', 'jonas']) ? 5 : 0);
    const [team] = drawWeightedTeams(turma, 4, 1, [], onlyTheBench, new Rng('W').stream('t'));
    expect([...team].sort()).toEqual(['bene', 'jonas', 'rafa', 'tati']);
  });

  it('falls back to an even draw when every team weighs zero', () => {
    const teams = drawWeightedTeams(turma, 4, 2, [], () => 0, new Rng('Z').stream('t'));
    expect(teams).toHaveLength(2);
  });

  it('returns fewer teams when the class cannot fill them all', () => {
    expect(drawWeightedTeams(volunteers, 4, 2, [], even, new Rng('S').stream('t'))).toHaveLength(1);
  });

  it('is repeatable for the same seed', () => {
    const draw = () => drawWeightedTeams(turma, 4, 2, [volunteers], even, new Rng('R').stream('t'));
    expect(draw()).toEqual(draw());
  });
});
