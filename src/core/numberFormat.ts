import { currentLocale } from '@/core/i18n';
import { decimalSeparator } from '@/core/locale';

const DECIMAL_SEPARATOR = decimalSeparator(currentLocale());
const MS_PER_SECOND = 1000;

export function formatDecimal(value: number, maxFractionDigits = 2): string {
  const factor = 10 ** maxFractionDigits;
  const rounded = Math.round(value * factor) / factor;
  return String(rounded).replace('.', DECIMAL_SEPARATOR);
}

export function formatSeconds(ms: number): string {
  return `${(ms / MS_PER_SECOND).toFixed(1).replace('.', DECIMAL_SEPARATOR)} s`;
}

export function formatPercent(fraction: number): string {
  return `${formatDecimal(fraction * 100, 1)}%`;
}
