import { fxEra } from '@/core/combatFx';
import type { Era } from '@/config/constants';
import drawnRadii from '@/core/areaFxRadii.json';

export type AreaFxId =
  | 'shockwave'
  | 'frontShield'
  | 'frontShieldReflect'
  | 'chargeShot'
  | 'shieldBubble'
  | 'runeCircle'
  | 'freeze'
  | 'sanctuary'
  | 'toxicPuddle'
  | 'cauldron'
  | 'flaskBurst'
  | 'enemySwing'
  | 'coneWarning'
  | 'circleWarningRing'
  | 'circleWarningFill'
  | 'summon'
  | 'lineWarning'
  | 'arrowHead'
  | 'shieldLink'
  | 'chain'
  | 'shadowPool'
  | 'dustTrail'
  | 'laser'
  | 'laserEmitter'
  | 'laserImpact'
  | 'electricTrail'
  | 'sweepWarning'
  | 'eraser'
  | 'eraserDust'
  | 'warmSide'
  | 'coldSide'
  | 'oath'
  | 'turret'
  | 'turretShot'
  | 'smoke';

export interface AreaFxEntry {
  code: string;
  name: string;
  perEra: boolean;
  loops: boolean;
  framePx: number;
  openings?: readonly number[];
}

export const CONE_OPENINGS_DEG = [90, 120, 144] as const;

const entry = (code: string, name: string, framePx: number, perEra = false, loops = false): AreaFxEntry => ({ code, name, perEra, loops, framePx });

export const AREA_FX: Record<AreaFxId, AreaFxEntry> = {
  shockwave: entry('fx15', 'onda_choque', 96, true),
  frontShield: entry('fx16', 'escudo', 32, true, true),
  frontShieldReflect: entry('fx16', 'escudo_reflexo', 32, true),
  chargeShot: entry('fx17', 'carga', 32),
  shieldBubble: entry('fx18', 'escudo', 32, false, true),
  runeCircle: entry('fx19', 'circulo_runico', 128, true),
  freeze: entry('fx20', 'congelar', 96, true),
  sanctuary: entry('fx21', 'santuario', 128, true),
  toxicPuddle: entry('fx22', 'poca', 32, true),
  cauldron: entry('fx23', 'caldeirao', 128, true),
  flaskBurst: entry('fx24', 'frasco', 48, true),
  enemySwing: { ...entry('fx25', 'golpe_inimigo', 64), openings: CONE_OPENINGS_DEG },
  coneWarning: { ...entry('fx26', 'aviso_cone', 64), openings: CONE_OPENINGS_DEG },
  circleWarningRing: entry('fx27', 'aviso_circulo', 128, false, true),
  circleWarningFill: entry('fx27', 'aviso_circulo_preenche', 128),
  summon: entry('fx28', 'invocacao', 32, true),
  lineWarning: entry('fx29', 'aviso_linha', 16, false, true),
  arrowHead: entry('fx29', 'aviso_seta', 16),
  shieldLink: entry('fx30', 'elo_escudo', 16),
  chain: entry('fx31', 'corrente', 16, false, true),
  shadowPool: entry('fx32', 'poca_sombra', 48, false, true),
  dustTrail: entry('fx32', 'rastro_poeira', 32, false, true),
  laser: entry('fx33', 'laser', 16, false, true),
  laserEmitter: entry('fx33', 'laser_emissor', 16, false, true),
  laserImpact: entry('fx33', 'laser_impacto', 16, false, true),
  electricTrail: entry('fx34', 'rastro_eletrico', 24, false, true),
  sweepWarning: entry('fx35', 'varrida_aviso', 16, false, true),
  eraser: entry('fx35', 'varrida_apagador', 32),
  eraserDust: entry('fx35', 'varrida_po', 32),
  warmSide: entry('fx36', 'lado_quente', 32, false, true),
  coldSide: entry('fx36', 'lado_frio', 32, false, true),
  oath: entry('fx37', 'juramento', 128),
  turret: entry('fx38', 'torre', 16, true, true),
  turretShot: entry('fx38', 'torre_tiro', 16, true),
  smoke: entry('fx39', 'fumaca', 48),
};

const IDLE_SUFFIX = '_idle';

export function nearestOpening(openings: readonly number[], halfAngleRad: number): number {
  const deg = (halfAngleRad * 2 * 180) / Math.PI;
  return openings.reduce((best, o) => (Math.abs(o - deg) < Math.abs(best - deg) ? o : best));
}

export function areaFxKey(id: AreaFxId, era: Era, halfAngleRad?: number): string {
  const fx = AREA_FX[id];
  const base = fx.perEra ? `${fx.code}_${fxEra(era)}_${fx.name}` : `${fx.code}_${fx.name}`;
  const opening = fx.openings && halfAngleRad !== undefined ? `_${nearestOpening(fx.openings, halfAngleRad)}` : '';
  return fx.loops ? `${base}${opening}${IDLE_SUFFIX}` : `${base}${opening}`;
}

export function zoneKeys(id: AreaFxId, era: Era): { intro: string; idle: string } {
  const intro = areaFxKey(id, era);
  return { intro, idle: `${intro}${IDLE_SUFFIX}` };
}

const MEASURED_AREAS: ReadonlySet<AreaFxId> = new Set<AreaFxId>([
  'shockwave',
  'freeze',
  'runeCircle',
  'sanctuary',
  'cauldron',
  'toxicPuddle',
  'flaskBurst',
  'enemySwing',
  'coneWarning',
  'circleWarningRing',
  'circleWarningFill',
  'oath',
  'shadowPool',
  'dustTrail',
  'electricTrail',
  'smoke',
]);
const REFERENCE_ERA: Era = 'PASSADO';
const REFERENCE_OPENING_DEG = 120;
const DRAWN_RADII: Readonly<Record<string, number>> = drawnRadii;

export function referenceKey(id: AreaFxId): string {
  const halfAngle = AREA_FX[id].openings ? (REFERENCE_OPENING_DEG * Math.PI) / 360 : undefined;
  const key = areaFxKey(id, REFERENCE_ERA, halfAngle);
  const idle = `${key}${IDLE_SUFFIX}`;
  return idle in DRAWN_RADII ? idle : key;
}

export function isMeasuredArea(id: AreaFxId): boolean {
  return MEASURED_AREAS.has(id);
}

export function drawnRadius(id: AreaFxId): number {
  const measured = isMeasuredArea(id) ? DRAWN_RADII[referenceKey(id)] : undefined;
  return measured ?? AREA_FX[id].framePx / 2;
}

export function areaScale(radius: number, drawn: number): number {
  return radius / drawn;
}

export function outroStartMs(durationMs: number, introMs: number, outroMs: number): number {
  return Math.max(introMs, durationMs - outroMs);
}

export function segmentLength(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}
