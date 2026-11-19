// GDD 9.1–9.3 — mapa do capítulo: grafo de 5 camadas + chefe, gerado por seed
// (mapRng = rng.stream('map:' + capitulo)). Lógica pura, sem Phaser.
import { shuffle, weighted, type RandomFn } from '@/core/Rng';

export const NODE_TYPES = ['combate', 'elite', 'evento', 'loja', 'recreio', 'salaDeAula', 'chefe'] as const;
export type NodeType = (typeof NODE_TYPES)[number];

export const NODE_INFO: Record<NodeType, { nome: string; icone: string }> = {
  combate: { nome: 'Combate', icone: '⚔' },
  elite: { nome: 'Elite', icone: '💀' },
  evento: { nome: 'Evento', icone: '❓' },
  loja: { nome: 'Loja', icone: '🪙' },
  recreio: { nome: 'Recreio', icone: '☕' },
  salaDeAula: { nome: 'Sala de Aula', icone: '📖' },
  chefe: { nome: 'Chefe', icone: '👑' },
};

export interface MapNode {
  id: string;
  /** 1–5; o chefe fica na camada 6. */
  camada: number;
  /** Posição vertical dentro da camada (0 = topo). Arestas nunca cruzam. */
  indice: number;
  tipo: NodeType;
  saidas: string[];
  /** Template de sala (nós de combate/elite). */
  layout?: string;
}

export interface ChapterMap {
  capitulo: number;
  camadas: MapNode[][];
  chefe: MapNode;
}

export const CAMADAS = 5;

type Weights = Record<Exclude<NodeType, 'chefe'>, number>;

/** GDD 9.3 — pesos por camada (antes das garantias). Cada coluna soma 100. */
export const PESOS_POR_CAMADA: Weights[] = [
  { combate: 100, elite: 0, evento: 0, loja: 0, recreio: 0, salaDeAula: 0 },
  { combate: 55, elite: 10, evento: 30, loja: 5, recreio: 0, salaDeAula: 0 },
  { combate: 40, elite: 20, evento: 15, loja: 25, recreio: 0, salaDeAula: 0 },
  { combate: 35, elite: 15, evento: 20, loja: 5, recreio: 15, salaDeAula: 10 },
  { combate: 40, elite: 25, evento: 10, loja: 0, recreio: 15, salaDeAula: 10 },
];

const COMBATE = new Set<NodeType>(['combate', 'elite']);
export const isCombat = (t: NodeType) => COMBATE.has(t);

export interface GenerateOptions {
  capitulo: number;
  rnd: RandomFn;
  /** Ids dos templates de combate disponíveis. */
  layouts: readonly string[];
}

export function generateMap(opts: GenerateOptions): ChapterMap {
  for (let tentativa = 0; tentativa < 200; tentativa++) {
    const mapa = tryGenerate(opts);
    if (mapa) return mapa;
  }
  throw new Error('MapGenerator: não foi possível gerar um mapa válido');
}

function tryGenerate({ capitulo, rnd, layouts }: GenerateOptions): ChapterMap | null {
  const camadas: MapNode[][] = [];
  for (let k = 1; k <= CAMADAS; k++) {
    const n = rnd() < 0.5 ? 2 : 3;
    camadas.push(
      Array.from({ length: n }, (_, i) => ({
        id: `c${capitulo}-L${k}-${i}`,
        camada: k,
        indice: i,
        tipo: weighted(rnd, PESOS_POR_CAMADA[k - 1]),
        saidas: [],
      })),
    );
  }

  // Arestas entre camadas: "escada" monotônica → nunca cruzam; todos têm entrada e saída.
  for (let k = 0; k < CAMADAS - 1; k++) {
    const edges = staircase(camadas[k].length, camadas[k + 1].length, rnd);
    if (!edges) return null;
    for (const [a, b] of edges) camadas[k][a].saidas.push(camadas[k + 1][b].id);
  }

  const chefe: MapNode = { id: `c${capitulo}-boss`, camada: CAMADAS + 1, indice: 0, tipo: 'chefe', saidas: [] };
  for (const node of camadas[CAMADAS - 1]) node.saidas.push(chefe.id);

  const protegidos = new Set<string>();
  const byId = new Map(camadas.flat().map((n) => [n.id, n]));

  // Garantia: camada 3 tem pelo menos 1 Loja.
  const c3 = camadas[2];
  const loja = c3.find((n) => n.tipo === 'loja') ?? c3[Math.floor(rnd() * c3.length)];
  loja.tipo = 'loja';
  protegidos.add(loja.id);

  // Garantia: camada 4 ou 5 tem Recreio ou Sala de Aula (respiro antes do chefe).
  const fim = [...camadas[3], ...camadas[4]];
  const respiro = fim.find((n) => n.tipo === 'recreio' || n.tipo === 'salaDeAula') ?? fim[Math.floor(rnd() * fim.length)];
  if (respiro.tipo !== 'recreio' && respiro.tipo !== 'salaDeAula') respiro.tipo = rnd() < 0.5 ? 'recreio' : 'salaDeAula';
  protegidos.add(respiro.id);

  // Nunca 2 Elites seguidas no mesmo caminho.
  for (const node of camadas.flat()) {
    if (node.tipo !== 'elite') continue;
    for (const id of node.saidas) {
      const prox = byId.get(id);
      if (prox?.tipo === 'elite') prox.tipo = 'combate';
    }
  }

  // Todo caminho tem pelo menos 3 nós de combate/elite.
  for (let guarda = 0; guarda < 20; guarda++) {
    const { min, caminho } = pathWithFewestCombats(camadas, byId);
    if (min >= 3) break;
    const ordem: NodeType[] = ['evento', 'loja', 'recreio', 'salaDeAula'];
    const candidato = caminho
      .filter((n) => !isCombat(n.tipo) && !protegidos.has(n.id))
      .sort((a, b) => ordem.indexOf(a.tipo) - ordem.indexOf(b.tipo))[0];
    if (!candidato) return null;
    candidato.tipo = 'combate';
  }

  // Layouts: sem repetir no capítulo enquanto houver templates (ciclo embaralhado).
  const fila = shuffle(rnd, layouts);
  let i = 0;
  for (const node of camadas.flat()) {
    if (isCombat(node.tipo) && fila.length > 0) node.layout = fila[i++ % fila.length];
  }

  return { capitulo, camadas, chefe };
}

/** Arestas (a, b) monotônicas entre camadas de tamanho n e m; null se algum nó passar de 2 saídas. */
function staircase(n: number, m: number, rnd: RandomFn): [number, number][] | null {
  const edges: [number, number][] = [[0, 0]];
  let a = 0;
  let b = 0;
  while (a < n - 1 || b < m - 1) {
    const passos: ('a' | 'b' | 'ab')[] = [];
    if (a < n - 1) passos.push('a');
    if (b < m - 1) passos.push('b');
    if (a < n - 1 && b < m - 1) passos.push('ab');
    const p = passos[Math.floor(rnd() * passos.length)];
    if (p !== 'b') a++;
    if (p !== 'a') b++;
    edges.push([a, b]);
  }
  const saida = new Array(n).fill(0);
  for (const [x] of edges) saida[x]++;
  return saida.every((d) => d >= 1 && d <= 2) ? edges : null;
}

/** Caminho (camada 1 → 5) com menos nós de combate/elite — programação dinâmica. */
export function pathWithFewestCombats(camadas: MapNode[][], byId: Map<string, MapNode>): { min: number; caminho: MapNode[] } {
  const custo = new Map<string, number>();
  const anterior = new Map<string, string | null>();
  for (const n of camadas[0]) {
    custo.set(n.id, isCombat(n.tipo) ? 1 : 0);
    anterior.set(n.id, null);
  }
  for (const camada of camadas.slice(0, -1)) {
    for (const n of camada) {
      for (const id of n.saidas) {
        const prox = byId.get(id);
        if (!prox) continue;
        const c = custo.get(n.id)! + (isCombat(prox.tipo) ? 1 : 0);
        if (!custo.has(id) || c < custo.get(id)!) {
          custo.set(id, c);
          anterior.set(id, n.id);
        }
      }
    }
  }
  let fim = camadas[camadas.length - 1][0];
  for (const n of camadas[camadas.length - 1]) if (custo.get(n.id)! < custo.get(fim.id)!) fim = n;
  const caminho: MapNode[] = [];
  for (let id: string | null = fim.id; id; id = anterior.get(id) ?? null) caminho.unshift(byId.get(id)!);
  return { min: custo.get(fim.id)!, caminho };
}

export function findNode(mapa: ChapterMap, id: string): MapNode | undefined {
  if (mapa.chefe.id === id) return mapa.chefe;
  for (const camada of mapa.camadas) {
    const n = camada.find((x) => x.id === id);
    if (n) return n;
  }
  return undefined;
}

/** Nós que o jogador pode escolher agora: camada 1 no início do capítulo, senão as saídas do nó atual. */
export function nextChoices(mapa: ChapterMap, atualId: string | null): MapNode[] {
  if (!atualId) return mapa.camadas[0];
  const atual = findNode(mapa, atualId);
  return (atual?.saidas ?? []).map((id) => findNode(mapa, id)!).filter(Boolean);
}
