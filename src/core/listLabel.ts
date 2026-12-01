import { fillTemplate } from '@/core/textTemplate';
import { tr } from '@/core/i18n';

export interface LineupSummaryTexts {
  previaEntra: string;
  previaEntram: string;
  previaSai: string;
  previaSaem: string;
  previaMesmaTurma: string;
}

const SUMMARY_SEPARATOR = ' · ';

export function joinWithAnd(items: readonly string[]): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} ${tr('e')} ${items[items.length - 1]}`;
}

export function wonCardsLine(names: readonly string[], template: string): string {
  if (names.length === 0) return '';
  return fillTemplate(template, { cartas: joinWithAnd(names) });
}

function namedGroup(names: readonly string[], one: string, many: string): string[] {
  if (names.length === 0) return [];
  return [fillTemplate(names.length === 1 ? one : many, { nomes: joinWithAnd(names) })];
}

export function lineupSummary(entering: readonly string[], leaving: readonly string[], texts: LineupSummaryTexts): string {
  const parts = [...namedGroup(entering, texts.previaEntra, texts.previaEntram), ...namedGroup(leaving, texts.previaSai, texts.previaSaem)];
  return parts.length > 0 ? parts.join(SUMMARY_SEPARATOR) : texts.previaMesmaTurma;
}
