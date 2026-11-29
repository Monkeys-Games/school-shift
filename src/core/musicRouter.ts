import type { Era } from '@/config/constants';
import { Subscriptions, type EventBus } from './EventBus';
import type { GameEvents } from './events';
import type { ThemeLayer } from './music';

const ERA_LAYER: Record<Era, ThemeLayer> = { PASSADO: 'passado', FUTURO: 'futuro' };

export type MusicChangeCause = 'shiftExit' | 'immediate';

export interface MusicState {
  theme: ThemeLayer;
  combat: boolean;
}

interface GameFacts {
  era: Era;
  inWorld: boolean;
  roomActive: boolean;
}

export class MusicRouter {
  private subs = new Subscriptions();
  private facts: GameFacts = { era: 'PASSADO', inWorld: false, roomActive: false };
  private current: MusicState = { theme: 'presente', combat: false };

  constructor(
    bus: EventBus<GameEvents>,
    private onChange: (next: MusicState, previous: MusicState, cause: MusicChangeCause) => void,
  ) {
    const on: typeof bus.on = (event, handler) => {
      const off = bus.on(event, handler);
      this.subs.add(off);
      return off;
    };
    on('era:changed', ({ era }) => this.set({ era }));
    on('time:returnStart', () => this.set({ inWorld: true }));
    on('time:freezeStart', () => this.set({ inWorld: false }, 'shiftExit'));
    on('world:exit', () => this.set({ inWorld: false, roomActive: false }));
    on('room:combatStart', () => this.set({ roomActive: true }));
    on('room:cleared', () => this.set({ roomActive: false }));
    on('boss:defeated', () => this.set({ roomActive: false }));
  }

  get state(): MusicState {
    return this.current;
  }

  dispose(): void {
    this.subs.dispose();
  }

  private set(change: Partial<GameFacts>, cause: MusicChangeCause = 'immediate'): void {
    this.facts = { ...this.facts, ...change };
    const { era, inWorld, roomActive } = this.facts;
    const next: MusicState = { theme: inWorld ? ERA_LAYER[era] : 'presente', combat: inWorld && roomActive };
    if (next.theme === this.current.theme && next.combat === this.current.combat) return;
    const previous = this.current;
    this.current = next;
    this.onChange(next, previous, cause);
  }
}
