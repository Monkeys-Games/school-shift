// Tipos dos JSONs de conteúdo (data-driven, GDD 15.3). tools/validate-data.ts valida os arquivos.
import type { BuffEffectType, BuffTrigger, Era, FINAL_SCENE_ERA, Raridade, Stat, Tag } from '@/config/constants';
import type { OnboardingHint } from '@/core/onboarding';
import type { NodeType } from '@/systems/MapGenerator';

export type HeroId = 'cida' | 'kenji' | 'livia' | 'duda' | 'bene' | 'rafa' | 'tati' | 'jonas';

export interface HeroAttack {
  tipo: 'melee' | 'projetil';
  dano: number;
  /** Segundos entre ataques. */
  cadencia: number;
  /** Alcance em px (melee: raio do arco; projétil: distância máxima). */
  alcance: number;
}

export interface HeroDef {
  id: HeroId;
  nome: string;
  arquetipo: string;
  papel: string;
  tagFavorita: Tag;
  hp: number;
  velocidade: number;
  /** Cor do placeholder até a arte chegar. */
  cor: string;
  ataque: HeroAttack;
  habilidade: { nome: string; cdS: number; descricao: string };
  entrada: { nome: string; descricao: string };
  figurino: Record<Era, string>;
  falas: { chamado: string; positiva: string; negativa: string };
}

export type SynergyLevel = 'par' | 'trio' | 'quarteto';

export const ANY_HERO = '*';

export interface SynergyDef {
  id: string;
  nome: string;
  nivel: SynergyLevel;
  corrente: (HeroId | typeof ANY_HERO)[];
  duracaoMs: number;
  valor: number;
  atordoamentoMs?: number;
  raio?: number;
  efeitoMs?: number;
  danoPorSegundo?: number;
  lento?: number;
  multDuracaoTrio?: number;
  multRaioTrio?: number;
  descricao: string;
}

export interface BuffEffect {
  tipo: BuffEffectType;
  stat?: Stat;
  op?: 'add' | 'mul';
  valor?: number;
  /** Segundos; ausente = permanente enquanto o buff existir. */
  duracao?: number;
  acumulaAte?: number;
  chance?: number;
  raio?: number;
  condicao?: string;
  [extra: string]: unknown;
}

export interface BuffDef {
  id: string;
  nome: string;
  tag: Tag;
  raridade: Raridade;
  max: number;
  visivel: true;
  descricao: string;
  gatilho: BuffTrigger;
  efeitos: BuffEffect[];
}

export interface CreditDef {
  nome: string;
  funcao: string;
}

export type EndingId = 'fimDaAula' | 'derrota';

export interface EndingDef {
  id: EndingId;
  titulo: string;
  linhas: string[];
}

export interface MoralDef {
  id: string;
  nome: string;
  tipo: 'moral';
  visivel: false;
  revelar: 'primeiroDisparo';
  icone: 'espada' | 'escudo' | 'coracao' | 'moeda' | 'relogio';
  descricao: string;
  gatilho: BuffTrigger;
  efeitos: BuffEffect[];
}

export interface EnemyBuffDef {
  id: string;
  nome: string;
  tag: Tag;
  /** Valores por raridade: [comum, raro, épico, lendário]. */
  valores: [number, number, number, number];
  descricao: string;
  manifestacao: string;
}

export interface EnemyDef {
  id: string;
  artId?: string;
  arquetipo: string;
  elite: boolean;
  skin: Record<Era, string>;
  hp: number;
  dano: number;
  velocidade: number;
  custo: number;
  comportamento: string;
  derrota?: string;
}

export interface NarrativeOption {
  /** Texto com {a} e {b} para a dupla e __pista__ sublinhada a giz. */
  texto: string;
  tag: Tag;
  exagero: 0 | 1 | 2;
  moral: string;
}

export interface NarrativeScene {
  id: string;
  era: Era | typeof FINAL_SCENE_ERA;
  abertura: string;
  opcoes: NarrativeOption[];
}

/**
 * Template de sala (GDD 9.4). Grade de 30×17 tiles de 16 px (sala Média, 1 tela). A borda de 1 tile é
 * parede implícita; entrada à esquerda e saída à direita na linha 8. Enquanto não há mapas do Tiled,
 * os templates vêm de src/data/rooms/*.json com os mesmos conceitos das camadas `paredes`/`spawns`.
 */
export interface RoomTemplate {
  id: string;
  tipo: 'combate' | 'arena' | 'vazia';
  /** Em tiles. `baixo` bloqueia movimento; `alto` bloqueia movimento e projéteis. */
  obstaculos: { x: number; y: number; w: number; h: number; tipo: 'baixo' | 'alto' }[];
  /** Pontos de spawn em tiles [x, y]. */
  spawns: [number, number][];
}

export interface PresentLines {
  boasVindas: string;
  eras: Record<Era, string>;
  revelacao: string;
  reacaoRevelacao: string;
  equipeNova: string;
  voluntarios: string;
  mesmaTurma: string;
  salvoPeloSinal: string;
  dupla: string;
  freioRoleta: string;
  cartasGanhas: string;
  turmaGanhou: string;
  vilaoGanhou: string;
  guardarCartas: string;
  escolherEra: string;
  escolherHistoria: string;
  previaEntra: string;
  previaEntram: string;
  previaSai: string;
  previaSaem: string;
  previaMesmaTurma: string;
}

export interface ActionLines {
  mareVirou: string;
  reacaoMoral: string;
  gizEsfarelou: string;
  recarga: string;
  refrao: string;
  trocaLivre: string;
  trocasLivres: string;
  refraoCurto: string;
}

export interface SceneLines {
  presente: PresentLines;
  acao: ActionLines;
}

export interface MapTexts {
  nos: Record<NodeType, { nome: string; descricao: string }>;
  instrucao: string;
  loja: { nome: Record<Era, string>; saldo: string; marmita: string; gizNovo: string; sair: string; semNotas: string; vendido: string; esgotado: string };
  recreio: { titulo: string; texto: string; descansar: string; estudar: string; nadaParaEstudar: string };
  evento: { titulo: Record<Era, string>; texto: Record<Era, string>; aceitar: string; recusar: string };
}

export interface TutorialTexts {
  controles: ControlTexts;
  guias: GuideTexts;
  dicas: Record<OnboardingHint, string>;
  teclasDeAderencia: {
    abertura: string;
    usar: string;
    usarTroca: string;
    usarAula: string;
    semTecla: string;
    acaoTroca: string;
    acaoAula: string;
  };
}

export type ControlLabel =
  | 'escolher'
  | 'confirmar'
  | 'mover'
  | 'atacar'
  | 'habilidade'
  | 'dash'
  | 'trocar'
  | 'aula'
  | 'pausa'
  | 'ocultar'
  | 'guia'
  | 'colecao';

export interface ControlTexts {
  titulo: string;
  mostrar: string;
  clique: string;
  cliqueDireito: string;
  acoes: Record<ControlLabel, string>;
}

export const GUIDE_IDS = ['aula', 'roleta', 'cartas', 'mapa', 'salas', 'buffs', 'chefe'] as const;
export type GuideId = (typeof GUIDE_IDS)[number];

export interface GuideText {
  titulo: string;
  linhas: string[];
}

export type GuideTexts = { rodape: string; rodapeProxima: string } & Record<GuideId, GuideText>;
