import type { RunState } from '@/core/RunState';
import type { HeroId } from '@/data/types';
import type { Lineup } from '@/systems/NarrationSystem';
import { planEmergencyParty, planRecomposition } from '@/systems/PartySystem';

export interface LineupChange {
  entering: HeroId[];
  leaving: HeroId[];
}

export function plannedParty(run: RunState, lineup: Lineup, emergency: boolean): HeroId[] {
  if (lineup.kind === 'keep') return [...run.party];
  if (lineup.kind === 'team') return [...lineup.team];
  if (emergency) return planEmergencyParty(run, lineup.pair);
  return planRecomposition(run, lineup.pair).party;
}

export function lineupChange(run: RunState, lineup: Lineup, emergency: boolean): LineupChange {
  const party = plannedParty(run, lineup, emergency);
  return { entering: party.filter((id) => !run.party.includes(id)), leaving: run.party.filter((id) => !party.includes(id)) };
}
