import type { RunState } from './RunState';

export interface ReportCardStat {
  label: string;
  value: number;
}

export type ReportCardSource = Pick<RunState, 'caminho' | 'abates' | 'notas'>;

export function reportCardStats(run: ReportCardSource): ReportCardStat[] {
  return [
    { label: 'Salas', value: run.caminho.length },
    { label: 'Abates', value: run.abates },
    { label: 'Notas', value: run.notas },
  ];
}
