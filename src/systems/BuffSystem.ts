// GDD 7 e 15.3 — buffs e Morais data-driven: cada um é GATILHO + EFEITOS (+ CONDIÇÃO opcional).
// Este sistema é um interpretador dos JSONs:
//  - passivos (`gatilho: "passivo"`) e condicionais de estado entram nos multiplicadores (`mul`/`add`);
//  - gatilhos de evento chegam pelo EventBus e aplicam efeitos (temporários, acumuláveis, cura, área…);
//  - Morais são ocultas e se revelam na PRIMEIRA vez que fazem efeito (GDD 3.1 Q3, camada 4).
// Efeitos que precisam do mundo (explosão, torreta, isca, rewind…) vão para um `BuffWorld`, que a
// WorldScene conecta enquanto está ativa. Sem mundo (no Presente), esses efeitos são ignorados.
import { RARIDADES, type Raridade, type Stat } from '@/config/constants';
import type { EventBus } from '@/core/EventBus';
import type { GameEvents } from '@/core/events';
import { activeHeroId, type RunState } from '@/core/RunState';
import { shuffle, type RandomFn } from '@/core/Rng';
import type { BuffDef, BuffEffect, EnemyBuffDef, HeroId, MoralDef } from '@/data/types';
import { computeEnemyMods, type EnemyBuffMods } from './EnemyBuffs';
import type { GizMeter } from './GizMeter';
import type { PartySystem } from './PartySystem';

type Def = BuffDef | MoralDef;

/** Estado do mundo que as condições consultam. A WorldScene fornece; o padrão serve para testes. */
export interface BuffContexto {
  now: number;
  /** Fração de HP do aluno em campo. */
  hpFrac: number;
  /** Alunos vivos na party. */
  vivos: number;
  /** Aluno parado há ≥ 1 s (M02). */
  parado: boolean;
  /** ms desde que o encontro (sala) começou (M12). */
  msNoEncontro: number;
}

/** Dados do golpe sendo calculado (condições que dependem do alvo/atacante). */
export interface StatQuery {
  alvo?: { ref: unknown; controlado: boolean };
  atacanteEliteOuChefe?: boolean;
  /** true = cálculo de verdade (pode revelar Morais); false = só consulta (HUD). */
  real?: boolean;
}

export interface BuffWorld {
  shield(pontos: number): void;
  regenActive(fracao: number, ms: number): void;
  explosion(x: number, y: number, raio: number, dano: number): void;
  reflect(atacante: unknown, dano: number): void;
  spawnTurret(ms: number, dano: number, intervaloMs: number): void;
  spawnDecoy(ms: number): void;
  revive(heroId: HeroId, fracao: number, atrasoMs: number): void;
  /** Volta `segundos` no tempo (posição e HP). Retorna false se não há histórico. */
  rewind(segundos: number): boolean;
  announceMoral(nome: string): void;
}

interface TempMod {
  chave: string;
  fonte: string;
  stat: Stat;
  op: 'add' | 'mul';
  valorPorPilha: number;
  pilhas: number;
  ate: number;
}

interface Persistente {
  stat: Stat;
  op: 'add' | 'mul';
  valor: number;
  pilhas: number;
  max: number;
  capitulo: number;
}

/** Condições que dependem do ESTADO no momento do cálculo (não do evento). */
const CONDICOES_DE_ESTADO = new Set(['hpAbaixo', 'porAlunoVivo', 'parado', 'mesmoAlvo', 'alvoControlado', 'eliteOuChefe']);

/** Gatilhos do JSON ↔ eventos do bus. */
const GATILHOS_DO_BUS = [
  'party:swapIn',
  'player:hit',
  'player:crit',
  'player:dash',
  'player:damaged',
  'player:idle1s',
  'player:skill',
  'party:heroDown',
  'enemy:killed',
  'room:enter',
  'room:cleared',
] as const;

const nomeCondicao = (c: string) => c.split(':')[0];
const argCondicao = (c: string) => Number(c.split(':')[1]);

export interface BuffSystemOptions {
  enemyCatalog?: readonly EnemyBuffDef[];
  /** HP base do aluno (heroes.json), para recalcular o HP máximo com B02/B21. */
  baseHp?: (id: HeroId) => number;
  rnd?: RandomFn;
}

export class BuffSystem {
  private byId: Map<string, Def>;
  private temp: TempMod[] = [];
  private persistentes = new Map<string, Persistente>();
  private mesmoAlvo: { ref: unknown; n: number } = { ref: null, n: 0 };
  private cds = new Map<string, number>();
  private usos = new Map<string, number>();
  private world?: BuffWorld;
  private party?: PartySystem;
  private giz?: GizMeter;
  private contexto: () => BuffContexto = () => ({ now: 0, hpFrac: 1, vivos: 4, parado: false, msNoEncontro: 0 });
  private offs: Array<() => void> = [];
  private rnd: RandomFn;

  constructor(
    private run: RunState,
    private bus: EventBus<GameEvents>,
    catalog: readonly Def[],
    private opts: BuffSystemOptions = {},
  ) {
    this.byId = new Map(catalog.map((b) => [b.id, b]));
    this.rnd = opts.rnd ?? Math.random;
    for (const ev of GATILHOS_DO_BUS) {
      this.offs.push(this.bus.on(ev, ((p: unknown) => this.trigger(ev, (p ?? {}) as Record<string, unknown>)) as never));
    }
    // B23 Pacto do Giz: "cada Left Shift custa…" — só o Left Shift voluntário que deu certo.
    this.offs.push(this.bus.on('time:presentEnter', ({ motivo }) => motivo === 'voluntario' && this.trigger('time:shiftRequested', {})));
    this.offs.push(this.bus.on('buffs:granted', () => this.recomputeHpMax()));
  }

  /** Liga os sistemas da sessão (criados depois, porque eles leem multiplicadores daqui). */
  link(deps: { party: PartySystem; giz: GizMeter }): void {
    this.party = deps.party;
    this.giz = deps.giz;
  }

  attach(world: BuffWorld, contexto: () => BuffContexto): void {
    this.world = world;
    this.contexto = contexto;
  }

  detach(): void {
    this.world = undefined;
  }

  dispose(): void {
    for (const off of this.offs.splice(0)) off();
  }

  // ---------------------------------------------------------------- posse

  stacks(id: string): number {
    return this.run.buffs[id] ?? 0;
  }

  temMoral(id: string): boolean {
    return this.run.morais.includes(id);
  }

  /** Buffs (com pilhas) + Morais ativas. */
  private owned(): { def: Def; pilhas: number; moral: boolean }[] {
    const out: { def: Def; pilhas: number; moral: boolean }[] = [];
    for (const [id, n] of Object.entries(this.run.buffs)) {
      const def = this.byId.get(id);
      if (def && n > 0) out.push({ def, pilhas: n, moral: false });
    }
    for (const id of this.run.morais) {
      const def = this.byId.get(id);
      if (def) out.push({ def, pilhas: 1, moral: true });
    }
    return out;
  }

  /** Concede 1 pilha. Retorna false se o buff não existe ou já está no máximo. */
  grant(id: string): boolean {
    const def = this.byId.get(id);
    if (!def || 'tipo' in def) return false; // Morais não empilham pela roleta
    if (this.stacks(id) >= def.max) return false;
    this.run.buffs[id] = this.stacks(id) + 1;
    return true;
  }

  grantMany(ids: string[]): string[] {
    const ok = ids.filter((id) => this.grant(id));
    if (ok.length > 0) this.bus.emit('buffs:granted', { ids: ok });
    return ok;
  }

  grantEnemy(id: string, raridade: Raridade): void {
    this.run.enemyBuffs.push({ id, raridade });
    this.bus.emit('enemyBuff:granted', { id, raridade });
  }

  /**
   * Recreio (GDD 9.2): +1 nível de raridade num buff aleatório — troca 1 pilha de um buff por outro
   * da mesma tag e raridade seguinte. Retorna null se nenhum buff pode subir.
   */
  upgradeRandom(rnd: RandomFn): { de: BuffDef; para: BuffDef } | null {
    const buffs = [...this.byId.values()].filter((b): b is BuffDef => !('tipo' in b));
    for (const id of shuffle(rnd, Object.keys(this.run.buffs))) {
      const de = buffs.find((b) => b.id === id);
      if (!de) continue;
      const proxRaridade = RARIDADES[RARIDADES.indexOf(de.raridade) + 1];
      if (!proxRaridade) continue;
      const candidatos = buffs.filter((b) => b.tag === de.tag && b.raridade === proxRaridade && this.stacks(b.id) < b.max);
      if (candidatos.length === 0) continue;
      const para = candidatos[Math.floor(rnd() * candidatos.length)];
      this.run.buffs[id]--;
      if (this.run.buffs[id] <= 0) delete this.run.buffs[id];
      this.grant(para.id);
      this.bus.emit('buffs:granted', { ids: [para.id] });
      return { de, para };
    }
    return null;
  }

  enemyMods(): EnemyBuffMods {
    return computeEnemyMods(this.run.enemyBuffs, this.opts.enemyCatalog ?? []);
  }

  // ---------------------------------------------------------------- multiplicadores

  /** Multiplicador final de um atributo: 1 + soma dos `mul` ativos. */
  mul(stat: Stat, q?: StatQuery): number {
    return 1 + this.soma(stat, 'mul', q);
  }

  /** Soma dos `add` ativos. */
  add(stat: Stat, q?: StatQuery): number {
    return this.soma(stat, 'add', q);
  }

  /** Multiplicador de curas recebidas (M08). */
  curaMult(real = true): number {
    let total = 1;
    for (const { def, pilhas, moral } of this.owned()) {
      for (const e of def.efeitos) {
        if (e.tipo !== 'heal' || e.op !== 'mul' || def.gatilho !== 'passivo') continue;
        total += (e.valor ?? 0) * pilhas;
        if (moral && real) this.revelar(def.id);
      }
    }
    return total;
  }

  private soma(stat: Stat, op: 'add' | 'mul', q?: StatQuery): number {
    const ctx = this.contexto();
    let total = 0;
    for (const { def, pilhas, moral } of this.owned()) {
      for (const e of def.efeitos) {
        if (e.tipo !== 'modStat' || e.stat !== stat || e.op !== op) continue;
        let v: number;
        if (e.condicao && CONDICOES_DE_ESTADO.has(nomeCondicao(e.condicao))) {
          v = (e.valor ?? 0) * pilhas * this.fatorCondicao(e, ctx, q);
        } else if (def.gatilho === 'passivo' && !e.condicao && !e.duracao) {
          v = (e.valor ?? 0) * pilhas;
        } else continue;
        if (v === 0) continue;
        total += v;
        if (moral && q?.real) this.revelar(def.id);
      }
    }
    for (const t of this.temp) if (t.stat === stat && t.op === op && t.ate > ctx.now) total += t.valorPorPilha * t.pilhas;
    for (const p of this.persistentes.values()) {
      if (p.stat === stat && p.op === op && p.capitulo === this.run.capitulo) total += p.valor * p.pilhas;
    }
    return total;
  }

  private fatorCondicao(e: BuffEffect, ctx: BuffContexto, q?: StatQuery): number {
    const c = e.condicao!;
    switch (nomeCondicao(c)) {
      case 'hpAbaixo':
        return ctx.hpFrac < argCondicao(c) ? 1 : 0;
      case 'porAlunoVivo':
        return Math.min(ctx.vivos, e.acumulaAte ?? 4);
      case 'parado':
        return ctx.parado ? 1 : 0;
      case 'mesmoAlvo':
        return q?.alvo && q.alvo.ref === this.mesmoAlvo.ref ? Math.min(this.mesmoAlvo.n, e.acumulaAte ?? 10) : 0;
      case 'alvoControlado':
        return q?.alvo?.controlado ? 1 : 0;
      case 'eliteOuChefe':
        return q?.atacanteEliteOuChefe && ctx.msNoEncontro < (e.duracao ?? 8) * 1000 ? 1 : 0;
      default:
        return 0;
    }
  }

  /** Buffs temporários ativos agora (para a HUD). Morais ainda ocultas aparecem como "???". */
  temporariosAtivos(): { nome: string; restaMs: number; pilhas: number }[] {
    const now = this.contexto().now;
    return this.temp
      .filter((t) => t.ate > now)
      .map((t) => {
        const def = this.byId.get(t.fonte);
        const oculta = def && 'tipo' in def && !this.run.moraisReveladas.includes(def.id);
        return { nome: oculta ? '???' : (def?.nome ?? t.fonte), restaMs: t.ate - now, pilhas: t.pilhas };
      });
  }

  // ---------------------------------------------------------------- gatilhos

  trigger(gatilho: string, p: Record<string, unknown>): void {
    const ctx = this.contexto();
    this.temp = this.temp.filter((t) => t.ate > ctx.now);
    if (gatilho === 'party:swapIn' && p.forced) return; // troca forçada (morte) não é "entrar via Right Shift"
    if (gatilho === 'player:hit') this.contarMesmoAlvo(p.alvo);

    for (const { def, pilhas, moral } of this.owned()) {
      def.efeitos.forEach((e, i) => {
        const gat = (e.quando as string | undefined) ?? def.gatilho;
        if (gat !== gatilho) return;
        if (def.gatilho === 'passivo' && !e.quando) return;
        if (e.condicao) {
          if (CONDICOES_DE_ESTADO.has(nomeCondicao(e.condicao))) return; // vale no cálculo, não no evento
          if (!this.condicaoDeEvento(e.condicao, p)) return;
        }
        if (e.chance !== undefined && this.rnd() >= e.chance) return;
        if (typeof e.cd === 'number') {
          const chave = `${def.id}:${i}`;
          if (ctx.now < (this.cds.get(chave) ?? -Infinity)) return;
          this.cds.set(chave, ctx.now + e.cd * 1000);
        }
        if (this.aplicar(def, e, i, pilhas, p, ctx) && moral) this.revelar(def.id);
      });
    }
  }

  private contarMesmoAlvo(alvo: unknown): void {
    if (alvo && alvo === this.mesmoAlvo.ref) this.mesmoAlvo.n++;
    else this.mesmoAlvo = { ref: alvo, n: 1 };
  }

  private condicaoDeEvento(condicao: string, p: Record<string, unknown>): boolean {
    switch (nomeCondicao(condicao)) {
      case 'golpeAcima':
        return typeof p.dano === 'number' && typeof p.hpMax === 'number' && p.dano / p.hpMax > argCondicao(condicao);
      case 'ultimoDaSala':
        return p.ultimoDaSala === true;
      case 'bauOuEvento':
        return p.fonte === 'evento' || p.fonte === 'bau';
      default:
        return false; // ex.: refletidoOuExplosaoInimiga é tratada pela Arena (temMoral('M05'))
    }
  }

  private aplicar(def: Def, e: BuffEffect, i: number, pilhas: number, p: Record<string, unknown>, ctx: BuffContexto): boolean {
    const valor = e.valor ?? 0;
    const x = p.x as number | undefined;
    const y = p.y as number | undefined;
    switch (e.tipo) {
      case 'modStat': {
        if (!e.stat || !e.op) return false;
        if (e.duracao) {
          const chave = `${def.id}:${i}`;
          const atual = this.temp.find((t) => t.chave === chave && t.ate > ctx.now);
          if (atual) {
            atual.pilhas = e.acumulaAte ? Math.min(e.acumulaAte, atual.pilhas + 1) : 1;
            atual.ate = ctx.now + e.duracao * 1000;
          } else {
            this.temp.push({ chave, fonte: def.id, stat: e.stat, op: e.op, valorPorPilha: valor * pilhas, pilhas: 1, ate: ctx.now + e.duracao * 1000 });
          }
          return true;
        }
        if (e.acumulaAte) {
          // Acúmulo até o fim do capítulo (B05 Lenda Viva).
          const chave = `${def.id}:${i}`;
          const atual = this.persistentes.get(chave);
          if (atual && atual.capitulo === this.run.capitulo) atual.pilhas = Math.min(atual.max, atual.pilhas + 1);
          else this.persistentes.set(chave, { stat: e.stat, op: e.op, valor: valor * pilhas, pilhas: 1, max: e.acumulaAte, capitulo: this.run.capitulo });
          return true;
        }
        return false;
      }
      case 'heal': {
        if (e.op === 'mul' || !this.party) return false;
        if (e.alvo === 'party') this.party.healParty(valor * pilhas);
        else if (e.duracao) {
          if (!this.world) return false;
          this.world.regenActive(valor * pilhas, e.duracao * 1000);
        } else {
          const id = activeHeroId(this.run);
          this.party.heal(id, Math.round(this.run.heroes[id].hpMax * valor * pilhas));
        }
        return true;
      }
      case 'shield':
        if (!this.world) return false;
        this.world.shield(valor * pilhas);
        return true;
      case 'explosion': {
        if (!this.world || x === undefined || y === undefined) return false;
        const dano = e.op === 'mul' ? Math.round(((p.dano as number) ?? 0) * valor) : valor * pilhas;
        this.world.explosion(x, y, e.raio ?? 32, dano);
        return true;
      }
      case 'reflect':
        if (!this.world || !p.atacante || typeof p.dano !== 'number') return false;
        this.world.reflect(p.atacante, Math.round(p.dano * valor * pilhas));
        return true;
      case 'spawnTurret':
        if (!this.world) return false;
        this.world.spawnTurret((e.duracao ?? 5) * 1000, valor, ((e.intervalo as number) ?? 0.5) * 1000);
        return true;
      case 'spawnDecoy':
        if (!this.world) return false;
        this.world.spawnDecoy((e.duracao ?? 1.5) * 1000);
        return true;
      case 'revive': {
        const heroId = p.heroId as HeroId | undefined;
        if (!this.world || !heroId) return false;
        const chave = `${def.id}:${this.run.capitulo}:${heroId}`; // 1× por aluno por capítulo
        const max = (e.usos as number) ?? 1;
        if ((this.usos.get(chave) ?? 0) >= max) return false;
        this.usos.set(chave, (this.usos.get(chave) ?? 0) + 1);
        this.world.revive(heroId, valor, ((e.atraso as number) ?? 5) * 1000);
        return true;
      }
      case 'gizGain':
        if (!this.giz) return false;
        this.giz.add(valor * pilhas);
        return true;
      case 'currencyGain':
        if (!valor) return false;
        this.run.notas += valor * pilhas;
        return true;
      case 'selfDamage': {
        const h = this.run.heroes[activeHeroId(this.run)];
        if (h.hp <= 1) return false;
        h.hp = Math.max(1, h.hp - Math.round(h.hpMax * valor));
        return true;
      }
      default:
        return false; // rewind: tryPreventLethal · rouletteExtraPointer: lido pelo Presente
    }
  }

  /** B15 Déjà Vu — golpe letal: volta 3 s no tempo (1× por capítulo). Retorna true se impediu a morte. */
  tryPreventLethal(): boolean {
    if (!this.world) return false;
    for (const { def } of this.owned()) {
      for (const e of def.efeitos) {
        if (e.tipo !== 'rewind') continue;
        const chave = `${def.id}:${this.run.capitulo}`;
        if ((this.usos.get(chave) ?? 0) >= ((e.usosPorCapitulo as number) ?? 1)) continue;
        if (!this.world.rewind(e.valor ?? 3)) continue;
        this.usos.set(chave, (this.usos.get(chave) ?? 0) + 1);
        return true;
      }
    }
    return false;
  }

  // ---------------------------------------------------------------- Morais

  /** Revela uma Moral (1ª vez que age): balão "MORAL DA HISTÓRIA" + Diário de Classe. */
  revelar(id: string): void {
    if (this.run.moraisReveladas.includes(id)) return;
    const def = this.byId.get(id);
    if (!def || !('tipo' in def)) return;
    this.run.moraisReveladas.push(id);
    this.world?.announceMoral(def.nome);
    this.bus.emit('moral:revealed', { id, nome: def.nome });
  }

  // ---------------------------------------------------------------- HP máximo

  /** B02 Pele de Ferro / B21 Sangue Quente: HP máx = (base + add) × mul. Quem ganha HP máx ganha a diferença. */
  recomputeHpMax(): void {
    const base = this.opts.baseHp;
    if (!base) return;
    const add = this.add('hpMax');
    const mul = this.mul('hpMax');
    for (const id of this.run.turma) {
      const h = this.run.heroes[id];
      const novo = Math.max(1, Math.round((base(id) + add) * mul));
      if (novo === h.hpMax) continue;
      const delta = novo - h.hpMax;
      h.hpMax = novo;
      if (h.hp > 0) h.hp = Math.max(1, Math.min(novo, h.hp + Math.max(0, delta)));
    }
  }
}
