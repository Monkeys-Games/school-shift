// Constantes globais e vocabulário fechado do jogo.
// IMPORTANTE: este arquivo não importa nada — ele é lido também por tools/validate-data.ts (Node puro).

/** Resolução interna (GDD 14.2: HUD desenhada em 480×270; embed do itch.io em 960×540). */
export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 270;
export const VIEW_WIDTH = 640;
export const VIEW_HEIGHT = 360;

export const CHARACTER_ART_DENSITY = 2;
export const HERO_CALLOUT_OFFSET_Y = 34;

export const SCENE_KEYS = {
  boot: 'Boot',
  preload: 'Preload',
  title: 'Title',
  classroom: 'Classroom',
  map: 'Map',
  boletim: 'Boletim',
  world: 'World',
  hud: 'Hud',
  runEnd: 'RunEnd',
  options: 'Options',
  credits: 'Credits',
  controls: 'Controls',
  collection: 'Collection',
} as const;

/** Eras de ação. O Presente (sala de aula) não é uma era — é um estado de tempo. */
export const ERAS = ['PASSADO', 'FUTURO'] as const;
export type Era = (typeof ERAS)[number];
export const FINAL_SCENE_ERA = 'FINAL';

/** GDD 7.1 — 5 tags = 5 matérias. */
export const TAGS = ['bravura', 'engenho', 'astucia', 'coracao', 'caos'] as const;
export type Tag = (typeof TAGS)[number];

export type TagShape = 'triangulo' | 'quadrado' | 'losango' | 'circulo' | 'xis';

export const TAG_INFO: Record<Tag, { nome: string; materia: string; cor: number; forma: TagShape }> = {
  bravura: { nome: 'Bravura', materia: 'Educação Física', cor: 0xd9473f, forma: 'triangulo' },
  engenho: { nome: 'Engenho', materia: 'Ciências', cor: 0x3f7fd9, forma: 'quadrado' },
  astucia: { nome: 'Astúcia', materia: 'Matemática', cor: 0x4fb06d, forma: 'losango' },
  coracao: { nome: 'Coração', materia: 'Artes', cor: 0xe07ab8, forma: 'circulo' },
  caos: { nome: 'Caos', materia: 'Química', cor: 0x8a5cd6, forma: 'xis' },
};

export const RARIDADES = ['comum', 'raro', 'epico', 'lendario'] as const;
export type Raridade = (typeof RARIDADES)[number];

export const RARIDADE_INFO: Record<Raridade, { nome: string; cor: number }> = {
  comum: { nome: 'Comum', cor: 0xf2efe6 },
  raro: { nome: 'Raro', cor: 0x6fa8ff },
  epico: { nome: 'Épico', cor: 0xb57cff },
  lendario: { nome: 'Lendário', cor: 0xf2c14e },
};

/**
 * GDD 15.3 — gatilhos de buff. A lista "fechada para a jam" do GDD não cobre alguns buffs do
 * catálogo 7.2; os marcados com (+) foram acrescentados aqui e precisam de validação do time.
 */
export const BUFF_TRIGGERS = [
  'passivo',
  'party:swapIn',
  'player:hit',
  'player:crit',
  'player:dash',
  'player:damaged',
  'player:lethal',
  'player:idle1s',
  'player:skill', // (+) B09 Torre Portátil
  'party:heroDown', // (+) B19 Segunda Chance
  'enemy:killed',
  'room:enter',
  'room:cleared',
  'time:shiftRequested',
] as const;
export type BuffTrigger = (typeof BUFF_TRIGGERS)[number];

export const BUFF_EFFECTS = [
  'modStat',
  'heal',
  'shield',
  'spawnTurret',
  'explosion',
  'reflect',
  'rewind',
  'gizGain',
  'currencyGain',
  'rouletteExtraPointer',
  'spawnDecoy', // (+) B14 Sombra no Dash
  'revive', // (+) B19 Segunda Chance
  'selfDamage', // (+) B23 Pacto do Giz
] as const;
export type BuffEffectType = (typeof BUFF_EFFECTS)[number];

/** Atributos que um efeito `modStat` pode alterar. */
export const STATS = [
  'dano',
  'danoMelee',
  'danoProjetil',
  'hpMax',
  'critChance',
  'velocidade',
  'cdDash',
  'cdTroca',
  'ricochetes',
  'regenEspera',
  'reducaoDano',
  'gizGanho',
] as const;
export type Stat = (typeof STATS)[number];

export const SAVE_KEY = 'shift.save.v1';

/** Paleta base de placeholders (GDD 11.2). */
export const COLORS = {
  giz: 0xf2efe6,
  lousa: 0x1f3a2e,
  lousaBorda: 0x6b4a2b,
  noite: 0x0e1116,
  passado: 0x8a5a2b,
  passadoChao: 0x3b2f24,
  futuro: 0x1fb5c9,
  futuroChao: 0x141b2e,
  perigo: 0xd9473f,
  dourado: 0xf2c14e,
} as const;
