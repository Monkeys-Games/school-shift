import { formatSeconds } from '@/core/numberFormat';

export const PARTY_BUFFS_TITLE = 'Turma';
export const VILLAIN_TITLE = 'Ficha do Vilão';
export const MAX_LIST_LINES = 10;
const RECENT_VILLAIN_BUFFS = 4;

export interface StackedBuff {
  nome: string;
  pilhas: number;
}

export interface TimedBuff extends StackedBuff {
  restaMs: number;
}

function stacked({ nome, pilhas }: StackedBuff): string {
  return pilhas > 1 ? `${nome} ×${pilhas}` : nome;
}

function capped(lines: string[]): string[] {
  if (lines.length <= MAX_LIST_LINES) return lines;
  return [...lines.slice(0, MAX_LIST_LINES - 1), `+${lines.length - MAX_LIST_LINES + 1}`];
}

export function partyBuffLines(permanent: readonly StackedBuff[], timed: readonly TimedBuff[], notes: readonly string[] = []): string[] {
  const temporary = timed.map((t) => `${stacked(t)} ${formatSeconds(t.restaMs)}`);
  const lines = [...notes, ...temporary, ...permanent.map(stacked)];
  return lines.length ? [PARTY_BUFFS_TITLE, ...capped(lines)] : [];
}

export function villainLines(names: readonly string[]): string[] {
  if (names.length === 0) return [];
  const recent = names.slice(-RECENT_VILLAIN_BUFFS);
  const hidden = names.length - recent.length;
  return [VILLAIN_TITLE, ...recent, ...(hidden > 0 ? [`+${hidden}`] : [])];
}
