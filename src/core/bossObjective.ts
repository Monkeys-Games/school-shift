import { tr } from '@/core/i18n';
import { fillTemplate } from '@/core/textTemplate';

export function bannersObjective(standing: number, total: number): string {
  return fillTemplate(tr('Derrube os estandartes: {feitos}/{total}'), { feitos: total - standing, total });
}
