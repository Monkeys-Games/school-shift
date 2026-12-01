// GDD 6.3 — chefes. Cada fase é um shift de regras, anunciado por 1,2 s de invulnerabilidade + fala
// do professor. Barra de vida com marcadores de fase (`marcas`).
import type { Removable } from '@/combat/AreaFx';
import type { AreaFxId } from '@/core/areaFx';
import Phaser from 'phaser';
import { COLORS } from '@/config/constants';
import type { Arena } from '@/combat/Arena';
import { enemy } from '@/data/content';
import type { EnemyDef } from '@/data/types';
import { INK } from '@/ui/text';
import type { Enemy } from '../Enemy';
import { Combo, Investida, dist, fugirDe, olharPara } from './common';
import { InterruptionWatch } from '@/core/interruption';
import { enemyArtId } from '@/core/animations';
import type { EnemyBehavior } from './types';
import { tr } from '@/core/i18n';
import { fillTemplate } from '@/core/textTemplate';
import { bannersObjective } from '@/core/bossObjective';
import { markAsTarget } from '@/ui/targetMarker';

const OVERHEAT_ACTION = 'stunned';
const SUMMON_ACTION = 'cast';

const TRANSICAO_MS = 1200;

interface Fase {
  /** Fração de HP em que a fase começa. */
  limiar: number;
  nome: string;
  fala: string;
}

abstract class Chefe implements EnemyBehavior {
  abstract readonly fases: Fase[];
  fase = 0;
  private transicaoAte = 0;
  private iniciado = false;
  protected int = new InterruptionWatch();

  get marcas(): number[] {
    return this.fases.slice(1).map((f) => f.limiar);
  }

  update(e: Enemy, a: Arena, now: number, dt: number): void {
    if (!this.iniciado) {
      this.iniciado = true;
      this.entrarFase(e, a, now, 0);
    }
    if (now < this.transicaoAte) {
      e.setVelocity(0, 0);
      return;
    }
    const prox = this.fase + 1;
    if (prox < this.fases.length && e.hp / e.hpMax <= this.fases[prox].limiar) {
      this.mudarFase(e, a, now, prox);
      return;
    }
    this.atualizar(e, a, now, dt);
  }

  protected mudarFase(e: Enemy, a: Arena, now: number, i: number): void {
    this.sairFase(e, a, this.fase);
    this.fase = i;
    e.setBossPhase(i);
    this.transicaoAte = now + TRANSICAO_MS;
    e.invulneravel = true;
    e.setVelocity(0, 0);
    const f = this.fases[i];
    a.hooks.say(fillTemplate(tr('{fase} — Professor: "{fala}"'), { fase: f.nome, fala: f.fala }), INK.perigo);
    a.scene.time.delayedCall(TRANSICAO_MS, () => {
      if (!e.active) return;
      e.invulneravel = false;
      this.entrarFase(e, a, a.now, i);
    });
  }

  protected abstract atualizar(e: Enemy, a: Arena, now: number, dt: number): void;
  protected entrarFase(_e: Enemy, _a: Arena, _now: number, _i: number): void {}
  protected sairFase(_e: Enemy, _a: Arena, _i: number): void {}

  onDestroy(): void {}
}

function variante(base: EnemyDef, id: string, nome: string, hp: number, extra: Partial<EnemyDef> = {}): EnemyDef {
  return { ...base, id, artId: enemyArtId(base), arquetipo: nome, hp, ...extra };
}

const ESTANDARTE: EnemyDef = {
  id: 'ESTANDARTE',
  arquetipo: tr('Estandarte'),
  elite: false,
  skin: { PASSADO: tr('Estandarte'), FUTURO: tr('Estandarte') },
  hp: 60,
  dano: 0,
  velocidade: 0,
  custo: 0,
  comportamento: 'static',
};

// ===================================================================== B1

const SIDE_DEPTH = -4;
const SWEEP_DEPTH = -2;
const SWEEP_HIT_DEPTH = 9;
const SWEEP_WARNING_MS = 1000;
const SWEEP_HIT_MS = 300;
const SWEEP_DUST_PUFFS = 4;
const SWEEP_ERASER_SCALE = 2;

/** B1 — O Rei Sem Rosto (Passado). */
export class ReiSemRosto extends Chefe {
  readonly fases: Fase[] = [
    { limiar: 1, nome: tr('O Rei'), fala: tr('E o rei sem rosto desembainhou a espada…') },
    { limiar: 0.66, nome: tr('A Corte'), fala: tr('Ele sentou no trono e chamou a corte inteira!') },
    { limiar: 0.33, nome: tr('O Espectro'), fala: tr('A coroa caiu… e o que sobrou era só sombra.') },
  ];
  private combo = new Combo({ golpes: 3, windupMs: 500, alcance: 34, meiaAberturaRad: Math.PI / 4 });
  private inv = new Investida();
  private proximaInvestida = 0;
  private proximaInvocacao = 0;
  private proximoTeleporte = 0;
  private estandartes: Enemy[] = [];

  protected entrarFase(e: Enemy, a: Arena, now: number, i: number): void {
    if (i === 0) this.proximaInvestida = now + 10_000;
    if (i === 1) {
      // A Corte: invulnerável no trono; 2 Estandartes nos cantos; correntes em cruz; Esqueletos a cada 6 s.
      const b = a.bounds();
      e.setPosition(b.centerX, b.centerY);
      e.invulneravel = true;
      // Cantos de cima: os de baixo ficam atrás da HUD (giz à esquerda, party à direita).
      this.estandartes = [
        a.spawnEnemy(ESTANDARTE, b.x + 30, b.y + 34),
        a.spawnEnemy(ESTANDARTE, b.right - 30, b.y + 34),
      ];
      for (const s of this.estandartes) {
        s.recompensa = false;
        markAsTarget(s);
      }
      for (const ang of [0, 90, 180, 270]) a.addLaser({ cx: b.centerX, cy: b.centerY, angulo: ang + 45, velGraus: 22, comprimento: 150, dano: 10, cor: 0xc0c0c0, visual: 'chain' });
      this.proximaInvocacao = now + 1500;
    }
    if (i === 2) {
      a.removeLasers();
      this.combo.setWindup(400); // golpes 30% mais rápidos (respeitando o telégrafo mínimo de 0,4 s)
      this.proximoTeleporte = now + 2000;
    }
  }

  objective(): string | undefined {
    if (this.fase !== 1) return undefined;
    return bannersObjective(this.estandartes.filter((s) => s.active).length, this.estandartes.length);
  }

  protected override sairFase(e: Enemy): void {
    this.combo.cancelar(e);
    this.inv.cancelar(e);
  }

  protected atualizar(e: Enemy, a: Arena, now: number): void {
    if (this.int.check(e)) {
      this.combo.cancelar(e);
      if (this.inv.estado === 'mirando') this.inv.cancelar(e);
    }
    if (this.fase === 1) return this.corte(e, a, now);
    if (this.fase === 2 && now >= this.proximoTeleporte && !this.combo.ativo) return this.teleportar(e, a, now);

    const r = this.inv.update(e, a, now, {
      vel: 260,
      duracaoMs: 1000,
      dano: e.danoSaida(now, e.dano * 1.3),
      rastro: (x, y) => this.poca(a, x, y, 12, 3000, 0xc0a060, 'dustTrail'),
    });
    if (!e.active) return;
    if (r === 'mirando' || r === 'correndo') return;
    if (r === 'bateu' || r === 'fim') this.proximaInvestida = now + 10_000;
    if (this.combo.update(e, a, now)) return;

    const alvo = a.alvo();
    if (!alvo) return void e.setVelocity(0, 0);
    if (this.fase === 0 && now >= this.proximaInvestida) return this.inv.mirar(e, a, now, alvo, 600, 220);
    if (dist(e, alvo) < 40) {
      olharPara(e, alvo.x, alvo.y);
      this.combo.iniciar(e, a, now);
    } else e.moverPara(alvo.x, alvo.y, this.fase === 2 ? 70 : e.velocidade, now);
  }

  private corte(e: Enemy, a: Arena, now: number): void {
    e.setVelocity(0, 0);
    if (this.estandartes.every((s) => !s.active)) {
      // Destruir os 2 Estandartes encerra a fase.
      e.hp = Math.min(e.hp, Math.floor(e.hpMax * this.fases[2].limiar));
      this.mudarFase(e, a, now, 2);
      return;
    }
    if (now >= this.proximaInvocacao) {
      this.proximaInvocacao = now + 6000;
      const vivos = a.ativos().filter((x) => x.def.id === 'E01').length;
      const b = a.bounds();
      for (let k = 0; k < Math.min(2, 6 - vivos); k++) {
        const x = k === 0 ? b.x + 20 : b.right - 20;
        a.telegraphSummon(x, b.centerY, 500);
        a.scene.time.delayedCall(500, () => e.active && a.spawnEnemy(enemy('E01'), x, b.centerY));
      }
    }
  }

  private teleportar(e: Enemy, a: Arena, now: number): void {
    this.proximoTeleporte = now + 4000;
    this.poca(a, e.x, e.y, 24, 6000, 0x402060, 'shadowPool');
    const b = a.bounds();
    const heroi = a.heroPos();
    for (let t = 0; t < 10; t++) {
      const x = Phaser.Math.Between(b.x + 30, b.right - 30);
      const y = Phaser.Math.Between(b.y + 30, b.bottom - 30);
      if (Phaser.Math.Distance.Between(x, y, heroi.x, heroi.y) > 70) {
        e.setPosition(x, y);
        break;
      }
    }
    e.flashHit();
  }

  /** Poça de sombra / rastro: dano no aluno enquanto estiver dentro. */
  private poca(a: Arena, x: number, y: number, r: number, ms: number, cor: number, visual: AreaFxId): void {
    a.addZone({
      x,
      y,
      r,
      durMs: ms,
      intervaloMs: 500,
      cor,
      visual,
      alpha: 0.3,
      onTick: (_dentro, heroiDentro) => {
        if (heroiDentro) a.hooks.hitHero(4, new Phaser.Math.Vector2(x, y));
      },
    });
  }

  onDestroy(): void {
    for (const s of this.estandartes) if (s.active) s.destroy();
  }
}

// ===================================================================== B2

/** B2 — A Diretora Nula (Futuro), CEO da Omnis Arquivo. Sobe de marcha (gear shift). */
export class DiretoraNula extends Chefe {
  readonly fases: Fase[] = [
    { limiar: 1, nome: tr('1ª Marcha'), fala: tr('A Diretora vestiu a exo-armadura da Omnis.') },
    { limiar: 0.66, nome: tr('2ª Marcha'), fala: tr('E ela engatou a segunda marcha!') },
    { limiar: 0.33, nome: tr('3ª Marcha — Overdrive'), fala: tr('Overdrive! Os lasers do prédio inteiro ligaram!') },
  ];
  private proximoLeque = 0;
  private proximoPisao = 0;
  private pisaoAte = 0;
  private lequeAte = 0;
  private dirLeque = new Phaser.Math.Vector2();
  private proximaInvestidaL = 0;
  private perna: Phaser.Math.Vector2[] = [];
  private inv = new Investida();
  private proximoSuperaquecimento = 0;

  protected entrarFase(e: Enemy, a: Arena, now: number, i: number): void {
    this.proximoLeque = now + 1500;
    this.proximoPisao = now + 3000;
    if (i === 1) {
      e.velocidade *= 1.4;
      this.proximaInvestidaL = now + 2000;
      const b = a.bounds();
      for (const x of [b.x + 30, b.right - 30]) {
        const d = a.spawnEnemy(enemy('E02'), x, b.y + 30);
        d.recompensa = false;
      }
    }
    if (i === 2) {
      const b = a.bounds();
      for (const ang of [0, 180]) a.addLaser({ cx: b.centerX, cy: b.centerY, angulo: ang, velGraus: 45, comprimento: 260, dano: 12, visual: 'laser' });
      this.proximoSuperaquecimento = now + 10_000;
    }
  }

  protected atualizar(e: Enemy, a: Arena, now: number): void {
    if (this.int.check(e)) {
      this.pisaoAte = this.lequeAte = 0;
      this.perna = [];
      this.inv.cancelar(e);
    }
    // Overdrive: a cada 10 s superaquece — 3 s vulnerável com dano ×2.
    if (this.fase === 2 && now >= this.proximoSuperaquecimento) {
      this.proximoSuperaquecimento = now + 10_000;
      e.vulneravelAte = now + 3000;
      e.vulneravelMult = 2;
      e.setBaseTint(0xff9a3a);
      e.holdAction = OVERHEAT_ACTION;
      a.hooks.say(tr('Superaqueceu! Agora!'), INK.dourado);
      a.scene.time.delayedCall(3000, () => this.coolDown(e));
    }
    if (now < e.vulneravelAte) return void e.setVelocity(0, 0);

    if (this.pisaoAte > 0) {
      e.setVelocity(0, 0);
      if (now >= this.pisaoAte) {
        this.pisaoAte = 0;
        e.playAction('attack');
        if (a.heroiDentro(e.x, e.y, 64)) a.hooks.hitHero(e.danoSaida(now, e.dano * 1.2), new Phaser.Math.Vector2(e.x, e.y), e);
      }
      return;
    }
    if (this.lequeAte > 0) {
      e.setVelocity(0, 0);
      if (now >= this.lequeAte) {
        this.lequeAte = 0;
        e.playAction('attack');
        for (let k = -2; k <= 2; k++) a.enemyShot(e.x, e.y, this.dirLeque.clone().rotate(Phaser.Math.DegToRad(k * 15)), 130, e.danoSaida(now, 10), e);
      }
      return;
    }
    if (this.fase === 1 && this.investidaL(e, a, now)) return;

    const alvo = a.alvo();
    if (!alvo) return void e.setVelocity(0, 0);
    const d = dist(e, alvo);
    if (d < 70 && now >= this.proximoPisao) {
      this.proximoPisao = now + 4000;
      this.pisaoAte = now + 700;
      e.playAction('telegraph');
      a.telegraphCircle(e.x, e.y, 64, 700);
      return;
    }
    if (now >= this.proximoLeque) {
      this.proximoLeque = now + (this.fase === 0 ? 2500 : 3000);
      this.lequeAte = now + 500;
      this.dirLeque.set(alvo.x - e.x, alvo.y - e.y).normalize();
      e.facing.copy(this.dirLeque);
      e.playAction('telegraph');
      for (let k = -2; k <= 2; k++) {
        const v = this.dirLeque.clone().rotate(Phaser.Math.DegToRad(k * 15)).scale(90);
        a.telegraphLine(e.x, e.y, e.x + v.x, e.y + v.y, 500);
      }
      return;
    }
    if (d < 90) fugirDe(e, alvo, e.velocidade, now);
    else if (d > 150) e.moverPara(alvo.x, alvo.y, e.velocidade, now);
    else e.setVelocity(0, 0);
  }

  /** Investida em "L" que deixa rastro elétrico por 4 s. Retorna true enquanto está nela. */
  private investidaL(e: Enemy, a: Arena, now: number): boolean {
    const rastro = (x: number, y: number) =>
      a.addZone({
        x,
        y,
        r: 10,
        durMs: 4000,
        intervaloMs: 500,
        cor: 0x5ad1e0,
        alpha: 0.35,
        visual: 'electricTrail',
        onTick: (_d, heroiDentro) => heroiDentro && a.hooks.hitHero(6, new Phaser.Math.Vector2(x, y)),
      });
    const r = this.inv.update(e, a, now, { vel: 240, duracaoMs: 900, dano: e.danoSaida(now), rastro });
    if (!e.active) return true;
    if (r === 'mirando' || r === 'correndo') return true;
    if ((r === 'fim' || r === 'bateu') && this.perna.length > 0) {
      this.inv.mirar(e, a, now, this.perna.shift()!, 400, 1);
      return true;
    }
    const alvo = a.alvo();
    if (alvo && now >= this.proximaInvestidaL) {
      this.proximaInvestidaL = now + 6000;
      const canto = new Phaser.Math.Vector2(alvo.x, e.y);
      a.telegraphLine(e.x, e.y, canto.x, canto.y, 600, 0x5ad1e0);
      a.telegraphLine(canto.x, canto.y, alvo.x, alvo.y, 600, 0x5ad1e0);
      this.perna = [alvo.clone()];
      this.inv.mirar(e, a, now, canto, 600, 1);
      return true;
    }
    return false;
  }

  private coolDown(e: Enemy): void {
    if (!e.active) return;
    e.setBaseTint(e.bossBaseTint());
    e.holdAction = undefined;
  }
}

// ===================================================================== B3

/** B3 — O Apagador (final). Apaga faixas da arena; força trocas de era por fase. */
export class Apagador extends Chefe {
  readonly fases: Fase[] = [
    { limiar: 1, nome: tr('Passado'), fala: tr('O Apagador chegou ao reino de Aurora…') },
    { limiar: 0.75, nome: tr('Futuro'), fala: tr('…e saltou 400 anos, sem nem pedir licença!') },
    { limiar: 0.5, nome: tr('Red/Blue Shift'), fala: tr('Passado e futuro, lado a lado. Só um lado brilha!') },
    { limiar: 0.25, nome: tr('A Lousa'), fala: tr('Ele está apagando a MINHA lousa! Turma, joguem tudo nele!') },
  ];
  private proximaVarrida = 0;
  private varridaVertical = false;
  private proximaInvocacao = 0;
  private ladoAtivo: 'esq' | 'dir' = 'esq';
  private proximaTrocaLado = 0;
  private overlay?: Removable;
  private proximoEncolhimento = 0;
  private encolhimentos = 0;

  modDano(e: Enemy, dano: number): number {
    if (this.fase !== 2) return dano;
    const lado = e.x < e.scene.physics.world.bounds.centerX ? 'esq' : 'dir';
    return lado === this.ladoAtivo ? dano : 0; // só toma dano do lado que brilha
  }

  protected entrarFase(e: Enemy, a: Arena, now: number, i: number): void {
    this.proximaVarrida = now + 2500;
    this.proximaInvocacao = now;
    if (i === 0) a.hooks.forceEra('PASSADO');
    if (i === 1) a.hooks.forceEra('FUTURO');
    if (i === 2) {
      this.proximaTrocaLado = now;
    }
    if (i === 3) {
      this.overlay?.destroy();
      this.overlay = undefined;
      this.proximoEncolhimento = now + 4000;
    }
    void e;
  }

  protected atualizar(e: Enemy, a: Arena, now: number): void {
    const alvo = a.alvo();
    if (alvo) e.moverPara(alvo.x, alvo.y, e.velocidade * (this.fase === 3 ? 0.8 : 1), now);
    else e.setVelocity(0, 0);

    if (this.fase <= 1 && now >= this.proximaInvocacao) this.invocarBorroes(e, a, now);

    if (this.fase === 2 && now >= this.proximaTrocaLado) {
      this.proximaTrocaLado = now + 6000;
      this.ladoAtivo = this.ladoAtivo === 'esq' ? 'dir' : 'esq';
      const b = a.bounds();
      this.overlay?.destroy();
      const quente = this.ladoAtivo === 'esq';
      const lado = { x: quente ? b.x : b.centerX, y: b.y, width: b.width / 2, height: b.height };
      this.overlay =
        a.areaFx.rect(quente ? 'warmSide' : 'coldSide', lado, SIDE_DEPTH) ??
        a.scene.add.rectangle(lado.x, lado.y, lado.width, lado.height, quente ? 0xff8a3a : 0x3a9aff, 0.14).setOrigin(0).setDepth(SIDE_DEPTH);
      a.floatText(b.centerX, b.y + 12, this.ladoAtivo === 'esq' ? tr('← o lado quente brilha') : tr('o lado frio brilha →'), INK.dourado, 8);
    }

    if (this.fase === 3 && now >= this.proximoEncolhimento && this.encolhimentos < 4) {
      this.proximoEncolhimento = now + 8000;
      this.encolhimentos++;
      a.hooks.shrinkArena(16);
    }

    if (now >= this.proximaVarrida) {
      this.proximaVarrida = now + (this.fase === 0 ? 5000 : 4000);
      const vertical = this.fase >= 1 && (this.varridaVertical = !this.varridaVertical);
      this.varrida(e, a, vertical);
    }
  }

  /** Varrida: apaga uma faixa da arena (telégrafo: contorno de giz 1 s). */
  private avisoVarrida(a: Arena, rect: Phaser.Geom.Rectangle): void {
    const art = a.areaFx.rect('sweepWarning', rect, SWEEP_DEPTH);
    if (art) {
      a.scene.time.delayedCall(SWEEP_WARNING_MS, () => art.destroy());
      return;
    }
    a.telegraphRect(rect.x, rect.y, rect.width, rect.height, SWEEP_WARNING_MS, COLORS.giz);
  }

  private golpeVarrida(a: Arena, rect: Phaser.Geom.Rectangle, vertical: boolean): void {
    if (a.areaFx.has('eraser')) {
      const start = vertical ? { x: rect.centerX, y: rect.y } : { x: rect.x, y: rect.centerY };
      const end = vertical ? { x: rect.centerX, y: rect.bottom } : { x: rect.right, y: rect.centerY };
      const eraser = a.areaFx.loop('eraser', { ...start, scale: SWEEP_ERASER_SCALE, rotation: vertical ? Math.PI / 2 : 0, depth: SWEEP_HIT_DEPTH });
      for (let i = 0; i <= SWEEP_DUST_PUFFS; i++) {
        const t = i / SWEEP_DUST_PUFFS;
        const at = { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t, depth: SWEEP_HIT_DEPTH };
        a.scene.time.delayedCall(SWEEP_HIT_MS * t, () => a.areaFx.burst('eraserDust', at));
      }
      if (eraser) a.scene.tweens.add({ targets: eraser, x: end.x, y: end.y, duration: SWEEP_HIT_MS, onComplete: () => eraser.destroy() });
      return;
    }
    const fx = a.scene.add.rectangle(rect.x, rect.y, rect.width, rect.height, COLORS.giz, 0.6).setOrigin(0).setDepth(SWEEP_HIT_DEPTH);
    a.scene.tweens.add({ targets: fx, alpha: 0, duration: SWEEP_HIT_MS, onComplete: () => fx.destroy() });
  }

  private varrida(e: Enemy, a: Arena, vertical: boolean): void {
    const b = a.bounds();
    const heroi = a.heroPos();
    const largura = 40;
    const rect = vertical
      ? new Phaser.Geom.Rectangle(Phaser.Math.Clamp(heroi.x - largura / 2, b.x, b.right - largura), b.y, largura, b.height)
      : new Phaser.Geom.Rectangle(b.x, Phaser.Math.Clamp(heroi.y - largura / 2, b.y, b.bottom - largura), b.width, largura);
    olharPara(e, heroi.x, heroi.y);
    e.playAction('telegraph');
    this.avisoVarrida(a, rect);
    a.scene.time.delayedCall(SWEEP_WARNING_MS, () => {
      if (e.active) e.playAction('attack');
      this.golpeVarrida(a, rect, vertical);
      if (rect.contains(a.hero.x, a.hero.y)) a.hooks.hitHero(20, new Phaser.Math.Vector2(rect.centerX, rect.centerY));
    });
  }

  /** Borrões (E01 apagados, 15 HP); no Futuro, Borrões-drone que atiram. */
  private invocarBorroes(e: Enemy, a: Arena, now: number): void {
    if (a.ativos().some((x) => x.def.id === 'BORRAO')) return;
    this.proximaInvocacao = now + 10_000;
    e.playAction(SUMMON_ACTION);
    const base = this.fase === 0 ? enemy('E01') : enemy('E02');
    const def = variante(base, 'BORRAO', this.fase === 0 ? tr('Borrão') : tr('Borrão-drone'), 15);
    const b = a.bounds();
    const pontos = [
      [b.x + 24, b.y + 24],
      [b.right - 24, b.y + 24],
      [b.x + 24, b.bottom - 24],
      [b.right - 24, b.bottom - 24],
    ];
    for (const [x, y] of pontos) {
      a.telegraphSummon(x, y, 500);
      a.scene.time.delayedCall(500, () => {
        if (!e.active) return;
        const borrao = a.spawnEnemy(def, x, y);
        borrao.setAlpha(0.6);
        borrao.recompensa = false;
      });
    }
  }

  onDestroy(): void {
    this.overlay?.destroy();
  }
}
