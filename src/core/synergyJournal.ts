import { BALANCE } from '@/config/balance';
import type { SynergyLevel } from '@/data/types';
import { countLabel } from '@/core/countLabel';
import { tr } from '@/core/i18n';
import { fillTemplate } from '@/core/textTemplate';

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
  const estrelas = countLabel(total, tr('estrela'), tr('estrelas'));
  if (discoveries.length === 1) return fillTemplate(tr('Sinergia descoberta: {nome} (+{estrelas})'), { nome: discoveries[0].name, estrelas });
  return fillTemplate(tr('{qtd} sinergias descobertas (+{estrelas})'), { qtd: discoveries.length, estrelas });
}

export function highestDiscoveryLevel(discoveries: readonly SynergyDiscovery[]): SynergyLevel {
  return discoveries.reduce<SynergyLevel>((best, discovery) => (LEVEL_RANK[discovery.level] > LEVEL_RANK[best] ? discovery.level : best), 'par');
}
