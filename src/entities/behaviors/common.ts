// Peças reutilizáveis de comportamento: golpe frontal, combo telegrafado e investida em linha.
import Phaser from 'phaser';
import { COLORS } from '@/config/constants';
import type { Arena } from '@/combat/Arena';
import { areaScale, drawnRadius } from '@/core/areaFx';
import { lengthInsideBounds } from '@/core/combatFx';
import type { Enemy } from '../Enemy';

export const TINT_PREPARO = 0xffaa33;
const MIN_ARROW_LENGTH = 24;

export function dist(e: Enemy, alvo: Phaser.Math.Vector2): number {
  return Phaser.Math.Distance.Between(e.x, e.y, alvo.x, alvo.y);
}

export function olharPara(e: Enemy, x: number, y: number): void {
  const d = new Phaser.Math.Vector2(x - e.x, y - e.y);
  if (d.lengthSq() > 0) e.facing.copy(d.normalize());
  e.facePlaceholder();
}

const CHARGE_ACTION = 'charge';
const SWING_DEPTH = 9;

/** Afasta-se de um ponto. */
export function fugirDe(e: Enemy, alvo: Phaser.Math.Vector2, vel: number, now: number): void {
  e.moverPara(e.x + (e.x - alvo.x), e.y + (e.y - alvo.y), vel, now);
}

/** Golpe num cone à frente do inimigo; acerta o aluno se ele estiver dentro. */
export function golpeFrontal(a: Arena, e: Enemy, alcance: number, meiaAberturaRad: number, dano: number): boolean {
  const ang = Math.atan2(e.facing.y, e.facing.x);
  if (!a.areaFx.burst('enemySwing', { x: e.x, y: e.y, scale: areaScale(alcance, drawnRadius('enemySwing')), rotation: ang, halfAngleRad: meiaAberturaRad, depth: SWING_DEPTH })) {
    const fx = a.scene.add.arc(e.x, e.y, alcance, Phaser.Math.RadToDeg(ang - meiaAberturaRad), Phaser.Math.RadToDeg(ang + meiaAberturaRad), false, COLORS.perigo, 0.3).setDepth(SWING_DEPTH);
    a.scene.tweens.add({ targets: fx, alpha: 0, duration: 150, onComplete: () => fx.destroy() });
  }
  const heroi = a.heroPos();
  const to = new Phaser.Math.Vector2(heroi.x - e.x, heroi.y - e.y);
  if (to.length() > alcance + 6) return false;
  if (to.lengthSq() > 1 && to.normalize().dot(e.facing) < Math.cos(meiaAberturaRad)) return false;
  return a.hooks.hitHero(dano, new Phaser.Math.Vector2(e.x, e.y), e);
}

/** Detecta se o comportamento ficou sem rodar (atordoado/congelado) para cancelar preparos. */
export class Interrupcao {
  private ultimo = 0;
  /** true se o inimigo esteve controlado desde o último quadro. */
  check(now: number): boolean {
    const interrompido = this.ultimo > 0 && now - this.ultimo > 150;
    this.ultimo = now;
    return interrompido;
  }
}

/** Sequência de N golpes, cada um com telégrafo (brilho laranja) de `windupMs`. */
export class Combo {
  ativo = false;
  private golpes = 0;
  private ate = 0;

  constructor(private o: { golpes: number; windupMs: number; alcance: number; meiaAberturaRad: number; danoMult?: number }) {}

  iniciar(e: Enemy, a: Arena, now: number): void {
    this.ativo = true;
    this.golpes = 0;
    e.setVelocity(0, 0);
    this.windUp(e, a, now);
  }

  private windUp(e: Enemy, a: Arena, now: number): void {
    this.ate = now + this.o.windupMs;
    e.setTint(TINT_PREPARO);
    a.telegraphCone(e.x, e.y, e.facing, this.o.alcance, this.o.meiaAberturaRad, this.o.windupMs);
    e.playAction('telegraph');
  }

  cancelar(e: Enemy): void {
    this.ativo = false;
    e.restoreTint();
  }

  setWindup(ms: number): void {
    this.o.windupMs = ms;
  }

  /** Retorna true enquanto o combo está em andamento. */
  update(e: Enemy, a: Arena, now: number): boolean {
    if (!this.ativo) return false;
    e.setVelocity(0, 0);
    if (now < this.ate) return true;
    e.playAction('attack');
    golpeFrontal(a, e, this.o.alcance, this.o.meiaAberturaRad, e.danoSaida(now, e.dano * (this.o.danoMult ?? 1)));
    this.golpes++;
    if (this.golpes >= this.o.golpes) {
      this.cancelar(e);
      return false;
    }
    this.windUp(e, a, now);
    return true;
  }
}

/** Investida em linha reta: mira (telegrafada) → corre até bater, acertar ou esgotar o tempo. */
export class Investida {
  estado: 'parado' | 'mirando' | 'correndo' = 'parado';
  private ate = 0;
  private dir = new Phaser.Math.Vector2();
  private acertou = false;
  private ultimoRastro = 0;

  mirar(e: Enemy, a: Arena, now: number, alvo: Phaser.Math.Vector2, mirarMs: number, comprimento = 180): void {
    this.estado = 'mirando';
    this.ate = now + mirarMs;
    this.dir.set(alvo.x - e.x, alvo.y - e.y).normalize();
    olharPara(e, alvo.x, alvo.y);
    e.setVelocity(0, 0);
    const reach = Math.min(comprimento, lengthInsideBounds(e.x, e.y, this.dir.x, this.dir.y, a.bounds(), e.hitRadius));
    const endX = e.x + this.dir.x * reach;
    const endY = e.y + this.dir.y * reach;
    e.playAction('telegraph');
    if (reach >= MIN_ARROW_LENGTH) a.telegraphArrow(e.x, e.y, endX, endY, mirarMs);
    else a.telegraphLine(e.x, e.y, endX, endY, mirarMs);
  }

  cancelar(): void {
    this.estado = 'parado';
  }

  private parar(e: Enemy): void {
    this.estado = 'parado';
    e.holdAction = undefined;
  }

  /**
   * @returns 'bateu' ao colidir com parede/obstáculo, 'fim' ao esgotar, senão o estado atual.
   */
  update(
    e: Enemy,
    a: Arena,
    now: number,
    o: { vel: number; duracaoMs: number; dano: number; rastro?: (x: number, y: number) => void },
  ): 'parado' | 'mirando' | 'correndo' | 'bateu' | 'fim' {
    if (this.estado === 'mirando') {
      e.setVelocity(0, 0);
      if (now >= this.ate) {
        this.estado = 'correndo';
        e.holdAction = CHARGE_ACTION;
        this.ate = now + o.duracaoMs;
        this.acertou = false;
        e.setVelocity(this.dir.x * o.vel, this.dir.y * o.vel);
      }
      return this.estado;
    }
    if (this.estado !== 'correndo') return this.estado;

    e.setVelocity(this.dir.x * o.vel, this.dir.y * o.vel);
    if (!this.acertou && Phaser.Math.Distance.Between(e.x, e.y, a.hero.x, a.hero.y) < 10 + e.hitRadius) {
      this.acertou = true;
      a.hooks.hitHero(o.dano, new Phaser.Math.Vector2(e.x - this.dir.x * 10, e.y - this.dir.y * 10), e);
      if (!e.active) {
        this.parar(e);
        return 'fim';
      }
    }
    if (o.rastro && now - this.ultimoRastro > 70) {
      this.ultimoRastro = now;
      o.rastro(e.x, e.y);
    }
    const body = e.body as Phaser.Physics.Arcade.Body;
    if (!body.blocked.none) {
      this.parar(e);
      e.setVelocity(0, 0);
      return 'bateu';
    }
    if (now >= this.ate) {
      this.parar(e);
      e.setVelocity(0, 0);
      return 'fim';
    }
    return 'correndo';
  }
}
