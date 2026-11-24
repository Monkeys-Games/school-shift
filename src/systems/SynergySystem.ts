import { BALANCE } from '@/config/balance';
import type { EventBus } from '@/core/EventBus';
import type { GameEvents } from '@/core/events';
import { activeHeroId, type RunState } from '@/core/RunState';
import { ANY_HERO, type HeroId, type SynergyDef } from '@/data/types';

export const SYNERGY_IDS = {
  brokenIce: 'S01',
  markedTarget: 'S02',
  cover: 'S03',
  minefield: 'S04',
  reinforcement: 'S05',
  tempo: 'S06',
  ringCocktail: 'S07',
  stillTarget: 'S08',
} as const;

export type Clock = () => number;

interface Chain {
  heroes: HeroId[];
  fired: Set<string>;
}

interface ReinforcedSkill {
  heroId: HeroId;
  until: number;
  previousExpiry: number;
}

export function partyHasPair(party: readonly HeroId[], catalog: readonly SynergyDef[]): boolean {
  return catalog.some((synergy) => synergy.nivel === 'par' && isPairPossible(synergy, party));
}

function isPairPossible(synergy: SynergyDef, party: readonly HeroId[]): boolean {
  const [from, to] = synergy.corrente;
  if (from === ANY_HERO || !party.includes(from)) return false;
  if (to === ANY_HERO) return party.length > 1;
  return party.includes(to);
}

function emptyChain(): Chain {
  return { heroes: [], fired: new Set() };
}

export class SynergySystem {
  private clock: Clock = () => 0;
  private readonly enteredAt = new Map<HeroId, number>();
  private readonly lastActionAt = new Map<HeroId, number>();
  private readonly cooldownUntil = new Map<string, number>();
  private readonly activeUntil = new Map<string, number>();
  private readonly bonusOwners = new Map<string, HeroId>();
  private readonly pairs: SynergyDef[];
  private readonly wildcards: Map<HeroId, SynergyDef>;
  private readonly unsubscribers: (() => void)[] = [];
  private chain: Chain = emptyChain();
  private lastLinkAt = Number.NEGATIVE_INFINITY;
  private outgoing: HeroId | null = null;
  private reinforcedSkill: ReinforcedSkill | null = null;

  constructor(
    private readonly run: RunState,
    private readonly bus: EventBus<GameEvents>,
    catalog: readonly SynergyDef[],
  ) {
    this.pairs = catalog.filter((synergy) => synergy.nivel === 'par');
    this.wildcards = new Map(
      this.pairs.filter((synergy) => synergy.corrente[1] === ANY_HERO).map((synergy) => [synergy.corrente[0] as HeroId, synergy]),
    );
    this.subscribe();
  }

  useClock(clock: Clock): void {
    this.clock = clock;
  }

  dispose(): void {
    for (const unsubscribe of this.unsubscribers.splice(0)) unsubscribe();
  }

  isActive(id: string, now: number): boolean {
    return now < (this.activeUntil.get(id) ?? Number.NEGATIVE_INFINITY);
  }

  definition(id: string): SynergyDef | undefined {
    return this.pairs.find((synergy) => synergy.id === id);
  }

  beginSkill(now: number, heroId: HeroId): boolean {
    const expiry = this.activeUntil.get(SYNERGY_IDS.reinforcement);
    if (expiry === undefined || now >= expiry) return false;
    if (this.bonusOwners.get(SYNERGY_IDS.reinforcement) !== heroId) return false;
    this.activeUntil.delete(SYNERGY_IDS.reinforcement);
    this.reinforcedSkill = { heroId, until: now + BALANCE.synergy.reinforcedSkillWindowMs, previousExpiry: expiry };
    return true;
  }

  refundSkill(reinforced: boolean): void {
    if (!reinforced || !this.reinforcedSkill) return;
    this.activeUntil.set(SYNERGY_IDS.reinforcement, this.reinforcedSkill.previousExpiry);
    this.reinforcedSkill = null;
  }

  skillDamageMultiplier(now: number, heroId: HeroId): number {
    const skill = this.reinforcedSkill;
    if (!skill || skill.heroId !== heroId || now >= skill.until) return 1;
    return 1 + (this.definition(SYNERGY_IDS.reinforcement)?.valor ?? 0);
  }

  attackSpeedMultiplier(now: number, heroId: HeroId): number {
    if (!this.isActive(SYNERGY_IDS.tempo, now)) return 1;
    if (this.bonusOwners.get(SYNERGY_IDS.tempo) !== heroId) return 1;
    return 1 + (this.definition(SYNERGY_IDS.tempo)?.valor ?? 0);
  }

  bonusOwner(id: string): HeroId | undefined {
    return this.bonusOwners.get(id);
  }

  cancelChain(): void {
    this.resetChain();
    this.lastActionAt.clear();
  }

  private resetChain(): void {
    this.chain = emptyChain();
    this.lastLinkAt = Number.NEGATIVE_INFINITY;
  }

  private subscribe(): void {
    this.unsubscribers.push(
      this.bus.on('party:swapOut', ({ heroId }) => this.onSwapOut(heroId)),
      this.bus.on('party:swapIn', ({ heroId, forced }) => this.onSwap(heroId, forced)),
      this.bus.on('party:entryFired', ({ heroId }) => this.recordAction(heroId)),
      this.bus.on('player:skill', () => this.recordAction(activeHeroId(this.run))),
      this.bus.on('party:recomposed', () => this.cancelChain()),
      this.bus.on('time:freezeStart', () => this.cancelChain()),
    );
  }

  private recordAction(heroId: HeroId): void {
    this.lastActionAt.set(heroId, this.clock());
  }

  private onSwapOut(heroId: HeroId): void {
    this.outgoing = heroId;
    if (this.reinforcedSkill?.heroId === heroId) this.reinforcedSkill = null;
  }

  private passBonusesThroughWildcard(outgoing: HeroId, incoming: HeroId): void {
    if (!this.wildcards.has(outgoing)) return;
    for (const [id, owner] of this.bonusOwners) {
      if (owner === outgoing) this.bonusOwners.set(id, incoming);
    }
  }

  private onSwap(incoming: HeroId, forced: boolean): void {
    const now = this.clock();
    const outgoing = this.outgoing;
    this.outgoing = null;
    this.enteredAt.set(incoming, now);
    if (outgoing && !forced) this.passBonusesThroughWildcard(outgoing, incoming);
    if (!outgoing || forced || !this.actedSinceEntering(outgoing, now)) {
      this.resetChain();
      return;
    }
    if (now - this.lastLinkAt > BALANCE.synergy.chainWindowMs) this.resetChain();
    this.link(outgoing, incoming, now);
    this.lastLinkAt = now;
  }

  private actedSinceEntering(heroId: HeroId, now: number): boolean {
    const actedAt = this.lastActionAt.get(heroId);
    if (actedAt === undefined) return false;
    const enteredAt = this.enteredAt.get(heroId) ?? Number.NEGATIVE_INFINITY;
    return actedAt >= enteredAt && now - actedAt <= BALANCE.synergy.chainWindowMs;
  }

  private link(outgoing: HeroId, incoming: HeroId, now: number): void {
    const wildcard = this.wildcards.get(outgoing);
    if (wildcard) this.fire(wildcard, [outgoing, incoming], now);
    if (this.wildcards.has(incoming)) {
      if (!wildcard) this.extendChain(outgoing);
      return;
    }
    if (!wildcard) this.extendChain(outgoing);
    const previous = this.chain.heroes.at(-1);
    if (previous) this.firePair(previous, incoming, now);
    this.chain.heroes.push(incoming);
  }

  private extendChain(heroId: HeroId): void {
    if (this.chain.heroes.at(-1) !== heroId) this.chain.heroes.push(heroId);
  }

  private firePair(from: HeroId, to: HeroId, now: number): void {
    const synergy = this.pairs.find((candidate) => candidate.corrente[0] === from && candidate.corrente[1] === to);
    if (synergy) this.fire(synergy, [from, to], now);
  }

  private fire(synergy: SynergyDef, heroes: HeroId[], now: number): void {
    if (this.chain.fired.has(synergy.id)) return;
    if (now < (this.cooldownUntil.get(synergy.id) ?? Number.NEGATIVE_INFINITY)) return;
    this.chain.fired.add(synergy.id);
    this.cooldownUntil.set(synergy.id, now + BALANCE.synergy.cooldownMs);
    this.activeUntil.set(synergy.id, now + synergy.duracaoMs);
    if (synergy.corrente.at(-1) === ANY_HERO) this.bonusOwners.set(synergy.id, heroes[heroes.length - 1]);
    this.bus.emit('party:synergy', { id: synergy.id, level: synergy.nivel, heroes });
  }
}
