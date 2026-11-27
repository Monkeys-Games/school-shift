import type { EventBus } from '@/core/EventBus';
import type { GameEvents } from '@/core/events';
import { cycleActiveHero, DEBUG_HERO_CYCLE_CHORD, KeyChord, type HeroCycleResult } from '@/core/debugHeroCycle';
import type { RunState } from '@/core/RunState';
import type { PartySystem } from '@/systems/PartySystem';

export interface DebugHeroCycleOptions {
  now(): number;
  canCycle(): boolean;
  onCycle(result: HeroCycleResult): void;
}

export class DebugHeroCycle {
  private readonly chord = new KeyChord(DEBUG_HERO_CYCLE_CHORD);

  constructor(
    private readonly run: RunState,
    private readonly party: PartySystem,
    private readonly bus: EventBus<GameEvents>,
    private readonly options: DebugHeroCycleOptions,
  ) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.chord.includes(e.code)) return;
    e.preventDefault();
    if (!this.chord.press(e.code) || !this.options.canCycle()) return;
    const result = cycleActiveHero(this.run);
    this.party.enterStory(result.entering);
    this.bus.emit('party:swapOut', { heroId: result.leaving });
    this.bus.emit('party:swapIn', { heroId: result.entering, perfect: false, forced: false });
    this.party.fireEntry(result.entering, this.options.now(), false);
    this.options.onCycle(result);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.chord.release(e.code);
  };

  private onBlur = (): void => {
    this.chord.clear();
  };
}
