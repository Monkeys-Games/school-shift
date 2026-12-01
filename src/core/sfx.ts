import type { Era } from '@/config/constants';
import { BALANCE } from '@/config/balance';
import type { HeroId } from '@/data/types';
import { ATTACK_SOUNDS, FINISHER_PITCH, type SfxLayer } from './attackSounds';
import { Subscriptions, type EventBus } from './EventBus';
import type { GameEvents, ShiftDenyReason } from './events';
import { SKILL_SOUNDS } from './skillSounds';
import type { ZzfxParams } from './zzfx';

export interface SfxDef {
  gddId: string;
  zzfx: ZzfxParams;
  minGapMs?: number;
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
  rouletteClick: { gddId: 'SFX10', zzfx: [0.6, 0.05, 100, 0, 0, 0.011, 4, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1000] },
  rouletteTick: { gddId: 'SFX10', zzfx: [0.8, 0.04, 650, 0, 0, 0.025, 1, 1, -15, 0, 0, 0, 0, 0.1, 0, 0, 0, 1, 0, 0, -1500] },
  rouletteBrake: { gddId: 'SFX11', zzfx: [0.2, 0.05, 100, 0.03, 0.12, 0.35, 4, 1, 0, 0, 0, 0, 0.07, 0, 0, 0, 0, 0.6, 0, 0.35, -1400] },
  rouletteStop: { gddId: 'SFX12', zzfx: [0.8, 0, 880, 0, 0.06, 0.4, 1, 1, 0, 0, 440, 0.08, 0, 0, 0, 0, 0.1, 0.5, 0.02, 0, 0] },
  villainCard: { gddId: 'SFX13', zzfx: [0.7, 0, 110, 0.01, 0.15, 0.45, 1, 1, -0.5, 0, -7, 0.1, 0, 0.2, 2, 0, 0, 0.6, 0.05, 0, -800] },
  cardFlip: { gddId: 'SFX14', zzfx: [0.5, 0.1, 900, 0, 0.01, 0.06, 4, 1, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0.6, 0.02, 0, 1500], minGapMs: 40 },
  shieldWhoosh: { gddId: 'SFX22', zzfx: [0.8, 0.08, 220, 0.03, 0.04, 0.12, 1, 1, 3, 0, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, -1200], minGapMs: 40 },
  shieldThump: { gddId: 'SFX22', zzfx: [0.9, 0.05, 140, 0, 0.01, 0.09, 1, 1, -4, 0, 0, 0, 0, 0.4, 0, 0, 0, 1, 0, 0, -900], minGapMs: 40 },
  plasmaBash: { gddId: 'SFX23', zzfx: [0.6, 0.05, 120, 0.01, 0.05, 0.12, 5, 0.3, 6, 0, 0, 0, 0.03, 0.3, 0, 0, 0, 1, 0, 0.5, -1500], minGapMs: 40 },
  bowString: { gddId: 'SFX24', zzfx: [0.7, 0.05, 190, 0, 0.005, 0.06, 1, 1, -3, 0, 0, 0, 0, 0.3, 0, 0, 0, 0.6, 0.015, 0, -1500], minGapMs: 40 },
  arrowWhoosh: { gddId: 'SFX24', zzfx: [0.5, 0.1, 1800, 0.005, 0.01, 0.07, 0, 1, -18, 0, 0, 0, 0, 2.5, 0, 0, 0, 1, 0, 0, 400], minGapMs: 40 },
  arrowThunk: { gddId: 'SFX25', zzfx: [0.9, 0.05, 260, 0, 0.005, 0.05, 1, 1, -6, 0, 0, 0, 0, 0.6, 0, 0, 0, 1, 0, 0, -1200], minGapMs: 40 },
  shieldClang: { gddId: 'SFX33', zzfx: [0.7, 0.05, 420, 0, 0.01, 0.18, 1, 1, 0, 0, 0, 0, 0, 0.1, 160, 0, 0, 0.5, 0.02, 0, 0], minGapMs: 60 },
  reflectTing: { gddId: 'SFX33', zzfx: [0.5, 0.03, 2400, 0, 0.01, 0.15, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0.03, 0.5, 0.01, 0, 0], minGapMs: 60 },
  plasmaBlock: { gddId: 'SFX33', zzfx: [0.6, 0.05, 180, 0, 0.02, 0.12, 5, 0.4, 8, 0, 0, 0, 0.02, 0.2, 0, 0.03, 0, 0.7, 0.02, 0, -2500], minGapMs: 60 },
  reflectZap: { gddId: 'SFX33', zzfx: [0.4, 0.05, 900, 0, 0.01, 0.07, 2, 1, 25, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], minGapMs: 60 },
  laserHit: { gddId: 'SFX25', zzfx: [0.5, 0.05, 1600, 0, 0.01, 0.06, 5, 0.5, -20, 0, 0, 0, 0, 0.5, 0, 0.03, 0, 1, 0, 0, 0], minGapMs: 40 },
  laserShot: { gddId: 'SFX24', zzfx: [0.6, 0.05, 1400, 0, 0.02, 0.09, 2, 1, -22, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, -3000], minGapMs: 40 },
  glassBell: { gddId: 'SFX24', zzfx: [0.4, 0.03, 1320, 0, 0.01, 0.2, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0.02, 0, 0], minGapMs: 40 },
  magicPuff: { gddId: 'SFX24', zzfx: [0.4, 0.08, 600, 0.03, 0.02, 0.1, 0, 1, 2, 0, 0, 0, 0, 2.5, 0, 0, 0, 1, 0, 0, -1500], minGapMs: 40 },
  digitalBeep: { gddId: 'SFX24', zzfx: [0.3, 0, 880, 0, 0.04, 0.01, 5, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], minGapMs: 40 },
  glitchBurst: { gddId: 'SFX24', zzfx: [0.4, 0.05, 300, 0, 0.05, 0.05, 5, 0.5, 8, 0, 0, 0, 0.02, 0, 0, 0.08, 0, 1, 0, 0, -2500], minGapMs: 40 },
  bladeSwish: { gddId: 'SFX22', zzfx: [0.5, 0.1, 1400, 0.005, 0.01, 0.05, 0, 1, 10, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, 200], minGapMs: 40 },
  thermalHum: { gddId: 'SFX23', zzfx: [0.35, 0.05, 120, 0, 0.04, 0.03, 2, 1, 0, 0, 0, 0, 0.02, 0, 0, 0, 0, 1, 0, 0.5, -1000], minGapMs: 40 },
  staffWhoosh: { gddId: 'SFX22', zzfx: [0.6, 0.08, 500, 0.02, 0.02, 0.07, 1, 1, 0, 0, 0, 0, 0, 2.5, 0, 0, 0, 1, 0, 0, -1800], minGapMs: 40 },
  staffKnock: { gddId: 'SFX22', zzfx: [0.8, 0.05, 420, 0, 0, 0.04, 1, 1, -10, 0, 0, 0, 0, 0.1, 0, 0, 0, 1, 0, 0, -1500], minGapMs: 40 },
  needleHiss: { gddId: 'SFX23', zzfx: [0.35, 0.05, 100, 0, 0.02, 0.04, 4, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1000], minGapMs: 40 },
  needleClick: { gddId: 'SFX23', zzfx: [0.4, 0.05, 2600, 0, 0, 0.012, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], minGapMs: 40 },
  lutePluck: { gddId: 'SFX22', zzfx: [0.35, 0, 146.83, 0, 0.01, 0.22, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0.02, 0, -2000] },
  lowPuff: { gddId: 'SFX22', zzfx: [0.4, 0.05, 150, 0.02, 0.02, 0.08, 1, 1, 0, 0, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, -600], minGapMs: 40 },
  kick: { gddId: 'SFX23', zzfx: [1, 0, 150, 0, 0, 0.07, 0, 1, -4, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], minGapMs: 40 },
  synthWub: { gddId: 'SFX23', zzfx: [0.45, 0, 110, 0.01, 0.08, 0.06, 2, 1, 0, 0, 0, 0, 0.04, 0, 0, 0, 0, 1, 0, 0.6, -1200], minGapMs: 40 },
  flaskWhoosh: { gddId: 'SFX24', zzfx: [0.5, 0.08, 700, 0.02, 0.01, 0.08, 0, 1, 4, 0, 0, 0, 0, 2.5, 0, 0, 0, 1, 0, 0, -2000], minGapMs: 40 },
  flaskClink: { gddId: 'SFX24', zzfx: [0.3, 0.1, 1700, 0, 0.01, 0.08, 0, 1, 0, 0, 500, 0.025, 0, 0, 0, 0, 0, 1, 0, 0, 0], minGapMs: 40 },
  capsuleClick: { gddId: 'SFX24', zzfx: [0.35, 0.05, 2400, 0, 0, 0.012, 5, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, -3000], minGapMs: 40 },
  punchWhoosh: { gddId: 'SFX22', zzfx: [0.9, 0.1, 300, 0.005, 0.01, 0.06, 1, 1, -3, 0, 0, 0, 0, 2.5, 0, 0, 0, 1, 0, 0, -1200], minGapMs: 40 },
  wrapThud: { gddId: 'SFX22', zzfx: [0.8, 0.1, 120, 0, 0.01, 0.06, 0, 1, -3, 0, 0, 0, 0, 0.5, 0, 0, 0, 1, 0, 0, -700], minGapMs: 40 },
  servoWhir: { gddId: 'SFX23', zzfx: [0.5, 0.1, 200, 0, 0.02, 0.05, 5, 0.4, 10, 0, 0, 0, 0, 0.2, 0, 0.02, 0, 1, 0, 0, -2500], minGapMs: 40 },
  metalClank: { gddId: 'SFX23', zzfx: [0.5, 0.05, 520, 0, 0.01, 0.08, 0, 1, 0, 0, 0, 0, 0, 0, 140, 0, 0, 1, 0, 0, 0], minGapMs: 40 },
  leatherCreak: { gddId: 'SFX33', zzfx: [0.35, 0.05, 120, 0.02, 0.12, 0.06, 2, 1, 1, 0, 0, 0, 0.025, 0.5, 0, 0, 0, 1, 0, 0.7, -1500] },
  forceFieldUp: { gddId: 'SFX33', zzfx: [0.5, 0.05, 110, 0.05, 0.25, 0.15, 5, 0.5, 6, 0, 0, 0, 0, 0.1, 0, 0, 0, 0.8, 0, 0, -2000] },
  groundSlam: { gddId: 'SFX34', zzfx: [1, 0.05, 70, 0, 0.04, 0.3, 1, 1, -1, 0, 0, 0, 0, 1.5, 0, 0, 0, 0.7, 0.02, 0, -700] },
  thrusterBurst: { gddId: 'SFX34', zzfx: [0.5, 0.05, 200, 0.03, 0.08, 0.12, 4, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -2500] },
  bowDraw: { gddId: 'SFX33', zzfx: [0.35, 0.05, 150, 0.05, 0.35, 0.1, 2, 1, 1.5, 0, 0, 0, 0, 0.6, 0, 0, 0, 1, 0, 0, -1200] },
  chargeUp: { gddId: 'SFX33', zzfx: [0.4, 0, 200, 0.02, 0.6, 0.1, 2, 1, 3, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, -2500] },
  iceCrackle: { gddId: 'SFX34', zzfx: [0.4, 0.1, 1500, 0, 0.2, 0.1, 5, 0.3, 4, 0, 0, 0, 0.04, 0.5, 0, 0.05, 0, 1, 0, 0.8, 1500] },
  freezeHum: { gddId: 'SFX34', zzfx: [0.4, 0, 1800, 0, 0.15, 0.2, 5, 0.5, -3, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, -4000] },
  darkWhoosh: { gddId: 'SFX33', zzfx: [0.6, 0.08, 250, 0.03, 0.03, 0.12, 0, 1, -2, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, -900] },
  teleportZip: { gddId: 'SFX33', zzfx: [0.4, 0.05, 600, 0, 0.02, 0.06, 0, 1, 60, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0] },
  smokePuff: { gddId: 'SFX34', zzfx: [0.5, 0.05, 200, 0.08, 0.05, 0.3, 4, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -600] },
  cloakHiss: { gddId: 'SFX34', zzfx: [0.4, 0.05, 3000, 0.01, 0.2, 0.2, 0, 1, -8, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, 1000] },
  choirAah: { gddId: 'SFX33', zzfx: [0.25, 0, 293.66, 0.15, 0.35, 0.3, 1, 1, 0, 0, 0, 0, 0.2, 0.05, 0, 0, 0, 1, 0, 0.15, -1200] },
  nanoHum: { gddId: 'SFX33', zzfx: [0.3, 0, 220, 0.1, 0.5, 0.2, 2, 1, 0, 0, 0, 0, 0.05, 0, 0, 0, 0, 1, 0, 0.4, -800] },
  synthNote: { gddId: 'SFX34', zzfx: [0.3, 0, 293.66, 0, 0.05, 0.15, 5, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0.02, 0, -2500] },
  vinylScratch: { gddId: 'SFX33', zzfx: [0.5, 0.05, 300, 0, 0.08, 0.04, 2, 1, 30, 0, -500, 0.06, 0, 1.5, 0, 0, 0, 1, 0, 0, -3000] },
  whistle: { gddId: 'SFX34', zzfx: [0.35, 0, 1175, 0.03, 0.2, 0.1, 0, 1, 0.5, 0, 0, 0, 0, 0.02, 0, 0, 0, 1, 0, 0, 0] },
  handClap: { gddId: 'SFX34', zzfx: [0.5, 0.05, 100, 0, 0.01, 0.08, 4, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 600] },
  glassBreak: { gddId: 'SFX33', zzfx: [0.5, 0.1, 2500, 0, 0.03, 0.2, 4, 1, 0, 0, 0, 0, 0.03, 1, 0, 0, 0, 0.6, 0.02, 0.5, 2000] },
  bubbles: { gddId: 'SFX33', zzfx: [0.35, 0.1, 350, 0, 0.3, 0.1, 0, 1, 10, 0, 0, 0, 0.06, 0, 0, 0, 0, 1, 0, 0.6, 0] },
  capsulePop: { gddId: 'SFX33', zzfx: [0.6, 0.05, 800, 0, 0.01, 0.06, 5, 0.5, -30, 0, 0, 0, 0, 0.5, 0, 0.02, 0, 1, 0, 0, -3000] },
  gasHiss: { gddId: 'SFX33', zzfx: [0.35, 0.05, 100, 0.02, 0.3, 0.2, 4, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1500] },
  clothGrab: { gddId: 'SFX33', zzfx: [0.4, 0.1, 400, 0, 0.03, 0.06, 4, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1500] },
  clawLock: { gddId: 'SFX33', zzfx: [0.5, 0.05, 700, 0, 0.01, 0.05, 5, 0.3, 0, 0, -300, 0.025, 0, 0, 0, 0.02, 0, 1, 0, 0, 0] },
  impact: { gddId: 'SFX25', zzfx: [0.9, 0.05, 240, 0, 0.01, 0.08, 0, 1, -6, 0, 0, 0, 0, 0.3, 0, 0, 0, 1, 0, 0, -1500], minGapMs: 40 },
  impactSnap: { gddId: 'SFX25', zzfx: [0.5, 0.05, 1200, 0, 0.005, 0.025, 0, 1, 0, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, 500], minGapMs: 40 },
  crit: { gddId: 'SFX26', zzfx: [0.9, 0, 2200, 0, 0.02, 0.2, 1, 1, 0, 0, 0, 0, 0, 0, 3, 0, 0.04, 0.5, 0, 0, 0], minGapMs: 60 },
  heroHurt: { gddId: 'SFX27', zzfx: [1, 0.1, 180, 0, 0.03, 0.12, 2, 1.5, -3, 0, 0, 0, 0, 0.3, 0, 0.1, 0, 1, 0, 0, -1500], minGapMs: 80 },
  heroDown: { gddId: 'SFX28', zzfx: [1, 0, 400, 0, 0.1, 0.5, 1, 1, -1.2, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.7, 0.05, 0, 0] },
  enemyDeathPast: { gddId: 'SFX29', zzfx: [0.8, 0.2, 600, 0, 0.15, 0.15, 4, 1, -1, 0, 0, 0, 0.04, 0.6, 0, 0.1, 0, 1, 0, 0.8, -3000], minGapMs: 50 },
  enemyDeathFuture: { gddId: 'SFX29', zzfx: [0.7, 0.1, 90, 0, 0.15, 0.15, 5, 0.5, 0, 0, 0, 0, 0.03, 1, 0, 0.3, 0, 1, 0, 0.7, 0], minGapMs: 50 },
  dash: { gddId: 'SFX32', zzfx: [0.6, 0.05, 500, 0.05, 0.02, 0.1, 0, 1, 6, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, -2500] },
  buffGranted: { gddId: 'SFX35', zzfx: [0.6, 0, 520, 0.02, 0.1, 0.3, 1, 1, 3, 0, 0, 0, 0, 0, 0, 0, 0.06, 0.6, 0, 0, 0] },
  moralRevealed: { gddId: 'SFX21', zzfx: [0.7, 0, 523, 0, 0.1, 0.6, 1, 1, 0, 0, 136, 0.08, 0.24, 0, 0, 0, 0.1, 0.5, 0.02, 0, 0] },
  uiMove: { gddId: 'SFX42', zzfx: [0.3, 0.05, 1500, 0, 0, 0.02, 4, 1, 0, 0, 0, 0, 0, 0.5, 0, 0, 0, 1, 0, 0, 2000], minGapMs: 30 },
  uiConfirm: { gddId: 'SFX42', zzfx: [0.5, 0, 660, 0, 0.03, 0.1, 1, 1, 0, 0, 330, 0.04, 0, 0, 0, 0, 0, 1, 0, 0, 0], minGapMs: 60 },
} as const satisfies Record<string, SfxDef>;

export type SfxId = keyof typeof SFX;
export const SFX_IDS = Object.keys(SFX) as SfxId[];

const SILENT_SHIFT_DENIALS: ReadonlySet<ShiftDenyReason> = new Set(['antiDuploToque', 'transicao']);
const ROULETTE_MIN_PITCH = 0.9;
const MELEE_HIT: readonly SfxId[] = ['impact', 'impactSnap'];

export interface SfxCue {
  rate?: number;
  delayMs?: number;
}

export interface SfxOutput {
  play: (id: SfxId, cue?: SfxCue) => void;
}

export class SfxRouter {
  private subs = new Subscriptions();
  private era: Era = 'PASSADO';
  private chalkWasFull = false;
  private lastPlayedAt = new Map<SfxId, number>();
  private activeHero: HeroId | null = null;
  private strikeDueAt = 0;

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
    on('time:returnStart', () => this.fire('shiftReturn'));
    on('time:shiftDenied', ({ reason }) => !SILENT_SHIFT_DENIALS.has(reason) && this.fire('shiftDenied'));
    on('giz:changed', ({ valor }) => this.onChalkChanged(valor));

    on('party:swapOut', () => this.fire('chalkPoof'));
    on('party:swapIn', ({ heroId, perfect }) => {
      this.activeHero = heroId;
      this.strikeDueAt = 0;
      this.fire('swap');
      if (perfect) this.fire('perfectSwap');
    });
    on('party:swapDenied', ({ reason }) => reason !== 'mesmoHeroi' && this.fire('swapDenied'));
    on('party:heroDown', () => this.fire('heroDown'));

    on('player:swing', ({ heroId }) => this.onSwing(heroId));
    on('player:attack', (attack) => this.onAttack(attack));
    on('player:hit', ({ crit }) => !crit && this.playHit(this.hitSounds()));
    on('player:crit', () => this.playHit([...this.hitSounds(), 'crit']));
    on('player:damaged', () => this.fire('heroHurt'));
    on('player:dash', () => this.fire('dash'));
    on('player:skill', ({ heroId }) => this.playLayers(SKILL_SOUNDS[heroId].skill[this.era]));
    on('player:chargeReleased', ({ heroId }) => this.playLayers(SKILL_SOUNDS[heroId].release?.[this.era] ?? []));
    on('party:entryFired', ({ heroId }) => this.playLayers(SKILL_SOUNDS[heroId].entry[this.era]));
    on('player:blocked', ({ reflected }) => {
      this.fire(byEra('shieldClang', 'plasmaBlock'));
      if (reflected) this.fire(byEra('reflectTing', 'reflectZap'));
    });
    on('enemy:killed', () => this.fire(byEra('enemyDeathPast', 'enemyDeathFuture')));

    on('roulette:tick', ({ speed }) => this.onRouletteTick(speed));
    on('roulette:brake', () => this.fire('rouletteBrake'));
    on('roulette:stopped', () => this.fire('rouletteStop'));
    on('roulette:cardFlipped', ({ vilao }) => this.fire(vilao ? 'villainCard' : 'cardFlip'));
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

  private onRouletteTick(speed: number): void {
    const rate = ROULETTE_MIN_PITCH + (1 - ROULETTE_MIN_PITCH) * speed;
    this.fire('rouletteClick');
    this.fire('rouletteTick', { rate });
  }

  private playHit(ids: readonly SfxId[]): void {
    const delayMs = Math.max(0, this.strikeDueAt - this.now());
    for (const id of ids) this.fire(id, { delayMs });
  }

  private hitSounds(): readonly SfxId[] {
    const heroHit = this.activeHero && ATTACK_SOUNDS[this.activeHero].hit?.[this.era];
    return heroHit ? [heroHit] : MELEE_HIT;
  }

  private playLayers(layers: readonly SfxLayer[]): void {
    for (const layer of layers) this.output.play(layer.id, { rate: layer.rate ?? 1, delayMs: layer.offsetMs ?? 0 });
  }

  private onSwing(heroId: HeroId): void {
    this.activeHero = heroId;
    this.strikeDueAt = this.now() + ATTACK_SOUNDS[heroId].hitAtMs;
  }

  private onAttack({ heroId, comboStep }: GameEvents['player:attack']): void {
    this.activeHero = heroId;
    const sound = ATTACK_SOUNDS[heroId];
    const pitch = comboStep === sound.finisherStep ? FINISHER_PITCH : 1;
    for (const layer of sound.layers[this.era]) {
      this.fire(layer.id, { rate: pitch * (layer.rate ?? 1), delayMs: sound.hitAtMs + (layer.offsetMs ?? 0) });
    }
  }

  private fire(id: SfxId, cue?: SfxCue): void {
    const minGapMs = (SFX[id] as SfxDef).minGapMs ?? 0;
    const now = this.now();
    const last = this.lastPlayedAt.get(id);
    if (last !== undefined && now - last < minGapMs) return;
    this.lastPlayedAt.set(id, now);
    this.output.play(id, cue);
  }
}
