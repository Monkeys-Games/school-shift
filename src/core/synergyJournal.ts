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

export interface SynergyDiscovery {
  name: string;
  level: SynergyLevel;
  stars: number;
}

const LEVEL_RANK: Record<SynergyLevel, number> = { par: 0, trio: 1, quarteto: 2 };

export function discoveryToastText(discoveries: readonly SynergyDiscovery[]): string {
  const total = discoveries.reduce((sum, discovery) => sum + discovery.stars, 0);
  if (discoveries.length === 1) return `Sinergia descoberta: ${discoveries[0].name} (+${total} estrelas)`;
  return `${discoveries.length} sinergias descobertas (+${total} estrelas)`;
}

export function highestDiscoveryLevel(discoveries: readonly SynergyDiscovery[]): SynergyLevel {
  return discoveries.reduce<SynergyLevel>((best, discovery) => (LEVEL_RANK[discovery.level] > LEVEL_RANK[best] ? discovery.level : best), 'par');
}
