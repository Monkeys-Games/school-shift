export type MoodTier = 'guard' | 'dungeon' | 'catacomb' | 'throne';
export type LightTone = 'warm' | 'ember';

export interface ArenaMood {
  tier: MoodTier;
  ambientDarkness: number;
  roomLight: number;
  litTorchDistances: readonly number[];
  torchFixture: 'tocha' | 'braseiro';
  lightTone: LightTone;
  banner: 'pr05_estandarte' | 'pr05_estandarte_rasgado';
  wallExtras: readonly string[];
  edgeDecalOneIn: number;
  floorExtras: readonly string[];
  floorExtraOneIn: number;
  candles: number;
  carpet: boolean;
}

export const BOSS_DEPTH = 6;
const DUNGEON_FROM_DEPTH = 2;
const CATACOMB_FROM_DEPTH = 4;
const NO_EXTRAS = 0;

const MOODS: Record<MoodTier, ArenaMood> = {
  guard: {
    tier: 'guard',
    ambientDarkness: 0.4,
    roomLight: 0.75,
    litTorchDistances: [3, 9],
    torchFixture: 'tocha',
    lightTone: 'warm',
    banner: 'pr05_estandarte',
    wallExtras: [],
    edgeDecalOneIn: 6,
    floorExtras: [],
    floorExtraOneIn: NO_EXTRAS,
    candles: 0,
    carpet: false,
  },
  dungeon: {
    tier: 'dungeon',
    ambientDarkness: 0.5,
    roomLight: 0.6,
    litTorchDistances: [3],
    torchFixture: 'tocha',
    lightTone: 'warm',
    banner: 'pr05_estandarte',
    wallExtras: ['pr05_correntes_0'],
    edgeDecalOneIn: 4,
    floorExtras: ['pr05_ossos_0', 'pr05_ossos_1', 'pr05_mancha_0'],
    floorExtraOneIn: 28,
    candles: 2,
    carpet: false,
  },
  catacomb: {
    tier: 'catacomb',
    ambientDarkness: 0.6,
    roomLight: 0.45,
    litTorchDistances: [3],
    torchFixture: 'tocha',
    lightTone: 'warm',
    banner: 'pr05_estandarte_rasgado',
    wallExtras: ['pr05_correntes_0', 'pr05_garras_0'],
    edgeDecalOneIn: 3,
    floorExtras: ['pr05_ossos_0', 'pr05_ossos_1', 'pr05_cranio_0', 'pr05_mancha_0'],
    floorExtraOneIn: 16,
    candles: 4,
    carpet: false,
  },
  throne: {
    tier: 'throne',
    ambientDarkness: 0.66,
    roomLight: 0.4,
    litTorchDistances: [3, 9],
    torchFixture: 'braseiro',
    lightTone: 'ember',
    banner: 'pr05_estandarte_rasgado',
    wallExtras: ['pr05_correntes_0', 'pr05_garras_0'],
    edgeDecalOneIn: 3,
    floorExtras: ['pr05_cranio_0', 'pr05_ossos_0', 'pr05_ossos_1'],
    floorExtraOneIn: 34,
    candles: 4,
    carpet: true,
  },
};

export function moodTier(depth: number): MoodTier {
  if (depth >= BOSS_DEPTH) return 'throne';
  if (depth >= CATACOMB_FROM_DEPTH) return 'catacomb';
  if (depth >= DUNGEON_FROM_DEPTH) return 'dungeon';
  return 'guard';
}

export function arenaMood(depth: number): ArenaMood {
  return MOODS[moodTier(depth)];
}
