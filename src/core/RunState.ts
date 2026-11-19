// GDD 15.3 — dados da run num objeto simples e serializável. Sistemas mudam o estado e emitem
// eventos; cenas só desenham. Nada aqui depende de Phaser.
import { BALANCE } from '@/config/balance';
import type { Era, Raridade } from '@/config/constants';
import type { HeroDef, HeroId } from '@/data/types';
import type { ChapterMap } from '@/systems/MapGenerator';

export interface HeroRunData {
  id: HeroId;
  hp: number;
  hpMax: number;
  /** Ordem em que entrou na história (maior = mais recente). Usado na regra de recomposição. */
  entrouEm: number;
  /** Relógio (ms) em que a Habilidade de Entrada fica disponível de novo. */
  entradaProntaEm: number;
  /** Relógio (ms) em que a Habilidade (clique direito / K) fica disponível de novo. */
  habilidadeProntaEm: number;
}

export interface RunState {
  version: 1;
  seed: string;
  capitulo: 1 | 2 | 3;
  /** Era atual da ação. null antes da escolha na Aula de Abertura. */
  era: Era | null;
  eraInicial: Era | null;
  giz: number;
  sinalUsado: boolean;
  visitasNoCapitulo: number;
  /** Contador de salas visitadas na run (telemetria/Boletim). */
  sala: number;

  /** Mapa do capítulo atual (GDD 9.3). null = ainda não gerado. */
  mapa: ChapterMap | null;
  /** Nó do mapa onde o grupo está. null = início do capítulo (antes da camada 1). */
  noAtual: string | null;
  /** Camada do nó atual (0 = início, 6 = chefe). */
  camada: number;
  /** Ids dos nós já visitados no capítulo, em ordem. */
  caminho: string[];

  turma: HeroId[];
  /** Os 4 alunos na história. A ordem é a ordem do ciclo do Right Shift. */
  party: HeroId[];
  /** Índice em `party` do aluno em campo. */
  ativo: number;
  heroes: Record<HeroId, HeroRunData>;
  contadorEntrada: number;

  /** Buffs do jogador: id → pilhas. Globais da party (DA-09). */
  buffs: Record<string, number>;
  /** Morais ocultas ativas (ids) e quais já foram reveladas. */
  morais: string[];
  moraisReveladas: string[];
  /** Buffs do vilão no capítulo atual (zeram no Boletim, DA-10). */
  enemyBuffs: { id: string; raridade: Raridade }[];
  cenasUsadas: string[];

  xp: number;
  notas: number;
  abates: number;
}

export interface CreateRunOptions {
  seed: string;
  turma: HeroDef[];
  partyInicial: HeroId[];
}

export function createRunState({ seed, turma, partyInicial }: CreateRunOptions): RunState {
  if (partyInicial.length !== BALANCE.party.tamanho) {
    throw new Error(`A party inicial precisa de ${BALANCE.party.tamanho} alunos`);
  }
  const heroes = {} as Record<HeroId, HeroRunData>;
  for (const def of turma) {
    heroes[def.id] = { id: def.id, hp: def.hp, hpMax: def.hp, entrouEm: 0, entradaProntaEm: 0, habilidadeProntaEm: 0 };
  }
  let contador = 0;
  for (const id of partyInicial) {
    if (!heroes[id]) throw new Error(`Aluno ${id} não está na turma`);
    heroes[id].entrouEm = ++contador;
  }

  return {
    version: 1,
    seed,
    capitulo: 1,
    era: null,
    eraInicial: null,
    giz: 0,
    sinalUsado: false,
    visitasNoCapitulo: 0,
    sala: 0,
    mapa: null,
    noAtual: null,
    camada: 0,
    caminho: [],
    turma: turma.map((t) => t.id),
    party: [...partyInicial],
    ativo: 0,
    heroes,
    contadorEntrada: contador,
    buffs: {},
    morais: [],
    moraisReveladas: [],
    enemyBuffs: [],
    cenasUsadas: [],
    xp: 0,
    notas: 0,
    abates: 0,
  };
}

/** Alunos na carteira (fora da party). */
export function carteira(run: RunState): HeroId[] {
  return run.turma.filter((id) => !run.party.includes(id));
}

export function activeHeroId(run: RunState): HeroId {
  return run.party[run.ativo];
}

/**
 * Boletim → próximo capítulo (GDD 3.1 Q1, DA-10): Cap. 2 na era oposta à escolhida na abertura;
 * Cap. 3 (Convergência) começa na era inicial e alterna a cada retorno do Presente.
 * Buffs do vilão e o mapa zeram.
 */
export function advanceChapter(run: RunState): void {
  if (run.capitulo >= 3) return;
  run.capitulo = (run.capitulo + 1) as 2 | 3;
  const inicial = run.eraInicial ?? 'PASSADO';
  run.era = run.capitulo === 2 ? (inicial === 'PASSADO' ? 'FUTURO' : 'PASSADO') : inicial;
  run.enemyBuffs = [];
  run.visitasNoCapitulo = 0;
  run.mapa = null;
  run.noAtual = null;
  run.camada = 0;
  run.caminho = [];
}

export function isAlive(run: RunState, id: HeroId): boolean {
  return run.heroes[id].hp > 0;
}
