import { BALANCE } from '@/config/balance';
import type { EventBus } from '@/core/EventBus';
import type { GameEvents } from '@/core/events';
import { activeHeroId, type RunState } from '@/core/RunState';
import { ANY_HERO, type HeroId, type SynergyDef, type SynergyLevel } from '@/data/types';

export const SYNERGY_IDS = {
  brokenIce: 'S01',
  markedTarget: 'S02',
  cover: 'S03',
  minefield: 'S04',
  reinforcement: 'S05',
  tempo: 'S06',
  ringCocktail: 'S07',
  stillTarget: 'S08',
  iceWall: 'S09',
  closedSiege: 'S10',
  killZone: 'S11',
  shatter: 'S12',
  assemblyLine: 'S13',
  fullCycle: 'S14',
  chainReaction: 'S15',
  totalReinforcement: 'S16',
  totalTempo: 'S17',
} as const;

export type Clock = () => number;

const NAMED_LEVEL_ORDER: readonly SynergyLevel[] = ['par', 'trio', 'quarteto'];

interface Chain {
  heroes: HeroId[];
  wildcards: HeroId[];
  fired: Set<string>;
}

interface Reinforcement {
  until: number;
  value: number;
}

interface ReinforcedSkill extends Reinforcement {
  heroId: HeroId;
  previous: Reinforcement;
}

export function isWildcardPair(synergy: SynergyDef): boolean {
  return synergy.nivel === 'par' && synergy.corrente[1] === ANY_HERO;
}

export function isWildcardExtra(synergy: SynergyDef): boolean {
  return synergy.nivel !== 'par' && synergy.corrente[0] !== ANY_HERO && synergy.corrente.slice(1).every((heroId) => heroId === ANY_HERO);
}

function isNamed(synergy: SynergyDef): boolean {
  return !synergy.corrente.includes(ANY_HERO);
}

export function partyHasPair(party: readonly HeroId[], catalog: readonly SynergyDef[]): boolean {
  return catalog.some((synergy) => synergy.nivel === 'par' && isPairPossible(synergy, party));
}

export function possibleSynergyCount(party: readonly HeroId[], catalog: readonly SynergyDef[]): number {
  return catalog.filter((synergy) => isSynergyPossible(synergy, party)).length;
}

export function teamComboWeight(team: readonly HeroId[], catalog: readonly SynergyDef[]): number {
  if (!partyHasPair(team, catalog)) return 0;
  const { openingTeamBaseWeight, openingTeamWeightPerSynergy } = BALANCE.party;
  return openingTeamBaseWeight + openingTeamWeightPerSynergy * possibleSynergyCount(team, catalog);
}

function isSynergyPossible(synergy: SynergyDef, party: readonly HeroId[]): boolean {
  const named = synergy.corrente.filter((heroId): heroId is HeroId => heroId !== ANY_HERO);
  return party.length >= synergy.corrente.length && named.every((heroId) => party.includes(heroId));
}

function isPairPossible(synergy: SynergyDef, party: readonly HeroId[]): boolean {
  const [from, to] = synergy.corrente;
  if (from === ANY_HERO || !party.includes(from)) return false;
  if (to === ANY_HERO) return party.length > 1;
  return party.includes(to);
}

function emptyChain(): Chain {
  return { heroes: [], wildcards: [], fired: new Set() };
}

function byWildcard(synergies: SynergyDef[]): Map<HeroId, SynergyDef> {
  return new Map(synergies.map((synergy) => [synergy.corrente[0] as HeroId, synergy]));
}

export class SynergySystem {
  private clock: Clock = () => 0;
  private readonly enteredAt = new Map<HeroId, number>();
  private readonly lastActionAt = new Map<HeroId, number>();
  private readonly cooldownUntil = new Map<string, number>();
  private readonly activeUntil = new Map<string, number>();
  private readonly bonusOwners = new Map<string, HeroId>();
  private readonly reinforcements = new Map<HeroId, Reinforcement>();
  private readonly trioRangeMultipliers = new Map<string, number>();
  private readonly catalog: readonly SynergyDef[];
  private readonly namedByLevel: Map<SynergyLevel, SynergyDef[]>;
  private readonly wildcardPairs: Map<HeroId, SynergyDef>;
  private readonly wildcardExtras: Map<HeroId, SynergyDef>;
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
    this.catalog = catalog;
    const named = catalog.filter(isNamed);
    this.namedByLevel = new Map(NAMED_LEVEL_ORDER.map((level) => [level, named.filter((synergy) => synergy.nivel === level)]));
    this.wildcardPairs = byWildcard(catalog.filter(isWildcardPair));
    this.wildcardExtras = byWildcard(catalog.filter(isWildcardExtra));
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
    return this.catalog.find((synergy) => synergy.id === id);
  }

  rangeMultiplier(id: string, now: number): number {
    if (!this.isActive(id, now)) return 1;
    return this.trioRangeMultipliers.get(id) ?? 1;
  }

  swapCooldownWaived(): boolean {
    return this.isActive(SYNERGY_IDS.fullCycle, this.clock());
  }

  isReinforced(heroId: HeroId, now: number): boolean {
    return now < (this.reinforcements.get(heroId)?.until ?? Number.NEGATIVE_INFINITY);
  }

  beginSkill(now: number, heroId: HeroId): boolean {
    const reinforcement = this.reinforcements.get(heroId);
    if (!reinforcement || now >= reinforcement.until) return false;
    this.reinforcements.delete(heroId);
    this.reinforcedSkill = { heroId, until: now + BALANCE.synergy.reinforcedSkillWindowMs, value: reinforcement.value, previous: reinforcement };
    return true;
  }

  refundSkill(reinforced: boolean): void {
    if (!reinforced || !this.reinforcedSkill) return;
    this.reinforcements.set(this.reinforcedSkill.heroId, this.reinforcedSkill.previous);
    this.reinforcedSkill = null;
  }

  skillDamageMultiplier(now: number, heroId: HeroId): number {
    const skill = this.reinforcedSkill;
    if (!skill || skill.heroId !== heroId || now >= skill.until) return 1;
    return 1 + skill.value;
  }

  attackSpeedMultiplier(now: number, heroId: HeroId): number {
    return 1 + this.ownedBonus(SYNERGY_IDS.tempo, heroId, now) + this.partyBonus(SYNERGY_IDS.totalTempo, now);
  }

  bonusOwner(id: string): HeroId | undefined {
    return this.bonusOwners.get(id);
  }

  cancelChain(): void {
    this.resetChain();
    this.lastActionAt.clear();
  }

  private ownedBonus(id: string, heroId: HeroId, now: number): number {
    if (this.bonusOwners.get(id) !== heroId) return 0;
    return this.partyBonus(id, now);
  }

  private partyBonus(id: string, now: number): number {
    if (!this.isActive(id, now)) return 0;
    return this.definition(id)?.valor ?? 0;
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
    if (!this.wildcardPairs.has(outgoing)) return;
    for (const [id, owner] of this.bonusOwners) {
      if (owner === outgoing) this.bonusOwners.set(id, incoming);
    }
    const carried = this.reinforcements.get(outgoing);
    if (!carried) return;
    this.reinforcements.delete(outgoing);
    const current = this.reinforcements.get(incoming);
    if (!current || current.until < carried.until) this.reinforcements.set(incoming, carried);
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
    const wildcardPair = this.wildcardPairs.get(outgoing);
    if (wildcardPair) {
      this.passThroughWildcard(outgoing);
      this.fire(wildcardPair, [outgoing, incoming], now);
    } else {
      this.extendChain(outgoing);
    }
    if (this.wildcardPairs.has(incoming)) return;
    this.chain.heroes.push(incoming);
    this.fireCompletedChains(now);
  }

  private passThroughWildcard(heroId: HeroId): void {
    if (!this.chain.wildcards.includes(heroId)) this.chain.wildcards.push(heroId);
  }

  private extendChain(heroId: HeroId): void {
    if (this.chain.heroes.at(-1) !== heroId) this.chain.heroes.push(heroId);
  }

  private fireCompletedChains(now: number): void {
    for (const level of NAMED_LEVEL_ORDER) {
      for (const synergy of this.namedByLevel.get(level) ?? []) {
        if (!this.chainEndsWith(synergy.corrente as HeroId[])) continue;
        if (this.fire(synergy, synergy.corrente as HeroId[], now) && level === 'trio') this.fireWildcardExtras(synergy, now);
      }
    }
  }

  private chainEndsWith(sequence: readonly HeroId[]): boolean {
    const tail = this.chain.heroes.slice(-sequence.length);
    return tail.length === sequence.length && tail.every((heroId, index) => heroId === sequence[index]);
  }

  private fireWildcardExtras(trio: SynergyDef, now: number): void {
    for (const wildcard of this.chain.wildcards) {
      const extra = this.wildcardExtras.get(wildcard);
      if (!extra) continue;
      if (!this.fire(extra, [wildcard, ...(trio.corrente as HeroId[])], now)) continue;
      this.boostTrio(trio, extra, now);
    }
  }

  private boostTrio(trio: SynergyDef, extra: SynergyDef, now: number): void {
    if (extra.multDuracaoTrio) this.activeUntil.set(trio.id, now + trio.duracaoMs * extra.multDuracaoTrio);
    if (extra.multRaioTrio) this.trioRangeMultipliers.set(trio.id, extra.multRaioTrio);
  }

  private fire(synergy: SynergyDef, heroes: HeroId[], now: number): boolean {
    if (this.chain.fired.has(synergy.id)) return false;
    if (now < (this.cooldownUntil.get(synergy.id) ?? Number.NEGATIVE_INFINITY)) return false;
    this.chain.fired.add(synergy.id);
    this.cooldownUntil.set(synergy.id, now + BALANCE.synergy.cooldownMs);
    this.activeUntil.set(synergy.id, now + synergy.duracaoMs);
    this.trioRangeMultipliers.delete(synergy.id);
    const owner = heroes[heroes.length - 1];
    if (isWildcardPair(synergy)) this.bonusOwners.set(synergy.id, owner);
    if (synergy.id === SYNERGY_IDS.reinforcement) this.reinforce([owner], synergy, now);
    if (synergy.id === SYNERGY_IDS.totalReinforcement) this.reinforce(this.run.party, synergy, now);
    this.bus.emit('party:synergy', { id: synergy.id, level: synergy.nivel, heroes });
    return true;
  }

  private reinforce(heroes: readonly HeroId[], synergy: SynergyDef, now: number): void {
    for (const heroId of heroes) this.reinforcements.set(heroId, { until: now + synergy.duracaoMs, value: synergy.valor });
  }
}
