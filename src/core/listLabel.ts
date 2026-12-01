import { fillTemplate } from '@/core/textTemplate';

export function joinWithAnd(items: readonly string[]): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
}

export function wonCardsLine(names: readonly string[], template: string): string {
  if (names.length === 0) return '';
  return fillTemplate(template, { cartas: joinWithAnd(names) });
}
