import { describe, expect, it } from 'vitest';
import { reportCardStats, type ReportCardSource } from '@/core/reportCard';

const run: ReportCardSource = {
  caminho: ['c1-a', 'c1-b', 'c1-boss'],
  abates: 42,
  notas: 57,
};

describe('reportCardStats', () => {
  it('keeps the report card to three numbers', () => {
    expect(reportCardStats(run).map((s) => s.label)).toEqual(['Salas', 'Abates', 'Notas']);
  });

  it('counts rooms from the path walked in the chapter', () => {
    expect(reportCardStats(run)[0].value).toBe(3);
  });

  it('shows the kills and grades of the run', () => {
    expect(reportCardStats(run).slice(1).map((s) => s.value)).toEqual([42, 57]);
  });
});
