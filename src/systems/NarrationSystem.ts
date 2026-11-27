// GDD 7.6 (nota de produção) — monta as opções de uma cena narrativa:
// (1) lista os alunos na carteira; (2) gera duplas distintas, preferindo alunos cuja tag favorita é
// a tag da opção; (3) descarta opções cuja Moral já esteja ativa na run (F12).
import type { Tag } from '@/config/constants';
import { activeHeroId, carteira, type RunState } from '@/core/RunState';
import { shuffle, type RandomFn } from '@/core/Rng';
import type { HeroDef, HeroId, NarrativeScene } from '@/data/types';
import { planRecomposition } from './PartySystem';

export interface BuiltOption {
  texto: string;
  /** Expressão sublinhada a giz (pista da Moral), ou null. */
  pista: string | null;
  tag: Tag;
  exagero: 0 | 1 | 2;
  moral: string | null;
  dupla: [HeroId, HeroId] | null;
}

export interface OpeningRules {
  keepPartyText: string;
  grantMorals: boolean;
}

export interface BuiltScene {
  id: string;
  abertura: string;
  opcoes: BuiltOption[];
}

const PISTA = /__(.+?)__/;
const KEEP_PARTY_EXAGERO = 0;
const PARTY_PLACEHOLDER = '{party}';

export class NarrationSystem {
  constructor(
    private scenes: readonly NarrativeScene[],
    private heroDef: (id: HeroId) => HeroDef,
    private partyHasPair: (party: readonly HeroId[]) => boolean = () => true,
  ) {}

  /** Escolhe uma cena da era atual ainda não usada e monta até `maxOpcoes` opções. */
  build(run: RunState, rnd: RandomFn, maxOpcoes = 3, opening: OpeningRules | null = null): BuiltScene {
    const cena = this.pickScene(run, rnd);
    const naCarteira = carteira(run);
    if (naCarteira.length < 2) throw new Error('A carteira precisa de pelo menos 2 alunos');

    let opcoes = cena.opcoes.filter((o) => !run.morais.includes(o.moral));
    if (opcoes.length < 2) opcoes = [...cena.opcoes]; // todas as Morais já ativas: não trava a cena
    opcoes = opcoes.slice(0, opening ? maxOpcoes - 1 : maxOpcoes);
    const grantMorals = opening?.grantMorals ?? true;

    const pares = shuffle(rnd, this.pairsKeepingSynergy(run, allPairs(naCarteira)));
    const usados = new Set<string>();

    const pairOptions = opcoes.map((o): BuiltOption => {
      const dupla = this.pickPair(pares, usados, o.tag);
      const [a, b] = dupla.map((id) => this.heroDef(id).nome);
      const preenchido = o.texto.replaceAll('{a}', a).replaceAll('{b}', b);
      return {
        texto: preenchido.replace(/__(.+?)__/g, '$1'),
        pista: grantMorals ? (PISTA.exec(preenchido)?.[1] ?? null) : null,
        tag: o.tag,
        exagero: o.exagero,
        moral: grantMorals ? o.moral : null,
        dupla,
      };
    });

    return {
      id: cena.id,
      abertura: cena.abertura,
      opcoes: opening ? [this.keepPartyOption(run, opening), ...pairOptions] : pairOptions,
    };
  }

  /** Registra a escolha na run (Moral oculta ativa, cena usada). */
  aplicarEscolha(run: RunState, cenaId: string, opcao: BuiltOption): void {
    if (opcao.moral && !run.morais.includes(opcao.moral)) run.morais.push(opcao.moral);
    if (!run.cenasUsadas.includes(cenaId)) run.cenasUsadas.push(cenaId);
  }

  private keepPartyOption(run: RunState, opening: OpeningRules): BuiltOption {
    const names = run.party.map((id) => this.heroDef(id).nome);
    return {
      texto: opening.keepPartyText.replaceAll(PARTY_PLACEHOLDER, joinNames(names)),
      pista: null,
      tag: this.heroDef(activeHeroId(run)).tagFavorita,
      exagero: KEEP_PARTY_EXAGERO,
      moral: null,
      dupla: null,
    };
  }

  private pairsKeepingSynergy(run: RunState, candidates: [HeroId, HeroId][]): [HeroId, HeroId][] {
    const keeping = candidates.filter((pair) => this.partyHasPair(planRecomposition(run, pair).party));
    return keeping.length > 0 ? keeping : candidates;
  }

  private pickScene(run: RunState, rnd: RandomFn): NarrativeScene {
    const daEra = this.scenes.filter((s) =>
      run.capitulo === 3 ? true : s.era === run.era || s.era === 'QUALQUER',
    );
    const pool = daEra.length > 0 ? daEra : [...this.scenes];
    const novas = pool.filter((s) => !run.cenasUsadas.includes(s.id));
    const lista = novas.length > 0 ? novas : pool;
    return lista[Math.floor(rnd() * lista.length)];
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

function allPairs(ids: HeroId[]): [HeroId, HeroId][] {
  const out: [HeroId, HeroId][] = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) out.push([ids[i], ids[j]]);
  }
  return out;
}

function joinNames(names: string[]): string {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}
