import { BALANCE } from '@/config/balance';
import type { SynergyLevel } from '@/data/types';

export interface SynergyJournal {
  sinergias: string[];
}

export function discoveryStars(level: SynergyLevel): number {
  return BALANCE.synergy.discoveryStars[level];
}

export function recordSynergyDiscovery(journal: SynergyJournal, id: string, level: SynergyLevel): number {
  if (journal.sinergias.includes(id)) return 0;
  journal.sinergias.push(id);
  return discoveryStars(level);
}
