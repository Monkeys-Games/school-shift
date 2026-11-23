import Phaser from 'phaser';
import type { HeroDef } from '@/data/types';
import { chalkText } from '@/ui/text';

/**
 * Avatar do aluno EM CAMPO. Há um único corpo físico: o Right Shift troca o `def` (textura, stats)
 * e preserva posição, velocidade e direção (GDD 3.3.1 — "herdado pelo herói que entra").
 * Estados temporários de habilidade (bloqueio, invisibilidade, carga) são do aluno em campo e
 * zeram na troca.
 */
export class Hero extends Phaser.Physics.Arcade.Sprite {
  def: HeroDef;
  readonly facing = new Phaser.Math.Vector2(1, 0);
  private label: Phaser.GameObjects.Text;
  private escudoGfx: Phaser.GameObjects.Graphics;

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

  constructor(scene: Phaser.Scene, x: number, y: number, def: HeroDef) {
    super(scene, x, y, `hero-${def.id}`);
    this.def = def;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
    this.setDepth(10);
    (this.body as Phaser.Physics.Arcade.Body).setSize(10, 10).setOffset(1, 6);
    this.label = chalkText(scene, x, y - 14, '', { size: 7, align: 'center' }).setOrigin(0.5, 1).setDepth(11);
    this.escudoGfx = scene.add.graphics().setDepth(12);
    this.setDef(def);
  }

  setDef(def: HeroDef): void {
    this.def = def;
    this.setTexture(`hero-${def.id}`);
    this.label.setText(def.nome);
    this.resetEstados();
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
    this.label.setPosition(this.x, this.y - 9);
    this.escudoGfx.clear();
    if (this.bloqueando(now)) {
      const ang = Math.atan2(this.facing.y, this.facing.x);
      this.escudoGfx.lineStyle(2, 0xf2efe6, 0.9);
      this.escudoGfx.beginPath();
      this.escudoGfx.arc(this.x, this.y, 12, ang - 0.9, ang + 0.9);
      this.escudoGfx.strokePath();
    }
    if (this.carregandoDesde !== null) {
      const t = Math.min(1, (now - this.carregandoDesde) / 1000);
      this.escudoGfx.lineStyle(1, 0xf2c14e, 0.9);
      this.escudoGfx.strokeCircle(this.x, this.y, 14 - t * 8);
    }
    if (this.escudo > 0) {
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

  override destroy(fromScene?: boolean): void {
    this.label.destroy();
    this.escudoGfx.destroy();
    super.destroy(fromScene);
  }
}
