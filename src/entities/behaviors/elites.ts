// GDD 6.2 — elites EL1 (Brutamontes) e EL2 (Metamorfo, shapeshift).
import Phaser from 'phaser';
import type { Arena } from '@/combat/Arena';
import { INK } from '@/ui/text';
import type { Enemy } from '../Enemy';
import { Combo, Investida, dist, fugirDe, olharPara } from './common';
import { InterruptionWatch } from '@/core/interruption';
import type { EnemyBehavior } from './types';
import { tr } from '@/core/i18n';

const SPIN_ACTION = 'spin';
const MORPH_ACTION = 'morph';
const BEAST_FORM = 'fera';

/**
 * EL1 Brutamontes — combo de 3 golpes; golpe giratório (raio 56 px) a cada 8 s com 0,8 s de telégrafo;
 * armadura frontal (−50% de dano pela frente). Counter: flanquear, Congelar.
 */
export class Brutamontes implements EnemyBehavior {
  private combo = new Combo({ golpes: 3, windupMs: 400, alcance: 30, meiaAberturaRad: Math.PI / 2.5 });
  private giroAte = 0;
  private proximoGiro = 0;
  private recuperarAte = 0;
  private int = new InterruptionWatch();

  modDano(e: Enemy, dano: number, origem: Phaser.Math.Vector2 | undefined): number {
    if (!origem) return dano;
    const de = new Phaser.Math.Vector2(origem.x - e.x, origem.y - e.y).normalize();
    return de.dot(e.facing) > 0.3 ? dano * 0.5 : dano;
  }

  update(e: Enemy, a: Arena, now: number): void {
    if (this.int.check(e)) {
      this.combo.cancelar(e);
      this.endSpin(e);
    }
    if (this.proximoGiro === 0) this.proximoGiro = now + 8000;
    if (this.giroAte > 0) {
      e.setVelocity(0, 0);
      if (now >= this.giroAte) {
        this.endSpin(e);
        if (a.heroiDentro(e.x, e.y, 56)) a.hooks.hitHero(e.danoSaida(now, e.dano * 1.2), new Phaser.Math.Vector2(e.x, e.y), e);
        this.proximoGiro = now + 8000;
        this.recuperarAte = now + 500;
      }
      return;
    }
    if (this.combo.ativo) {
      if (!this.combo.update(e, a, now)) this.recuperarAte = now + 700;
      return;
    }
    const alvo = a.alvo();
    if (!alvo || now < this.recuperarAte) {
      e.setVelocity(0, 0);
      return;
    }
    const d = dist(e, alvo);
    if (now >= this.proximoGiro && d < 90) {
      this.giroAte = now + 800;
      e.holdAction = SPIN_ACTION;
      a.telegraphCircle(e.x, e.y, 56, 800);
      return;
    }
    if (d < 34) {
      olharPara(e, alvo.x, alvo.y);
      this.combo.iniciar(e, a, now);
    } else e.moverPara(alvo.x, alvo.y, e.velocidade, now);
  }

  private endSpin(e: Enemy): void {
    this.giroAte = 0;
    e.holdAction = undefined;
  }
}

/**
 * EL2 Metamorfo — Forma A (humanoide): projétil lento em 3 direções. Forma B (fera): investidas curtas
 * e rápidas. Troca a cada 6 s com 0,5 s vulnerável (+50% de dano).
 */
export class Metamorfo implements EnemyBehavior {
  private forma: 'A' | 'B' = 'A';
  private formaPendente = false;
  private proximaTroca = 0;
  private proximoAtaque = 0;
  private mirandoAte = 0;
  private dir = new Phaser.Math.Vector2();
  private inv = new Investida();
  private int = new InterruptionWatch();

  update(e: Enemy, a: Arena, now: number): void {
    if (this.int.check(e)) {
      this.mirandoAte = 0;
      if (this.inv.estado === 'mirando') this.inv.cancelar(e);
    }
    if (this.proximaTroca === 0) {
      this.proximaTroca = now + 6000;
      this.proximoAtaque = now + 1500;
    }
    if (now >= this.proximaTroca) {
      this.forma = this.forma === 'A' ? 'B' : 'A';
      this.proximaTroca = now + 6000;
      e.vulneravelAte = now + 500;
      e.vulneravelMult = 1.5;
      this.startMorph(e);
      e.setBaseTint(this.forma === 'B' && !e.hasArt() ? 0xff7a7a : null);
      e.setPlaceholderScale(this.forma === 'B' ? 2.1 : 1.8);
      a.floatText(e.x, e.y - 18, tr('vulnerável!'), INK.dourado);
      this.inv.cancelar(e);
      this.mirandoAte = 0;
    }
    if (now < e.vulneravelAte) {
      e.setVelocity(0, 0);
      return;
    }
    this.finishMorph(e);
    const alvo = a.alvo();
    if (this.forma === 'A') this.formaA(e, a, now, alvo);
    else this.formaB(e, a, now, alvo);
  }

  private startMorph(e: Enemy): void {
    if (this.forma === 'A') e.setForm(undefined);
    e.playAction(MORPH_ACTION);
    this.formaPendente = this.forma === 'B';
  }

  private finishMorph(e: Enemy): void {
    if (!this.formaPendente) return;
    this.formaPendente = false;
    e.setForm(BEAST_FORM);
  }

  private formaA(e: Enemy, a: Arena, now: number, alvo: Phaser.Math.Vector2 | null): void {
    if (this.mirandoAte > 0) {
      e.setVelocity(0, 0);
      if (now >= this.mirandoAte) {
        this.mirandoAte = 0;
        e.playAction('attack');
        for (const graus of [-20, 0, 20]) a.enemyShot(e.x, e.y, this.dir.clone().rotate(Phaser.Math.DegToRad(graus)), 90, e.danoSaida(now, 12), e);
        this.proximoAtaque = now + 2000;
      }
      return;
    }
    if (!alvo) return void e.setVelocity(0, 0);
    const d = dist(e, alvo);
    if (d < 80) fugirDe(e, alvo, 55, now);
    else if (d > 150) e.moverPara(alvo.x, alvo.y, 55, now);
    else e.setVelocity(0, 0);
    if (now >= this.proximoAtaque) {
      this.dir.set(alvo.x - e.x, alvo.y - e.y).normalize();
      olharPara(e, alvo.x, alvo.y);
      this.mirandoAte = now + 500;
      e.playAction('telegraph');
      for (const graus of [-20, 0, 20]) {
        const d2 = this.dir.clone().rotate(Phaser.Math.DegToRad(graus)).scale(120);
        a.telegraphLine(e.x, e.y, e.x + d2.x, e.y + d2.y, 500);
      }
    }
  }

  private formaB(e: Enemy, a: Arena, now: number, alvo: Phaser.Math.Vector2 | null): void {
    const r = this.inv.update(e, a, now, { vel: 260, duracaoMs: 350, dano: e.danoSaida(now, 20) });
    if (!e.active) return;
    if (r === 'mirando' || r === 'correndo') return;
    if (r === 'bateu' || r === 'fim') this.proximoAtaque = now + 1100;
    if (!alvo) return void e.setVelocity(0, 0);
    if (now >= this.proximoAtaque && dist(e, alvo) < 150) this.inv.mirar(e, a, now, alvo, 450, 100);
    else e.moverPara(alvo.x, alvo.y, 120, now);
  }
}
