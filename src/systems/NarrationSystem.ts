// GDD 7.6 (nota de produção) — monta as opções de uma cena narrativa:
// (1) lista os alunos na carteira; (2) gera duplas distintas, preferindo alunos cuja tag favorita é
// a tag da opção; (3) descarta opções cuja Moral já esteja ativa na run (F12).
import { BALANCE } from '@/config/balance';
import { FINAL_SCENE_ERA, type Tag } from '@/config/constants';
import { carteira, type RunState } from '@/core/RunState';
import { isFinalChapter } from '@/core/runEnding';
import { shuffle, type RandomFn } from '@/core/Rng';
import { drawWeightedTeams, type TeamWeight } from '@/core/teamDraw';
import type { HeroDef, HeroId, NarrativeOption, NarrativeScene } from '@/data/types';
import { planRecomposition } from './PartySystem';

export type Lineup = { kind: 'keep' } | { kind: 'pair'; pair: [HeroId, HeroId] } | { kind: 'team'; team: HeroId[] };

export type OpeningKind = 'runStart' | 'chapterStart';

export interface BuiltOption {
  texto: string;
  pista: string | null;
  tag: Tag;
  exagero: 0 | 1 | 2;
  moral: string;
  lineup: Lineup;
}

export interface BuiltScene {
  id: string;
  abertura: string;
  opcoes: BuiltOption[];
}

const PISTA = /__(.+?)__/;
const NAMED_IN_STORY = 2;
const KEEP: Lineup = { kind: 'keep' };

export class NarrationSystem {
  constructor(
    private scenes: readonly NarrativeScene[],
    private heroDef: (id: HeroId) => HeroDef,
    private partyHasPair: (party: readonly HeroId[]) => boolean = () => true,
    private teamWeight: TeamWeight = () => 1,
  ) {}

  build(run: RunState, rnd: RandomFn, maxOpcoes = 3, opening: OpeningKind | null = null): BuiltScene {
    const cena = this.pickScene(run, rnd, opening);
    if (carteira(run).length < 2) throw new Error('A carteira precisa de pelo menos 2 alunos');

    const stories = pickStories(cena, run, maxOpcoes, opening !== null);
    const lineups = this.lineupsFor(run, rnd, stories, opening);
    return {
      id: cena.id,
      abertura: cena.abertura,
      opcoes: stories.map((story, i) => this.option(run, rnd, story, lineups[i])),
    };
  }

  aplicarEscolha(run: RunState, cenaId: string, opcao: BuiltOption): void {
    if (!run.morais.includes(opcao.moral)) run.morais.push(opcao.moral);
    if (!run.cenasUsadas.includes(cenaId)) run.cenasUsadas.push(cenaId);
  }

  private lineupsFor(run: RunState, rnd: RandomFn, stories: NarrativeOption[], opening: OpeningKind | null): Lineup[] {
    if (opening === 'runStart') return [KEEP, ...this.randomTeams(run, rnd, stories.length - 1)];
    const pairs = shuffle(rnd, this.pairsKeepingSynergy(run, allPairs(carteira(run))));
    const used = new Set<string>();
    const pairLineup = (story: NarrativeOption): Lineup => ({ kind: 'pair', pair: this.pickPair(pairs, used, story.tag) });
    if (opening === 'chapterStart') return [KEEP, ...stories.slice(1).map(pairLineup)];
    return stories.map(pairLineup);
  }

  private randomTeams(run: RunState, rnd: RandomFn, count: number): Lineup[] {
    const teams = drawWeightedTeams(run.turma, BALANCE.party.tamanho, count, [run.party], this.teamWeight, rnd);
    return teams.map((team) => ({ kind: 'team', team }));
  }

  private option(run: RunState, rnd: RandomFn, story: NarrativeOption, lineup: Lineup): BuiltOption {
    const [a, b] = this.namedInStory(run, rnd, story.tag, lineup).map((id) => this.heroDef(id).nome);
    const filled = story.texto.replaceAll('{a}', a).replaceAll('{b}', b);
    return {
      texto: filled.replace(/__(.+?)__/g, '$1'),
      pista: PISTA.exec(filled)?.[1] ?? null,
      tag: story.tag,
      exagero: story.exagero,
      moral: story.moral,
      lineup,
    };
  }

  private namedInStory(run: RunState, rnd: RandomFn, tag: Tag, lineup: Lineup): HeroId[] {
    if (lineup.kind === 'pair') return lineup.pair;
    const members = lineup.kind === 'team' ? lineup.team : run.party;
    const fans = (id: HeroId) => (this.heroDef(id).tagFavorita === tag ? 1 : 0);
    return [...shuffle(rnd, members)].sort((x, y) => fans(y) - fans(x)).slice(0, NAMED_IN_STORY);
  }

  private pairsKeepingSynergy(run: RunState, candidates: [HeroId, HeroId][]): [HeroId, HeroId][] {
    const keeping = candidates.filter((pair) => this.partyHasPair(planRecomposition(run, pair).party));
    return keeping.length > 0 ? keeping : candidates;
  }

  private pickScene(run: RunState, rnd: RandomFn, opening: OpeningKind | null): NarrativeScene {
    const available = this.scenes.filter((s) => isSceneAvailable(s, run));
    const pool = available.length > 0 ? available : [...this.scenes];
    const isUnused = (scene: NarrativeScene) => !run.cenasUsadas.includes(scene.id);
    const finalOpening = opening !== null && isFinalChapter(run.capitulo) ? pool.find((s) => isFinalScene(s) && isUnused(s)) : undefined;
    if (finalOpening) return finalOpening;
    const regular = pool.filter((s) => !isFinalScene(s));
    const drawPool = regular.length > 0 ? regular : pool;
    const unused = drawPool.filter(isUnused);
    const candidates = unused.length > 0 ? unused : drawPool;
    return candidates[Math.floor(rnd() * candidates.length)];
  }

  /** Prefere par ainda não usado com mais alunos que amam a tag; com carteira de 2, repete o único par. */
  private pickPair(pares: [HeroId, HeroId][], usados: Set<string>, tag: Tag): [HeroId, HeroId] {
    const livres = pares.filter((p) => !usados.has(p.join('+')));
    const lista = livres.length > 0 ? livres : pares;
    let melhor = lista[0];
    let melhorScore = -1;
    for (const par of lista) {
      const score = par.filter((id) => this.heroDef(id).tagFavorita === tag).length;
      if (score > melhorScore) {
        melhor = par;
        melhorScore = score;
      }
    }
    usados.add(melhor.join('+'));
    return melhor;
  }
}

const MIN_STORIES = 2;

function pickStories(cena: NarrativeScene, run: RunState, max: number, fillAllSlots: boolean): NarrativeOption[] {
  const isFresh = (story: NarrativeOption) => !run.morais.includes(story.moral);
  const fresh = cena.opcoes.filter(isFresh);
  const minimum = fillAllSlots ? max : MIN_STORIES;
  if (fresh.length >= minimum) return fresh.slice(0, max);
  return [...fresh, ...cena.opcoes.filter((story) => !isFresh(story))].slice(0, max);
}

function allPairs(ids: HeroId[]): [HeroId, HeroId][] {
  const out: [HeroId, HeroId][] = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) out.push([ids[i], ids[j]]);
  }
  return out;
}

function isFinalScene(scene: NarrativeScene): boolean {
  return scene.era === FINAL_SCENE_ERA;
}

export function isSceneAvailable(scene: NarrativeScene, run: RunState): boolean {
  if (isFinalScene(scene)) return isFinalChapter(run.capitulo);
  return isFinalChapter(run.capitulo) || scene.era === run.era;
}
