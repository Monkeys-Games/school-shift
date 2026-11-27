import Phaser from 'phaser';
import type { Era } from '@/config/constants';
import { heroAnimPrefix, type AnimAction } from '@/core/animations';
import type { HeroDef } from '@/data/types';
import { SpriteAnimator } from './SpriteAnimator';
import { chalkText } from '@/ui/text';
import { depthForFeet } from '@/core/depthSort';
import { GroundShadow } from '@/entities/GroundShadow';
import { HeroOverlays } from '@/entities/HeroOverlays';

/**
 * Avatar do aluno EM CAMPO. Há um único corpo físico: o Right Shift troca o `def` (textura, stats)
 * e preserva posição, velocidade e direção (GDD 3.3.1 — "herdado pelo herói que entra").
 * Estados temporários de habilidade (bloqueio, invisibilidade, carga) são do aluno em campo e
 * zeram na troca.
 */
const HERO_HITBOX = { width: 10, height: 10, anchor: 'feet' } as const;
const LABEL_GAP_ABOVE_HEAD = 3;

function heroPlaceholderKey(heroId: string): string {
  return `hero-${heroId}`;
}

export class Hero extends Phaser.Physics.Arcade.Sprite {
  private readonly shadow: GroundShadow;
  readonly overlays = new HeroOverlays();
  def: HeroDef;
  era: Era;
  readonly facing = new Phaser.Math.Vector2(1, 0);
  private label: Phaser.GameObjects.Text;
  private escudoGfx: Phaser.GameObjects.Graphics;
  private animator: SpriteAnimator;

  /** Guardiã — Bloqueio: escudo frontal até este instante. */
  bloqueandoAte = 0;
  /** Ladino — Emboscada: invisível até este instante; próximo ataque crítico. */
  invisivelAte = 0;
  criticoGarantido = false;
  /** Atirador — Tiro Perfurante: instante em que começou a carregar (null = não carregando). */
  carregandoDesde: number | null = null;
  /** Combos (Ladino 3 golpes, Lutador 2 socos). */
  combo = 0;
  comboAte = 0;
  /** Escudo de pontos (Escudo de Giz, B18). */
  escudo = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, def: HeroDef, era: Era) {
    super(scene, x, y, `hero-${def.id}`);
    this.def = def;
    this.era = era;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
    this.shadow = new GroundShadow(scene);
    this.animator = new SpriteAnimator(this, heroPlaceholderKey(def.id), 1, HERO_HITBOX);
    this.label = chalkText(scene, x, y - this.labelOffsetY(), '', { size: 7, align: 'center' }).setOrigin(0.5, 1).setDepth(11);
    this.escudoGfx = scene.add.graphics().setDepth(12);
    this.setDef(def);
  }

  private labelOffsetY(): number {
    return this.displayHeight / 2 + LABEL_GAP_ABOVE_HEAD;
  }

  setDef(def: HeroDef): void {
    this.def = def;
    this.animator.setSource(heroAnimPrefix(def.id, this.era), heroPlaceholderKey(def.id));
    this.label.setText(def.nome);
    this.resetEstados();
  }

  setEra(era: Era): void {
    this.era = era;
    this.animator.setSource(heroAnimPrefix(this.def.id, era), heroPlaceholderKey(this.def.id));
  }

  facePlaceholder(facingLeft: boolean): void {
    if (!this.animator.hasArt()) this.setFlipX(facingLeft);
  }

  playAction(action: AnimAction): boolean {
    return this.animator.play(action, this.facing.x, this.facing.y);
  }

  protected override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    const moving = !!body && !this.scene.physics.world.isPaused && body.velocity.lengthSq() > 1;
    if (body) this.sortByFeet(body);
    this.animator.update(moving, this.facing.x, this.facing.y, this.isHoldingSkill(time) ? 'skill_hold' : undefined);
  }

  private isHoldingSkill(now: number): boolean {
    return this.bloqueando(now) || this.carregandoDesde !== null;
  }

  resetEstados(): void {
    this.bloqueandoAte = 0;
    this.invisivelAte = 0;
    this.criticoGarantido = false;
    this.carregandoDesde = null;
    this.combo = 0;
    this.setAlpha(1);
  }

  bloqueando(now: number): boolean {
    return now < this.bloqueandoAte;
  }

  /** O golpe vindo de `origem` acerta o escudo frontal? */
  bloqueia(origem: Phaser.Math.Vector2 | undefined, now: number): boolean {
    if (!origem || !this.bloqueando(now)) return false;
    const para = new Phaser.Math.Vector2(origem.x - this.x, origem.y - this.y).normalize();
    return para.dot(this.facing) > 0.2;
  }

  /** Atualiza rótulo, escudo e transparência. Chamado a cada quadro pela cena. */
  syncVisuals(now: number): void {
    this.label.setPosition(this.x, this.y - this.labelOffsetY());
    this.escudoGfx.clear();
    const ang = Math.atan2(this.facing.y, this.facing.x);
    const blockDrawn = this.overlays.block(this.bloqueando(now), this.x, this.y, ang);
    const chargeDrawn = this.overlays.charge(this.carregandoDesde, now, this.x, this.y);
    const bubbleDrawn = this.overlays.bubble(this.escudo > 0, this.x, this.y);
    if (!blockDrawn && this.bloqueando(now)) {
      this.escudoGfx.lineStyle(2, 0xf2efe6, 0.9);
      this.escudoGfx.beginPath();
      this.escudoGfx.arc(this.x, this.y, 12, ang - 0.9, ang + 0.9);
      this.escudoGfx.strokePath();
    }
    if (!chargeDrawn && this.carregandoDesde !== null) {
      const t = Math.min(1, (now - this.carregandoDesde) / 1000);
      this.escudoGfx.lineStyle(1, 0xf2c14e, 0.9);
      this.escudoGfx.strokeCircle(this.x, this.y, 14 - t * 8);
    }
    if (!bubbleDrawn && this.escudo > 0) {
      this.escudoGfx.lineStyle(1, 0x8fc3ff, 0.8);
      this.escudoGfx.strokeCircle(this.x, this.y, 10);
    }
    this.setAlpha(now < this.invisivelAte ? 0.3 : 1);
  }

  /** Flash curto (troca, dano). */
  flash(color = 0xffffff, ms = 100): void {
    this.setTintFill(color);
    this.scene.time.delayedCall(ms, () => this.clearTint());
  }

  private sortByFeet(body: Phaser.Physics.Arcade.Body): void {
    this.setDepth(depthForFeet(body.bottom));
    this.shadow.follow(body, this.visible);
  }

  override destroy(fromScene?: boolean): void {
    this.shadow.destroy();
    this.overlays.destroy();
    this.label.destroy();
    this.escudoGfx.destroy();
    super.destroy(fromScene);
  }
}
