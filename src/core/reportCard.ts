import type { RunState } from './RunState';
import { tr } from '@/core/i18n';

export interface ReportCardStat {
  label: string;
  value: number;
}

export type ReportCardSource = Pick<RunState, 'caminho' | 'abates' | 'notas'>;

export function reportCardStats(run: ReportCardSource): ReportCardStat[] {
  return [
    { label: tr('Salas'), value: run.caminho.length },
    { label: tr('Abates'), value: run.abates },
    { label: tr('Notas'), value: run.notas },
  ];
}
