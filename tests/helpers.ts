import heroes from '@/data/heroes.json';
import { EventBus } from '@/core/EventBus';
import type { GameEvents } from '@/core/events';
import { createRunState, type RunState } from '@/core/RunState';
import type { HeroDef, HeroId } from '@/data/types';

export const HEROES = heroes as HeroDef[];
export const heroDef = (id: HeroId) => HEROES.find((h) => h.id === id)!;

export function makeRun(partyInicial: HeroId[] = ['cida', 'kenji', 'livia', 'duda']): RunState {
  return createRunState({ seed: 'TESTE1', turma: HEROES, partyInicial });
}

/** Bus que grava tudo o que foi emitido. */
export function recordingBus() {
  const bus = new EventBus<GameEvents>();
  const log: { event: string; payload: unknown }[] = [];
  bus.onAny((event, payload) => log.push({ event, payload }));
  return { bus, log, names: () => log.map((l) => l.event) };
}
