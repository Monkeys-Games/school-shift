import type { RunState } from '@/core/RunState';
import type { HeroId } from '@/data/types';
import type { Lineup } from '@/systems/NarrationSystem';
import { planRecomposition } from '@/systems/PartySystem';

export interface LineupChange {
  entering: HeroId[];
  leaving: HeroId[];
}

export function lineupChange(run: RunState, lineup: Lineup, emergency: boolean): LineupChange {
  if (lineup.kind === 'keep') return { entering: [], leaving: [] };
  if (lineup.kind === 'team') {
    return { entering: lineup.team.filter((id) => !run.party.includes(id)), leaving: run.party.filter((id) => !lineup.team.includes(id)) };
  }
  if (emergency) return { entering: [...lineup.pair], leaving: [...run.party] };
  return { entering: [...lineup.pair], leaving: planRecomposition(run, lineup.pair).leaving };
}
