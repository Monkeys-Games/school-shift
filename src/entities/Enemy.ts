import Phaser from 'phaser';
import { BALANCE } from '@/config/balance';
import type { Era } from '@/config/constants';
import { animKey, artScaleFor, bossAnimPrefix, enemyAnimPrefix, enemyArtId, type AnimAction } from '@/core/animations';
import type { EnemyDef } from '@/data/types';
import type { EnemyMark, SynergyTarget } from '@/systems/SynergyEffects';
import type { EnemyBehavior } from './behaviors/types';
import { interruptsWindup } from '@/core/interruption';
import { SpriteAnimator } from './SpriteAnimator';
import { depthForFeet } from '@/core/depthSort';
import { GroundShadow } from '@/entities/GroundShadow';

export interface EnemyMods {
  hp: number;
  dano: number;
  vel: number;
}

/** Enxame (E04): o grupo de 6 conta como 1 abate (F09). */
export interface EnemyGroup {
  restantes: number;
}

export interface Dot {
  tipo: 'sangramento' | 'veneno' | 'acido';
  /** Dano por tique. */
  dano: number;
  intervaloMs: number;
  proximo: number;
  ate: number;
}

const BOSS_PLACEHOLDER_SCALE = 3;
const BOSS_PLACEHOLDER_TINT = 0xb0a0ff;
const ELITE_PLACEHOLDER_SCALE = 1.8;
const SWARM_PLACEHOLDER_SCALE = 0.6;

function placeholderScaleFor(def: EnemyDef): number {
  if (def.comportamento === 'boss') return BOSS_PLACEHOLDER_SCALE;
  if (def.elite) return ELITE_PLACEHOLDER_SCALE;
  if (def.comportamento === 'swarm') return SWARM_PLACEHOLDER_SCALE;
  return 1;
}

/**
 * Inimigo. O que ele FAZ vem do `behavior` (entities/behaviors, um por `def.comportamento`);
 * aqui ficam só atributos e status (atordoado, congelado, lento, enfraquecido, DoTs, escudo).
 * Cada inimigo é UM comportamento com DUAS skins (Passado/Futuro) — GDD 6.1.
 */
const CORPSE_TEXTURE = '__DEFAULT';
const STUNNED_ACTION = 'stunned';
const CORPSE_LINGER_MS = 900;
const CORPSE_FADE_MS = 500;

export class Enemy extends Phaser.Physics.Arcade.Sprite implements SynergyTarget {
  private readonly shadow: GroundShadow;
  def: EnemyDef;
  behavior!: EnemyBehavior;
  hp: number;
  hpMax: number;
  dano: number;
  velocidade: number;
  grupo?: EnemyGroup;
  /** false = morrer não dá XP/Notas/Giz (Estandartes, bombardeiro que explodiu sozinho…). */
  recompensa = true;
  readonly facing = new Phaser.Math.Vector2(-1, 0);

  escudo = 0;
  atordoadoAte = 0;
  holdAction: AnimAction | undefined;
  congeladoAte = 0;
  interruptions = 0;
  lentoAte = 0;
  lentoFator = 0;
  enfraquecidoAte = 0;
  vulneravelAte = 0;
  vulneravelMult = 1;
  invulneravel = false;
  /** Último dano recebido (X07 Regeneração começa 3 s depois). */
  ultimoDanoEm = 0;
  dots: Dot[] = [];
  /** Objetos extras (rótulos, auras) destruídos junto com o inimigo. */
  extras: Phaser.GameObjects.GameObject[] = [];
  private baseTint: number | null = null;
  private animator: SpriteAnimator;
  private era: Era = 'PASSADO';
  private bossPhase = 0;
  private form: string | undefined;
  private readonly marks = new Map<EnemyMark, number>();
  private stunnedUntil = 0;

  mark(mark: EnemyMark, now: number, durationMs = BALANCE.synergy.statusMarkMs): void {
    this.marks.set(mark, Math.max(this.marks.get(mark) ?? 0, now + durationMs));
  }

  hasMark(mark: EnemyMark, now: number): boolean {
    return now < (this.marks.get(mark) ?? 0);
  }

  isStunned(now: number): boolean {
    return now < this.stunnedUntil;
  }

  isFrozen(now: number): boolean {
    return now < this.congeladoAte;
  }

  thaw(now: number): void {
    this.congeladoAte = Math.min(this.congeladoAte, now);
  }

  constructor(scene: Phaser.Scene, x: number, y: number, def: EnemyDef, era: Era, mods: EnemyMods = { hp: 1, dano: 1, vel: 1 }) {
    super(scene, x, y, def.comportamento === 'static' ? 'banner' : `enemy-${era}`);
    this.def = def;
    // GDD DA-26: no Futuro −10% HP; no Passado +10% (chefes e objetos não variam).
    const fixo = def.comportamento === 'boss' || def.comportamento === 'static';
    const eraHp = fixo ? 1 : era === 'FUTURO' ? 0.9 : 1.1;
    this.hp = this.hpMax = Math.max(1, Math.round(def.hp * eraHp * mods.hp));
    this.dano = Math.round(def.dano * mods.dano);
    this.velocidade = def.velocidade * mods.vel;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
    this.shadow = new GroundShadow(scene);
    const scale = placeholderScaleFor(def);
    const placeholder = this.placeholderKey(era);
    const frame = scene.textures.getFrame(placeholder);
    this.animator = new SpriteAnimator(this, placeholder, scale, { width: frame.realWidth, height: frame.realHeight, anchor: 'feet' });
    this.era = era;
    this.animator.setSource(this.animPrefix(), placeholder);
    this.animator.setPlaceholderScale(scale);
    if (def.comportamento === 'boss') this.setBaseTint(this.bossBaseTint());
    if (def.comportamento === 'static') (this.body as Phaser.Physics.Arcade.Body).setImmovable(true);
  }

  private placeholderKey(era: Era): string {
    return this.def.comportamento === 'static' ? 'banner' : `enemy-${era}`;
  }

  setEra(era: Era): void {
    this.era = era;
    this.animator.setSource(this.animPrefix(), this.placeholderKey(era));
  }

  setBossPhase(phaseIndex: number): void {
    this.bossPhase = phaseIndex;
    this.animator.setSource(this.animPrefix(), this.placeholderKey(this.era));
  }

  setForm(form: string | undefined): void {
    this.form = form;
    this.animator.setSource(this.animPrefix(), this.placeholderKey(this.era));
  }

  hasArt(): boolean {
    return this.animator.hasArt();
  }

  private animPrefix(): string {
    return this.isBoss ? bossAnimPrefix(this.def.id, this.bossPhase) : enemyAnimPrefix(enemyArtId(this.def), this.era, this.form);
  }

  setPlaceholderScale(scale: number): void {
    this.animator.setPlaceholderScale(scale);
  }

  facePlaceholder(): void {
    if (!this.animator.hasArt()) this.setFlipX(this.facing.x < 0);
  }

  dropCorpse(): void {
    const key = animKey(this.animPrefix(), 'death');
    if (!this.scene.anims.exists(key)) return;
    const corpse = this.scene.add.sprite(this.x, this.y, CORPSE_TEXTURE).setScale(artScaleFor(this.animPrefix())).setFlipX(this.flipX).setDepth(this.depth);
    corpse.play(key);
    this.scene.tweens.add({ targets: corpse, alpha: 0, delay: CORPSE_LINGER_MS, duration: CORPSE_FADE_MS, onComplete: () => corpse.destroy() });
  }

  playAction(action: AnimAction): boolean {
    return this.animator.play(action, this.facing.x, this.facing.y);
  }

  isPlayingOneShot(): boolean {
    return this.animator.isPlayingOneShot();
  }

  protected override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    const moving = !!body && !this.scene.physics.world.isPaused && body.velocity.lengthSq() > 1;
    if (body) this.sortByFeet(body);
    const hold = time < this.atordoadoAte ? STUNNED_ACTION : this.holdAction;
    this.animator.update(moving, this.facing.x, this.facing.y, hold);
  }

  get hitRadius(): number {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    return body ? body.width / 2 : this.displayWidth / 2;
  }

  get isBoss(): boolean {
    return this.def.comportamento === 'boss';
  }

  /** Pode ser empurrado/arremessado? */
  get pesado(): boolean {
    return this.def.elite || this.isBoss || this.def.comportamento === 'static';
  }

  podeAgir(now: number): boolean {
    return now >= this.atordoadoAte && now >= this.congeladoAte;
  }

  /** Lento, congelado ou atordoado (para M06 e Duplas). */
  controlado(now: number): boolean {
    return !this.podeAgir(now) || now < this.lentoAte;
  }

  velMult(now: number): number {
    return now < this.lentoAte ? 1 - this.lentoFator : 1;
  }

  /** Dano que este inimigo causa agora (Caldeirão: −20% dentro da nuvem). */
  danoSaida(now: number, base = this.dano): number {
    return Math.round(base * (now < this.enfraquecidoAte ? 0.8 : 1));
  }

  aplicarLento(fator: number, ms: number, now: number): void {
    if (this.isBoss) fator *= 0.5; // chefes resistem a controle
    if (now >= this.lentoAte || fator >= this.lentoFator) this.lentoFator = fator;
    this.lentoAte = Math.max(this.lentoAte, now + ms);
  }

  congelar(ms: number, now: number): void {
    const frozenMs = this.isBoss ? ms * 0.3 : ms;
    this.congeladoAte = Math.max(this.congeladoAte, now + frozenMs);
    this.interruptIfLong(frozenMs);
    this.setVelocity(0, 0);
  }

  atordoar(ms: number, now: number): void {
    const stunnedMs = this.isBoss ? ms * 0.3 : ms;
    this.atordoadoAte = Math.max(this.atordoadoAte, now + stunnedMs);
    this.stunnedUntil = Math.max(this.stunnedUntil, this.atordoadoAte);
    this.animator.interruptOneShot();
    this.interruptIfLong(stunnedMs);
    this.setVelocity(0, 0);
  }

  holdStill(ms: number, now: number): void {
    this.atordoadoAte = Math.max(this.atordoadoAte, now + ms);
    this.interruptIfLong(ms);
  }

  interrupt(): void {
    this.interruptions++;
  }

  private interruptIfLong(controlMs: number): void {
    if (interruptsWindup(controlMs)) this.interrupt();
  }

  adicionarDot(d: Omit<Dot, 'proximo'>, now: number): void {
    const existente = this.dots.find((x) => x.tipo === d.tipo);
    if (existente) {
      existente.ate = Math.max(existente.ate, d.ate);
      existente.dano = Math.max(existente.dano, d.dano);
    } else {
      this.dots.push({ ...d, proximo: now + d.intervaloMs });
    }
  }

  /** Move em direção a um ponto com a velocidade dada (já considera lentidão). */
  moverPara(x: number, y: number, vel: number, now: number): void {
    const dir = new Phaser.Math.Vector2(x - this.x, y - this.y);
    if (dir.lengthSq() < 4) {
      this.setVelocity(0, 0);
      return;
    }
    dir.normalize();
    this.facing.copy(dir);
    this.facePlaceholder();
    dir.scale(vel * this.velMult(now));
    this.setVelocity(dir.x, dir.y);
  }

  bossBaseTint(): number | null {
    return this.animator.hasArt() ? null : BOSS_PLACEHOLDER_TINT;
  }

  setBaseTint(cor: number | null): void {
    this.baseTint = cor;
    this.restoreTint();
  }

  restoreTint(now?: number): void {
    if (!this.active || !this.scene) return; // pode ser chamado por um timer depois da morte
    if ((now ?? this.scene.time.now) < this.congeladoAte) this.setTint(0x9fdcff);
    else if (this.baseTint !== null) this.setTint(this.baseTint);
    else this.clearTint();
  }

  flashHit(): void {
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(60, () => this.restoreTint());
  }

  private sortByFeet(body: Phaser.Physics.Arcade.Body): void {
    this.setDepth(depthForFeet(body.bottom));
    this.shadow.follow(body, this.visible);
  }

  override destroy(fromScene?: boolean): void {
    this.shadow.destroy();
    this.behavior?.onDestroy?.(this);
    for (const o of this.extras) o.destroy();
    this.extras = [];
    super.destroy(fromScene);
  }
}
