import { Subscriptions, type EventBus } from './EventBus';
import type { GameEvents } from './events';

export const LEARNABLE_HINTS = ['move', 'partySwap', 'timeShift', 'brake'] as const;
export type LearnableHint = (typeof LEARNABLE_HINTS)[number];
export type OnboardingHint = LearnableHint | 'shiftSides';

export interface OnboardingDeps {
  enabled(): boolean;
  learned(): string[];
  persist(): void;
  gizFull(): boolean;
}

export class OnboardingGuide {
  private subs = new Subscriptions();
  private roomCleared = false;
  private remindedThisRoom = false;
  private spinning = false;

  constructor(
    private bus: EventBus<GameEvents>,
    private deps: OnboardingDeps,
  ) {
    this.subs.add(bus.on('room:enter', () => this.onRoomEnter()));
    this.subs.add(bus.on('time:returnEnd', () => this.show('move')));
    this.subs.add(bus.on('player:hit', () => this.learn('move')));
    this.subs.add(bus.on('enemy:killed', () => this.show('partySwap')));
    this.subs.add(bus.on('party:swapIn', ({ forced }) => this.onSwap(forced)));
    this.subs.add(bus.on('party:swapDenied', () => this.remindShiftSides()));
    this.subs.add(bus.on('giz:changed', () => this.roomCleared && this.deps.gizFull() && this.show('timeShift')));
    this.subs.add(bus.on('room:cleared', () => this.onRoomCleared()));
    this.subs.add(bus.on('time:presentEnter', ({ motivo }) => this.onPresentEnter(motivo)));
    this.subs.add(bus.on('roulette:spinStart', () => this.onSpinStart()));
    this.subs.add(bus.on('roulette:stopped', () => (this.spinning = false)));
    this.subs.add(bus.on('input:brake', () => this.spinning && this.learn('brake')));
    this.subs.add(bus.on('input:confirm', () => this.spinning && this.learn('brake')));
  }

  dispose(): void {
    this.subs.dispose();
  }

  isLearned(hint: LearnableHint): boolean {
    return this.deps.learned().includes(hint);
  }

  private onRoomEnter(): void {
    this.roomCleared = false;
    this.remindedThisRoom = false;
    this.show('move');
  }

  private onRoomCleared(): void {
    this.roomCleared = true;
    if (this.deps.gizFull()) this.show('timeShift');
  }

  private onSwap(forced: boolean): void {
    if (forced) return;
    this.learn('partySwap');
    this.remindShiftSides();
  }

  private onPresentEnter(motivo: GameEvents['time:presentEnter']['motivo']): void {
    this.roomCleared = false;
    if (motivo === 'voluntario') this.learn('timeShift');
  }

  private onSpinStart(): void {
    this.spinning = true;
    this.show('brake');
  }

  private remindShiftSides(): void {
    if (!this.roomCleared || this.remindedThisRoom || !this.deps.gizFull() || !this.deps.enabled()) return;
    this.remindedThisRoom = true;
    this.bus.emit('onboarding:hint', { hint: 'shiftSides' });
  }

  private show(hint: LearnableHint): void {
    if (!this.deps.enabled() || this.isLearned(hint)) return;
    this.bus.emit('onboarding:hint', { hint });
  }

  private learn(hint: LearnableHint): void {
    if (this.isLearned(hint)) return;
    this.deps.learned().push(hint);
    this.deps.persist();
    this.bus.emit('onboarding:learned', { hint });
  }
}
