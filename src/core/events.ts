// Catálogo de eventos do EventBus (GDD 3.2.2 e 3.3.2). Adicione eventos novos aqui.
import type { Action } from '@/config/binds';
import type { Era, Raridade } from '@/config/constants';
import type { HeroId, SynergyLevel } from '@/data/types';
import type { LearnableHint, OnboardingHint } from './onboarding';
import type { TimeState } from './TimeStateMachine';

export type ShiftDenyReason =
  | 'gizInsuficiente'
  | 'arenaChefe'
  | 'transicao'
  | 'heroiMorrendo'
  | 'menuAberto'
  | 'antiDuploToque';

export type SwapDenyReason = 'cooldown' | 'unicoVivo' | 'bloqueado' | 'mesmoHeroi' | 'heroiCaido';

export type PresentMotivo = 'abertura' | 'voluntario' | 'sinal' | 'salaDeAula';

type InputEvents = { [K in Action as `input:${K}`]: void };

export type GameEvents = InputEvents & {
  'run:start': { seed: string };
  'run:end': { victory: boolean; chapter: number; layer: number; rooms: number };

  // Tempo (Left Shift)
  'time:shiftRequested': void;
  'time:shiftDenied': { reason: ShiftDenyReason };
  'time:stateChanged': { from: TimeState; to: TimeState };
  'time:freezeStart': void;
  'time:presentEnter': { motivo: PresentMotivo };
  'time:returnStart': void;
  'time:returnEnd': void;
  'time:emergencyShift': void;
  'world:exit': void;

  // Presente
  'narration:optionChosen': { index: number; moral: string | null };
  'roulette:spinStart': void;
  'roulette:brake': void;
  'roulette:tick': { speed: number };
  'roulette:stopped': void;
  'roulette:cardFlipped': { vilao: boolean };
  'buffs:granted': { ids: string[] };
  'enemyBuff:granted': { id: string; raridade: Raridade };
  'party:recomposed': { entram: HeroId[]; saem: HeroId[] };
  'era:changed': { era: Era };

  // Party (Right Shift)
  'party:swapRequested': void;
  'party:swapDenied': { reason: SwapDenyReason };
  'party:swapOut': { heroId: HeroId };
  'party:swapIn': { heroId: HeroId; perfect: boolean; forced: boolean };
  'party:entryFired': { heroId: HeroId; perfect: boolean };
  'party:heroDown': { heroId: HeroId };
  'party:synergy': { id: string; level: SynergyLevel; heroes: HeroId[] };
  'synergy:discovered': { id: string; level: SynergyLevel; stars: number };
  'party:wiped': void;

  // Recursos e combate
  'giz:changed': { valor: number; desperdicio: number };
  'enemy:killed': { enemyId: string; elite: boolean; x?: number; y?: number; ultimoDaSala?: boolean };

  // Gatilhos de buff vindos do mundo (GDD 15.3). `alvo`/`atacante` são o Enemy (opaco aqui).
  'player:hit': { alvo: unknown; dano: number; crit: boolean; x: number; y: number };
  'player:crit': { alvo: unknown; dano: number; crit: boolean; x: number; y: number };
  'player:swing': { heroId: HeroId };
  'player:attack': { heroId: HeroId; comboStep: number };
  'player:dash': void;
  'player:blocked': { reflected: boolean };
  'player:damaged': { dano: number; hpMax: number; atacante?: unknown };
  'player:idle1s': void;
  'player:skill': { heroId: HeroId };
  'player:chargeReleased': { heroId: HeroId };
  'moral:revealed': { id: string; nome: string };
  'room:enter': { sala: number };
  'room:cleared': { sala: number; semDano: boolean };
  'room:wave': { onda: number; total: number };
  'room:combatStart': void;
  'room:tideTurn': void;
  'map:nodeChosen': { nodeId: string; tipo: string };
  'boss:defeated': { bossId: string };

  // UI / plataforma
  'ui:hintStickyKeys': void;
  'ui:openCollection': void;
  'ui:collectionClosed': void;
  'ui:gameStarted': void;
  'ui:navigate': void;
  'ui:confirm': void;
  'onboarding:hint': { hint: OnboardingHint };
  'onboarding:learned': { hint: LearnableHint };
  'settings:bindsChanged': void;
  'game:autoPause': void;
};
