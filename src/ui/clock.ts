// GDD 9.6 — o relógio da sala marca o progresso da aula, não o número de visitas:
// Cap. 1 19:00→20:10 · intervalo · Cap. 2 20:30→21:40 · Cap. 3 21:40→22:30 (sinal final).
const FAIXAS: Record<number, [number, number]> = {
  1: [19 * 60, 20 * 60 + 10],
  2: [20 * 60 + 30, 21 * 60 + 40],
  3: [21 * 60 + 40, 22 * 60 + 30],
};

/** @param camada 0 (início do capítulo) a 6 (chefe). */
export function relogio(capitulo: number, camada: number): string {
  const [ini, fim] = FAIXAS[capitulo] ?? FAIXAS[1];
  const t = Math.round(ini + ((fim - ini) * Math.min(Math.max(camada, 0), 6)) / 6);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}
