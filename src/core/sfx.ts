import type { Era } from '@/config/constants';
import { BALANCE } from '@/config/balance';
import { Subscriptions, type EventBus } from './EventBus';
import type { GameEvents, ShiftDenyReason } from './events';
import type { ZzfxParams } from './zzfx';

export interface SfxDef {
  gddId: string;
  zzfx: ZzfxParams;
  minGapMs?: number;
  loop?: boolean;
}

export const SFX = {
  shiftExit: { gddId: 'SFX01', zzfx: [1.2, 0, 440, 0.01, 0.2, 0.12, 2, 1, -1.5, 0, 0, 0, 0, 0.3, 0, 0, 0, 0.8, 0.02, 0, -1800] },
  shiftReturn: { gddId: 'SFX02', zzfx: [1, 0, 300, 0.05, 0.15, 0.15, 1, 1, 2.5, 0, 0, 0, 0, 0.1, 0, 0, 0, 0.8, 0, 0, 0] },
  shiftDenied: { gddId: 'SFX03', zzfx: [1.2, 0.1, 200, 0, 0.02, 0.06, 4, 1, 0, 0, 0, 0, 0, 1, 0, 0.2, 0, 1, 0, 0, -900], minGapMs: 150 },
  chalkFull: { gddId: 'SFX04', zzfx: [0.8, 0, 1800, 0, 0.04, 0.3, 1, 1, 0, 0, 600, 0.05, 0, 0, 0, 0, 0.05, 0.5, 0.02, 0, 0] },
  swap: { gddId: 'SFX06', zzfx: [0.9, 0.05, 600, 0.01, 0.02, 0.1, 4, 1, -3, 0, 0, 0, 0, 0.6, 0, 0, 0, 1, 0, 0, 1500] },
  chalkPoof: { gddId: 'FX03', zzfx: [1, 0.1, 120, 0, 0.03, 0.15, 4, 2, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0.6, 0.02, 0, -600] },
  perfectSwap: { gddId: 'SFX08', zzfx: [0.7, 0, 1568, 0, 0.05, 0.5, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0.08, 0.4, 0.01, 0, 0] },
  swapDenied: { gddId: 'SFX09', zzfx: [1, 0.05, 110, 0, 0.01, 0.06, 1, 1, -2, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], minGapMs: 150 },
  rouletteSpin: { gddId: 'SFX10', zzfx: [0.6, 0, 700, 0, 0.3, 0, 5, 0.15, 0, 0, 0, 0, 0.05, 0.5, 0, 0, 0, 1, 0, 1, 0], loop: true },
  rouletteBrake: { gddId: 'SFX11', zzfx: [0.6, 0, 500, 0, 0.9, 0.4, 5, 0.15, -0.6, 0, 0, 0, 0.09, 0.5, 0, 0, 0, 1, 0, 1, 0] },
  rouletteStop: { gddId: 'SFX12', zzfx: [0.8, 0, 880, 0, 0.06, 0.4, 1, 1, 0, 0, 440, 0.08, 0, 0, 0, 0, 0.1, 0.5, 0.02, 0, 0] },
  attackPast: { gddId: 'SFX22', zzfx: [0.7, 0.1, 800, 0, 0.02, 0.07, 4, 1, -4, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1500], minGapMs: 60 },
  attackFuture: { gddId: 'SFX23', zzfx: [0.6, 0.05, 220, 0, 0.04, 0.08, 2, 1, -2, 0, 0, 0, 0, 0.2, 30, 0, 0, 1, 0, 0, -2000], minGapMs: 60 },
  impact: { gddId: 'SFX25', zzfx: [1, 0.1, 150, 0, 0.01, 0.08, 4, 1, -5, 0, 0, 0, 0, 0.5, 0, 0, 0, 1, 0, 0, -1200], minGapMs: 40 },
  crit: { gddId: 'SFX26', zzfx: [0.9, 0, 2200, 0, 0.02, 0.2, 1, 1, 0, 0, 0, 0, 0, 0, 3, 0, 0.04, 0.5, 0, 0, 0], minGapMs: 60 },
  heroHurt: { gddId: 'SFX27', zzfx: [1, 0.1, 180, 0, 0.03, 0.12, 2, 1.5, -3, 0, 0, 0, 0, 0.3, 0, 0.1, 0, 1, 0, 0, -1500], minGapMs: 80 },
  heroDown: { gddId: 'SFX28', zzfx: [1, 0, 400, 0, 0.1, 0.5, 1, 1, -1.2, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.7, 0.05, 0, 0] },
  enemyDeathPast: { gddId: 'SFX29', zzfx: [0.8, 0.2, 600, 0, 0.15, 0.15, 4, 1, -1, 0, 0, 0, 0.04, 0.6, 0, 0.1, 0, 1, 0, 0.8, -3000], minGapMs: 50 },
  enemyDeathFuture: { gddId: 'SFX29', zzfx: [0.7, 0.1, 90, 0, 0.15, 0.15, 5, 0.5, 0, 0, 0, 0, 0.03, 1, 0, 0.3, 0, 1, 0, 0.7, 0], minGapMs: 50 },
  dash: { gddId: 'SFX32', zzfx: [0.5, 0.05, 400, 0, 0.01, 0.05, 4, 1, 6, 0, 0, 0, 0, 0.8, 0, 0, 0, 1, 0, 0, 2000] },
  buffGranted: { gddId: 'SFX35', zzfx: [0.6, 0, 520, 0.02, 0.1, 0.3, 1, 1, 3, 0, 0, 0, 0, 0, 0, 0, 0.06, 0.6, 0, 0, 0] },
  moralRevealed: { gddId: 'SFX21', zzfx: [0.7, 0, 523, 0, 0.1, 0.6, 1, 1, 0, 0, 136, 0.08, 0.24, 0, 0, 0, 0.1, 0.5, 0.02, 0, 0] },
  uiMove: { gddId: 'SFX42', zzfx: [0.3, 0.05, 1500, 0, 0, 0.02, 4, 1, 0, 0, 0, 0, 0, 0.5, 0, 0, 0, 1, 0, 0, 2000], minGapMs: 30 },
  uiConfirm: { gddId: 'SFX42', zzfx: [0.5, 0, 660, 0, 0.03, 0.1, 1, 1, 0, 0, 330, 0.04, 0, 0, 0, 0, 0, 1, 0, 0, 0], minGapMs: 60 },
} as const satisfies Record<string, SfxDef>;

export type SfxId = keyof typeof SFX;
export const SFX_IDS = Object.keys(SFX) as SfxId[];

const SILENT_SHIFT_DENIALS: ReadonlySet<ShiftDenyReason> = new Set(['antiDuploToque', 'transicao']);

export interface SfxOutput {
  play: (id: SfxId) => void;
  stop: (id: SfxId) => void;
}

export class SfxRouter {
  private subs = new Subscriptions();
  private era: Era = 'PASSADO';
  private chalkWasFull = false;
  private lastPlayedAt = new Map<SfxId, number>();

  constructor(
    bus: EventBus<GameEvents>,
    private output: SfxOutput,
    private now: () => number = () => performance.now(),
  ) {
    const on: typeof bus.on = (event, handler) => {
      const off = bus.on(event, handler);
      this.subs.add(off);
      return off;
    };
    const byEra = (past: SfxId, future: SfxId) => (this.era === 'FUTURO' ? future : past);

    on('era:changed', ({ era }) => (this.era = era));

    on('time:freezeStart', () => this.fire('shiftExit'));
    on('time:returnStart', () => {
      this.output.stop('rouletteSpin');
      this.fire('shiftReturn');
    });
    on('time:shiftDenied', ({ reason }) => !SILENT_SHIFT_DENIALS.has(reason) && this.fire('shiftDenied'));
    on('giz:changed', ({ valor }) => this.onChalkChanged(valor));

    on('party:swapOut', () => this.fire('chalkPoof'));
    on('party:swapIn', ({ perfect }) => {
      this.fire('swap');
      if (perfect) this.fire('perfectSwap');
    });
    on('party:swapDenied', ({ reason }) => reason !== 'mesmoHeroi' && this.fire('swapDenied'));
    on('party:heroDown', () => this.fire('heroDown'));

    on('player:attack', () => this.fire(byEra('attackPast', 'attackFuture')));
    on('player:hit', ({ crit }) => !crit && this.fire('impact'));
    on('player:crit', () => {
      this.fire('impact');
      this.fire('crit');
    });
    on('player:damaged', () => this.fire('heroHurt'));
    on('player:dash', () => this.fire('dash'));
    on('enemy:killed', () => this.fire(byEra('enemyDeathPast', 'enemyDeathFuture')));

    on('roulette:spinStart', () => this.fire('rouletteSpin'));
    on('roulette:brake', () => {
      this.output.stop('rouletteSpin');
      this.fire('rouletteBrake');
    });
    on('roulette:stopped', () => {
      this.output.stop('rouletteSpin');
      this.fire('rouletteStop');
    });
    on('buffs:granted', ({ ids }) => ids.length > 0 && this.fire('buffGranted'));
    on('moral:revealed', () => this.fire('moralRevealed'));
    on('narration:optionChosen', () => this.fire('uiConfirm'));

    on('ui:navigate', () => this.fire('uiMove'));
    on('ui:confirm', () => this.fire('uiConfirm'));
  }

  dispose(): void {
    this.subs.dispose();
  }

  private onChalkChanged(value: number): void {
    const full = value >= BALANCE.giz.max;
    if (full && !this.chalkWasFull) this.fire('chalkFull');
    this.chalkWasFull = full;
  }

  private fire(id: SfxId): void {
    const minGapMs = (SFX[id] as SfxDef).minGapMs ?? 0;
    const now = this.now();
    const last = this.lastPlayedAt.get(id);
    if (last !== undefined && now - last < minGapMs) return;
    this.lastPlayedAt.set(id, now);
    this.output.play(id);
  }
}
