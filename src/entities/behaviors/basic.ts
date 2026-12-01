// GDD 6.2 — inimigos comuns E01–E06 (+ objetos estáticos como os Estandartes do Rei).
import Phaser from 'phaser';
import type { Arena } from '@/combat/Arena';
import { chalkText, INK } from '@/ui/text';
import type { Enemy } from '../Enemy';
import { Combo, Investida, dist, fugirDe, olharPara } from './common';
import { InterruptionWatch } from '@/core/interruption';
import type { EnemyBehavior } from './types';
import { tr } from '@/core/i18n';

const CAST_ACTION = 'cast';
const FUSE_ACTION = 'fuse';

/** E01 Perseguidor — anda até o aluno; golpe frontal com 0,4 s de telégrafo (brilho na arma). */
export class Perseguidor implements EnemyBehavior {
  private combo = new Combo({ golpes: 1, windupMs: 400, alcance: 24, meiaAberturaRad: Math.PI / 3 });
  private recuperarAte = 0;
  private int = new InterruptionWatch();

  update(e: Enemy, a: Arena, now: number): void {
    if (this.int.check(e)) this.combo.cancelar(e);
    if (this.combo.ativo) {
      if (!this.combo.update(e, a, now)) this.recuperarAte = now + 500;
      return;
    }
    const alvo = a.alvo();
    if (!alvo || now < this.recuperarAte) {
      e.setVelocity(0, 0);
      return;
    }
    if (dist(e, alvo) < 20 + e.hitRadius) {
      olharPara(e, alvo.x, alvo.y);
      this.combo.iniciar(e, a, now);
    } else {
      e.moverPara(alvo.x, alvo.y, e.velocidade, now);
    }
  }
}

/** E02 Atirador — mantém ~120 px; 1 projétil a cada 2 s, linha vermelha 0,5 s antes. */
export class Atirador implements EnemyBehavior {
  private proximoTiro = 0;
  private mirandoAte = 0;
  private dir = new Phaser.Math.Vector2();
  private int = new InterruptionWatch();

  update(e: Enemy, a: Arena, now: number): void {
    if (this.int.check(e)) this.mirandoAte = 0;
    if (this.proximoTiro === 0) this.proximoTiro = now + 900 + Math.random() * 800;
    const alvo = a.alvo();
    if (this.mirandoAte > 0) {
      e.setVelocity(0, 0);
      if (now >= this.mirandoAte) {
        this.mirandoAte = 0;
        this.proximoTiro = now + 2000;
        e.playAction('attack');
        a.enemyShot(e.x, e.y, this.dir, 140, e.danoSaida(now), e);
      }
      return;
    }
    if (!alvo) {
      e.setVelocity(0, 0);
      return;
    }
    const d = dist(e, alvo);
    if (d < 100) fugirDe(e, alvo, e.velocidade, now);
    else if (d > 140) e.moverPara(alvo.x, alvo.y, e.velocidade, now);
    else e.setVelocity(0, 0);

    if (now >= this.proximoTiro && d < 260) {
      this.dir.set(alvo.x - e.x, alvo.y - e.y).normalize();
      olharPara(e, alvo.x, alvo.y);
      this.mirandoAte = now + 500;
      e.playAction('telegraph');
      a.telegraphLine(e.x, e.y, e.x + this.dir.x * 220, e.y + this.dir.y * 220, 500);
    }
  }
}

/** E03 Investida (gear shift) — mira 0,8 s e investe; bater na parede = atordoado 1,5 s; cada investida sobe uma marcha. */
export class Investidor implements EnemyBehavior {
  private inv = new Investida();
  private marcha = 0;
  private proxima = 0;
  private rotulo?: Phaser.GameObjects.Text;
  private int = new InterruptionWatch();

  update(e: Enemy, a: Arena, now: number): void {
    if (!this.rotulo) {
      this.rotulo = chalkText(a.scene, e.x, e.y, '', { size: 7, color: INK.perigo }).setOrigin(0.5).setDepth(11);
      e.extras.push(this.rotulo);
    }
    this.rotulo.setPosition(e.x, e.y - 12).setText(this.marcha > 0 ? `${this.marcha}ª` : '');
    if (this.int.check(e) && this.inv.estado === 'mirando') this.inv.cancelar(e);
    if (this.proxima === 0) this.proxima = now + 1200;

    const r = this.inv.update(e, a, now, { vel: 220 * (1 + 0.2 * this.marcha), duracaoMs: 1500, dano: e.danoSaida(now) });
    if (!e.active) return;
    if (r === 'mirando' || r === 'correndo') return;
    if (r === 'bateu' || r === 'fim') {
      this.marcha = Math.min(3, this.marcha + 1);
      a.floatText(e.x, e.y - 14, tr('marcha!'), INK.perigo);
      if (r === 'bateu') e.atordoar(1500, now);
      this.proxima = now + 1200;
      return;
    }
    const alvo = a.alvo();
    if (!alvo) {
      e.setVelocity(0, 0);
      return;
    }
    if (now >= this.proxima && dist(e, alvo) < 220) this.inv.mirar(e, a, now, alvo, 800, 200);
    else e.moverPara(alvo.x, alvo.y, e.velocidade, now);
  }
}

/** E04 Enxame — cercam o aluno; contato causa dano a cada 0,5 s. */
export class Enxame implements EnemyBehavior {
  private angulo = Math.random() * Math.PI * 2;
  private proximoGolpe = 0;

  update(e: Enemy, a: Arena, now: number, dt: number): void {
    const alvo = a.alvo();
    if (!alvo) {
      e.setVelocity(0, 0);
      return;
    }
    this.angulo += (dt / 1000) * 1.5;
    const raio = dist(e, alvo) > 40 ? 0 : 12;
    e.moverPara(alvo.x + Math.cos(this.angulo) * raio, alvo.y + Math.sin(this.angulo) * raio, e.velocidade, now);
    if (dist(e, alvo) < 10 && now >= this.proximoGolpe) {
      this.proximoGolpe = now + 500;
      a.hooks.hitHero(e.danoSaida(now), new Phaser.Math.Vector2(e.x, e.y), e);
    }
  }
}

/** E05 Suporte — foge do aluno; a cada 5 s dá escudo de 15 a aliados em 80 px (linha de luz). */
export class Suporte implements EnemyBehavior {
  private proximoEscudo = 0;

  update(e: Enemy, a: Arena, now: number): void {
    if (this.proximoEscudo === 0) this.proximoEscudo = now + 2000;
    const alvo = a.alvo();
    if (alvo) {
      const d = dist(e, alvo);
      if (d < 110) fugirDe(e, alvo, e.velocidade, now);
      else if (d > 180) e.moverPara(alvo.x, alvo.y, e.velocidade * 0.6, now);
      else e.setVelocity(0, 0);
    } else e.setVelocity(0, 0);

    if (now < this.proximoEscudo) return;
    this.proximoEscudo = now + 5000;
    e.playAction(CAST_ACTION);
    for (const aliado of a.enemiesInRadius(e.x, e.y, 80)) {
      if (aliado === e || aliado.def.comportamento === 'static') continue;
      aliado.escudo = Math.max(aliado.escudo, 15);
      const link = a.areaFx.segment('shieldLink', 7);
      if (link) {
        link.setEnds(e.x, e.y, aliado.x, aliado.y);
        a.scene.time.delayedCall(400, () => link.destroy());
        continue;
      }
      const l = a.scene.add.line(0, 0, e.x, e.y, aliado.x, aliado.y, 0xfff3a0, 0.9).setOrigin(0).setDepth(7);
      a.scene.tweens.add({ targets: l, alpha: 0, duration: 400, onComplete: () => l.destroy() });
    }
  }
}

/** E06 Bombardeiro — corre até o aluno; pavio de 1 s com círculo de 40 px; a explosão fere inimigos também. */
export class Bombardeiro implements EnemyBehavior {
  private pavioAte = 0;

  update(e: Enemy, a: Arena, now: number): void {
    if (this.pavioAte > 0) {
      e.setVelocity(0, 0);
      e.setAlpha(Math.floor(now / 100) % 2 ? 0.5 : 1);
      if (now >= this.pavioAte) {
        a.explosaoInimiga(e.x, e.y, 40, e.danoSaida(now), true); // fere inimigos também (×2 com M05)
        a.kill(e, false); // explodiu sozinho: sem recompensa
      }
      return;
    }
    const alvo = a.alvo();
    if (!alvo) {
      e.setVelocity(0, 0);
      return;
    }
    if (dist(e, alvo) < 26) {
      this.pavioAte = now + 1000;
      e.holdAction = FUSE_ACTION;
      a.telegraphCircle(e.x, e.y, 40, 1000);
    } else e.moverPara(alvo.x, alvo.y, e.velocidade, now);
  }
}

/** Objeto parado (Estandartes do Rei Sem Rosto). */
export class Estatico implements EnemyBehavior {
  update(e: Enemy): void {
    e.setVelocity(0, 0);
  }
}
