// Ponto único de acesso ao conteúdo data-driven. Cenas narrativas são carregadas por glob:
// basta soltar um novo .json em src/data/scenes/ para ele entrar no jogo.
import heroesJson from './heroes.json';
import buffsJson from './buffs.json';
import moralsJson from './morals.json';
import enemyBuffsJson from './enemyBuffs.json';
import enemiesJson from './enemies.json';
import bossesJson from './bosses.json';
import synergiesJson from './synergies.json';
import creditsJson from './credits.json';
import endingsJson from './endings.json';
import linesJson from './lines.json';
import mapJson from './map.json';
import tutorialJson from './tutorial.json';
import type { Era } from '@/config/constants';
import { localized } from '@/core/i18n';
import type {
  BuffDef,
  CreditDef,
  EndingDef,
  EndingId,
  EnemyBuffDef,
  EnemyDef,
  HeroDef,
  HeroId,
  MapTexts,
  MoralDef,
  NarrativeScene,
  RoomTemplate,
  SceneLines,
  SynergyDef,
  TutorialTexts,
} from './types';

export const HEROES = localized(heroesJson) as HeroDef[];
export const BUFFS = localized(buffsJson) as BuffDef[];
export const MORALS = localized(moralsJson) as MoralDef[];
export const ENEMY_BUFFS = localized(enemyBuffsJson) as EnemyBuffDef[];
export const ENEMIES = localized(enemiesJson) as EnemyDef[];
export const BOSSES = localized(bossesJson) as EnemyDef[];
export const SYNERGIES = localized(synergiesJson) as SynergyDef[];
export const CREDITS = localized(creditsJson) as CreditDef[];
export const ENDINGS = localized(endingsJson) as EndingDef[];
export const LINES = localized(linesJson) as SceneLines;
export const MAP_TEXTS = localized(mapJson) as MapTexts;
export const TUTORIAL_TEXTS = localized(tutorialJson) as TutorialTexts;

const sceneModules = import.meta.glob<NarrativeScene>('./scenes/*.json', { eager: true, import: 'default' });
export const NARRATIVE_SCENES: NarrativeScene[] = Object.values(sceneModules).map((scene) => localized(scene));

const roomModules = import.meta.glob<RoomTemplate>('./rooms/*.json', { eager: true, import: 'default' });
export const ROOMS: RoomTemplate[] = Object.values(roomModules);
export const COMBAT_LAYOUTS = ROOMS.filter((r) => r.tipo === 'combate').map((r) => r.id);

export function room(id: string): RoomTemplate {
  const r = ROOMS.find((x) => x.id === id);
  if (!r) throw new Error(`Sala desconhecida: ${id}`);
  return r;
}

const heroById = new Map(HEROES.map((h) => [h.id, h]));
export function hero(id: HeroId): HeroDef {
  const h = heroById.get(id);
  if (!h) throw new Error(`Herói desconhecido: ${id}`);
  return h;
}

export function buff(id: string): BuffDef | undefined {
  return BUFFS.find((b) => b.id === id);
}

export function ending(id: EndingId): EndingDef | undefined {
  return ENDINGS.find((e) => e.id === id);
}

export function moral(id: string): MoralDef | undefined {
  return MORALS.find((m) => m.id === id);
}

export function enemy(id: string): EnemyDef {
  const e = ENEMIES.find((x) => x.id === id) ?? BOSSES.find((x) => x.id === id);
  if (!e) throw new Error(`Inimigo desconhecido: ${id}`);
  return e;
}

/**
 * Turma ativa. O GDD confirma 8 alunos, mas a capacidade de arte (F19) está em aberto:
 * o primeiro corte recomendado é Tati e Jonas (turma de 6). Para cortar, remova-os daqui.
 */
export const TURMA: HeroId[] = ['cida', 'kenji', 'livia', 'duda', 'bene', 'rafa', 'tati', 'jonas'];

/** Party fixa da primeira run / tutorial (GDD 7.6 Cena 0: 1 tank, 1 à distância, 1 controle, 1 corpo a corpo). */
export const PARTY_TUTORIAL: HeroId[] = ['cida', 'kenji', 'livia', 'duda'];

/** Chefe do capítulo (GDD 4.2): Cap. 1/2 pela era; Cap. 3 é sempre O Apagador. */
export function bossFor(capitulo: number, era: Era): EnemyDef {
  const id = capitulo === 3 ? 'B3' : era === 'PASSADO' ? 'B1' : 'B2';
  return BOSSES.find((b) => b.id === id)!;
}
