// GDD 3.3 (Right Shift) e 3.1 Q4 (recomposição da party ao voltar do Presente).
// Lógica pura: recebe o relógio (`now`, ms) de quem chama, não lê tempo nem desenha nada.
import { BALANCE } from '@/config/balance';
import type { EventBus } from '@/core/EventBus';
import type { GameEvents } from '@/core/events';
import { activeHeroId, carteira, type RunState } from '@/core/RunState';
import type { HeroId } from '@/data/types';

export interface Recomposition {
  entram: HeroId[];
  saem: HeroId[];
  fica: HeroId[];
}

const HEROES_LEAVING_ON_RECOMPOSE = 2;

export interface RecompositionPlan {
  protagonist: HeroId;
  staying: HeroId[];
  leaving: HeroId[];
  party: HeroId[];
}

export function planRecomposition(run: RunState, incoming: readonly [HeroId, HeroId]): RecompositionPlan {
  const protagonist = activeHeroId(run);
  const waiting = run.party.filter((id) => id !== protagonist);
  const byLeavingOrder = [...waiting].sort((a, b) => {
    const heroA = run.heroes[a];
    const heroB = run.heroes[b];
    if (heroA.entrouEm !== heroB.entrouEm) return heroA.entrouEm - heroB.entrouEm;
    return heroA.hp / heroA.hpMax - heroB.hp / heroB.hpMax;
  });
  const leaving = byLeavingOrder.slice(0, HEROES_LEAVING_ON_RECOMPOSE);
  const staying = byLeavingOrder.slice(HEROES_LEAVING_ON_RECOMPOSE);
  return { protagonist, staying, leaving, party: [protagonist, ...staying, ...incoming] };
}

export function planEmergencyParty(run: RunState, incoming: readonly [HeroId, HeroId]): HeroId[] {
  const desks = carteira(run);
  const order = [...incoming, ...desks.filter((id) => !incoming.includes(id))];
  return [...order, ...run.party].slice(0, BALANCE.party.tamanho);
}

export class PartySystem {
  private cdGlobalAte = 0;
  /** Refrão do Bardo: próximas N trocas sem CD global. */
  private trocasSemCd = 0;
  private bloqueios = new Set<string>();
  private ultimoAcertoEm = Number.NEGATIVE_INFINITY;

  /**
   * @param cdMult multiplicador do CD global (ex.: B13 Troca Relâmpago → 0,6). Lido a cada troca.
   */
  constructor(
    private run: RunState,
    private bus: EventBus<GameEvents>,
    private cdMult: () => number = () => 1,
  ) {}

  get activeId(): HeroId {
    return activeHeroId(this.run);
  }

  isAlive(id: HeroId): boolean {
    return this.run.heroes[id].hp > 0;
  }

  aliveCount(): number {
    return this.run.party.filter((id) => this.isAlive(id)).length;
  }

  cooldownRestante(now: number): number {
    return Math.max(0, this.cdGlobalAte - now);
  }

  /** Bloqueios nomeados: 'dash', 'atordoado', 'transicao', 'presente'… (GDD 3.3.1). */
  bloquear(motivo: string): void {
    this.bloqueios.add(motivo);
  }

  desbloquear(motivo: string): void {
    this.bloqueios.delete(motivo);
  }

  /** Refrão (Bardo): as próximas `n` trocas não têm CD global (GDD 5.2). */
  concederTrocasSemCd(n: number): void {
    this.trocasSemCd = Math.max(this.trocasSemCd, n);
    this.cdGlobalAte = 0;
  }

  get trocasLivres(): number {
    return this.trocasSemCd;
  }

  /** O herói em campo acertou um golpe — abre a janela da Troca Perfeita. */
  registrarAcerto(now: number): void {
    this.ultimoAcertoEm = now;
  }

  /** Right Shift / E: próximo aluno vivo, em ciclo. */
  swapNext(now: number): boolean {
    this.bus.emit('party:swapRequested');
    const next = this.nextAliveIndex();
    if (next === null) return this.deny('unicoVivo');
    return this.trySwap(next, now);
  }

  /** Teclas 1–4: aluno direto. */
  swapTo(index: number, now: number): boolean {
    this.bus.emit('party:swapRequested');
    if (index === this.run.ativo) return this.deny('mesmoHeroi');
    const id = this.run.party[index];
    if (!id || !this.isAlive(id)) return this.deny('heroiCaido');
    return this.trySwap(index, now);
  }

  /** Dano no herói em campo. Se ele cair, troca forçada (sem Entrada) ou `party:wiped`. */
  damageActive(amount: number, now: number): void {
    const id = this.activeId;
    const h = this.run.heroes[id];
    if (h.hp <= 0) return;
    h.hp = Math.max(0, h.hp - amount);
    if (h.hp > 0) return;

    this.bus.emit('party:heroDown', { heroId: id });
    const next = this.nextAliveIndex();
    if (next === null) {
      this.bus.emit('party:wiped');
      return;
    }
    this.doSwap(next, now, true);
  }

  heal(id: HeroId, amount: number): void {
    const h = this.run.heroes[id];
    if (h.hp <= 0 || amount <= 0) return; // caídos só voltam pela carteira / revive
    h.hp = Math.min(h.hpMax, h.hp + Math.round(amount * this.curaMult()));
  }

  /** Multiplicador de curas recebidas (M08 "Saco vazio não para em pé"). */
  setCuraMult(fn: () => number): void {
    this.curaMult = fn;
  }

  private curaMult: () => number = () => 1;

  /** Cura uma fração do HP máximo de cada aluno vivo da party (Marmita, Recreio, nível). */
  healParty(fracao: number): void {
    for (const id of this.run.party) {
      const h = this.run.heroes[id];
      this.heal(id, Math.round(h.hpMax * fracao));
    }
  }

  /**
   * GDD 3.1 Q4 — volta do Presente:
   * - Protagonista (em campo no Left Shift) fica;
   * - a dupla chamada pela narração entra;
   * - dos 3 em espera, saem os 2 há mais tempo na história (empate: menor % de HP); fica o mais recente.
   * Quem entra: HP = máx(HP atual, 50% do máx.), cooldowns zerados.
   */
  recompose(dupla: [HeroId, HeroId]): Recomposition {
    const naCarteira = carteira(this.run);
    for (const id of dupla) {
      if (!naCarteira.includes(id)) throw new Error(`${id} não está na carteira`);
    }
    if (dupla[0] === dupla[1]) throw new Error('A dupla precisa de 2 alunos diferentes');

    const plan = planRecomposition(this.run, dupla);

    for (const id of dupla) this.enterStory(id);
    this.run.party = plan.party;
    this.run.ativo = 0;
    this.cdGlobalAte = 0;

    this.bus.emit('party:recomposed', { entram: [...dupla], saem: plan.leaving });
    return { entram: [...dupla], saem: plan.leaving, fica: [plan.protagonist, ...plan.staying] };
  }

  /**
   * GDD 3.2.5 — Salvo pelo Sinal: a party inteira (caída) volta para a carteira e entram os da
   * carteira (a dupla da narração primeiro). Com turma < 8 não há 4 na carteira: completa com os
   * caídos, que "descansaram" e voltam com 50%.
   */
  emergencyRecompose(dupla: [HeroId, HeroId]): Recomposition {
    const saem = [...this.run.party];
    const entram = planEmergencyParty(this.run, dupla);

    for (const id of entram) this.enterStory(id);
    this.run.party = entram;
    this.run.ativo = 0;
    this.cdGlobalAte = 0;

    const saemDeFato = saem.filter((id) => !entram.includes(id));
    this.bus.emit('party:recomposed', { entram, saem: saemDeFato });
    return { entram, saem: saemDeFato, fica: [] };
  }

  replaceParty(team: readonly HeroId[]): Recomposition {
    const saem = this.run.party.filter((id) => !team.includes(id));
    const entram = team.filter((id) => !this.run.party.includes(id));
    for (const id of entram) this.enterStory(id);
    this.run.party = [...team];
    this.run.ativo = 0;
    this.cdGlobalAte = 0;
    this.bus.emit('party:recomposed', { entram, saem });
    return { entram, saem, fica: team.filter((id) => !entram.includes(id)) };
  }

  enterStory(id: HeroId): void {
    const h = this.run.heroes[id];
    h.hp = Math.max(h.hp, Math.ceil(h.hpMax * BALANCE.party.hpMinimoAoEntrar));
    h.entradaProntaEm = 0;
    h.habilidadeProntaEm = 0;
    h.entrouEm = ++this.run.contadorEntrada;
  }

  fireEntry(id: HeroId, now: number, perfect: boolean): boolean {
    const data = this.run.heroes[id];
    if (now < data.entradaProntaEm) return false;
    data.entradaProntaEm = now + BALANCE.partySwap.cdEntradaMs;
    this.bus.emit('party:entryFired', { heroId: id, perfect });
    return true;
  }

  private nextAliveIndex(): number | null {
    const n = this.run.party.length;
    for (let step = 1; step < n; step++) {
      const i = (this.run.ativo + step) % n;
      if (this.isAlive(this.run.party[i])) return i;
    }
    return null;
  }

  private trySwap(index: number, now: number): boolean {
    if (this.bloqueios.size > 0) return this.deny('bloqueado');
    if (now < this.cdGlobalAte) return this.deny('cooldown');
    this.doSwap(index, now, false);
    return true;
  }

  private doSwap(index: number, now: number, forced: boolean): void {
    const { trocaPerfeitaJanelaMs } = BALANCE.partySwap;
    const outId = this.activeId;
    this.bus.emit('party:swapOut', { heroId: outId });

    this.run.ativo = index;
    const inId = this.activeId;
    const perfect = !forced && now - this.ultimoAcertoEm <= trocaPerfeitaJanelaMs;
    this.ultimoAcertoEm = Number.NEGATIVE_INFINITY;

    this.bus.emit('party:swapIn', { heroId: inId, perfect, forced });
    this.applySwapCooldown(now, forced);

    if (!forced) this.fireEntry(inId, now, perfect);
  }

  private applySwapCooldown(now: number, forced: boolean): void {
    if (!forced && this.trocasSemCd > 0) {
      this.trocasSemCd--;
      this.cdGlobalAte = now;
      return;
    }
    this.cdGlobalAte = now + BALANCE.partySwap.cdGlobalMs * this.cdMult();
  }

  private deny(reason: GameEvents['party:swapDenied']['reason']): false {
    this.bus.emit('party:swapDenied', { reason });
    return false;
  }
}
