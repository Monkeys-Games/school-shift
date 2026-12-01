// GDD 5.2 — kits dos alunos: ataque básico, Habilidade (clique direito / K) e Habilidade de Entrada
// (dispara ao entrar via Right Shift). Os números vêm da tabela de kits; cadência e CD da habilidade
// ficam em heroes.json. `mult` da Entrada = 1,5 na Troca Perfeita.
import type { AreaFxId } from '@/core/areaFx';
import { muzzlePoint } from '@/core/bodyAnchors';
import Phaser from 'phaser';
import { COLORS, HERO_CALLOUT_OFFSET_Y } from '@/config/constants';
import type { ProjectileVisual } from '@/core/combatFx';
import type { Session } from '@/core/services';
import type { HeroId } from '@/data/types';
import type { Enemy } from '@/entities/Enemy';
import type { Hero } from '@/entities/Hero';
import {
  areaBonus,
  coverBonus,
  freezePoisons,
  guardianWaveRadiusMultiplier,
  iceWallStrike,
  killZoneExplosion,
  minefieldDamage,
  ringCocktailExplosion,
  siegeBleed,
  volleyRangeMultiplier,
} from '@/systems/SynergyEffects';
import { INK } from '@/ui/text';
import type { Arena } from './Arena';
import { tr } from '@/core/i18n';

export interface AbilityCtx {
  arena: Arena;
  hero: Hero;
  s: Session;
  now: number;
  /** Direção de mira (normalizada): mouse no clique, alvo mais próximo no J/K. */
  mira: Phaser.Math.Vector2;
  /** Ponto mirado, limitado a `alcance` px do aluno. */
  pontoMirado(alcance: number): Phaser.Math.Vector2;
  /** Dano final (buffs, A Virada, crítico). */
  dano(base: number, tipo: 'melee' | 'projetil' | 'habilidade', alvo?: Enemy, source?: DamageSource): { dano: number; crit: boolean };
  /** Modificador temporário da party (Canção de Marcha). */
  addTempMod(stat: 'dano' | 'velocidade', valor: number, ms: number): void;
  /** Dash controlado pela cena (Investida Sombria). */
  dash(dir: Phaser.Math.Vector2, distancia: number, ms: number): void;
}

export interface DamageSource {
  projectile?: boolean;
}

export interface Kit {
  ataque(c: AbilityCtx): void;
  /** Retorna false se não pôde usar (ex.: Agarrão sem ninguém à frente) — o CD não começa. */
  habilidade(c: AbilityCtx): boolean;
  entrada(c: AbilityCtx, mult: number): void;
}

const RAD = Phaser.Math.DegToRad;
const COCKTAIL_COLOR = 0x9ad94f;
const KILL_ZONE_COLOR = 0x9fdcff;
const GUARDIAN_WAVE_RADIUS = 48;
const FREEZE_RADIUS = 48;
const AREA_BURST_DEPTH = 9;
const FLASK_BURST_RADIUS = 18;
const PIERCING_ART_SCALE = 2;
const BLEED_TICK_MS = 1000;

function embedShot(c: AbilityCtx): (e: Enemy) => void {
  return (e) => e.mark('embeddedShots', c.arena.now);
}

// ---------------------------------------------------------------- peças

type SwingVisual = 'smear' | 'soundWave';

function golpeArco(c: AbilityCtx, o: { alcance: number; aberturaGraus: number; base: number; empurrao: number; visual?: SwingVisual; onHit?: (e: Enemy) => void }): void {
  const { hero, arena } = c;
  const meia = RAD(o.aberturaGraus / 2);
  const swing = { x: hero.x, y: hero.y, dir: c.mira, reach: o.alcance, halfAngleRad: meia };
  if (o.visual === 'soundWave') arena.fx.soundWave(swing);
  else arena.fx.swing(swing);
  for (const e of arena.enemiesInCone(hero.x, hero.y, c.mira, o.alcance, meia)) {
    if (!e.active) continue;
    const { dano, crit } = c.dano(o.base, 'melee', e);
    const emp = new Phaser.Math.Vector2(e.x - hero.x, e.y - hero.y).normalize().scale(o.empurrao);
    arena.damageEnemy(e, dano, { doJogador: true, crit, empurrao: emp, origem: new Phaser.Math.Vector2(hero.x, hero.y) });
    if (e.active) o.onHit?.(e);
  }
}

function ondaDeChoque(c: AbilityCtx, x: number, y: number, raio: number, base: number, empurrao: number, onHit?: (e: Enemy) => void): void {
  const { arena } = c;
  if (!arena.areaFx.burst('shockwave', { x, y, radius: raio, depth: AREA_BURST_DEPTH })) {
    const ring = arena.scene.add.circle(x, y, raio, COLORS.giz, 0.15).setStrokeStyle(1, COLORS.giz).setDepth(AREA_BURST_DEPTH);
    arena.scene.tweens.add({ targets: ring, alpha: 0, scale: 1.1, duration: 250, onComplete: () => ring.destroy() });
  }
  for (const e of arena.enemiesInRadius(x, y, raio)) {
    if (!e.active) continue;
    const { dano, crit } = c.dano(base, 'habilidade', e);
    const emp = new Phaser.Math.Vector2(e.x - x, e.y - y).normalize().scale(empurrao);
    arena.damageEnemy(e, dano, { doJogador: true, crit, empurrao: emp, origem: new Phaser.Math.Vector2(x, y) });
    if (e.active) onHit?.(e);
  }
}

interface ShotOptions {
  vel?: number;
  alcance?: number;
  pierce?: boolean;
  escala?: number;
  cor?: number;
  onHit?: (e: Enemy) => void;
  tipo?: 'projetil' | 'habilidade';
  visual?: ProjectileVisual;
  artTint?: number;
  artScale?: number;
}

function tiro(c: AbilityCtx, dir: Phaser.Math.Vector2, base: number, o: ShotOptions = {}): void {
  const muzzle = muzzlePoint(c.hero.x, c.hero.y, dir.x, dir.y);
  // Dano calculado no impacto: condições que dependem do alvo (M04, M06) valem para projéteis também.
  c.arena.playerShot({
    x: muzzle.x,
    y: muzzle.y,
    dir,
    vel: o.vel ?? 240,
    alcance: o.alcance ?? c.hero.def.ataque.alcance,
    dano: 0,
    rolar: (e) => c.dano(base, o.tipo ?? 'projetil', e, { projectile: true }),
    pierce: o.pierce,
    escala: o.escala,
    cor: o.cor,
    onHit: o.onHit,
    visual: o.visual,
    artTint: o.artTint,
    artScale: o.artScale,
  });
}

/** Frasco: voa até o ponto e estoura em área (Alquimista). */
function frasco(c: AbilityCtx, destino: Phaser.Math.Vector2, onImpacto: (x: number, y: number) => void): void {
  const { arena, hero } = c;
  const dir = new Phaser.Math.Vector2(destino.x - hero.x, destino.y - hero.y);
  const distancia = Math.max(8, dir.length());
  const muzzle = muzzlePoint(hero.x, hero.y, dir.x, dir.y);
  arena.playerShot({ x: muzzle.x, y: muzzle.y, dir, vel: 220, alcance: distancia, dano: 0, cor: 0x9ad94f, escala: 1.5, onEnd: onImpacto });
}

function poca(c: AbilityCtx, x: number, y: number, o: { r: number; ms: number; cor: number; base: number; visual: AreaFxId; lento?: number; enfraquece?: boolean; poisons?: boolean }): void {
  const bonus = areaBonus(c.s.synergies, c.now);
  const base = o.base * bonus.damageMultiplier;
  c.arena.addZone({
    x,
    y,
    r: o.r * bonus.radiusMultiplier,
    durMs: o.ms,
    intervaloMs: 500,
    cor: o.cor,
    visual: o.visual,
    onTick: (dentro, _h, now) => {
      for (const e of dentro) {
        if (base > 0) c.arena.damageEnemy(e, Math.round(base * c.s.buffs.mul('dano')));
        if (!e.active) continue;
        if (o.lento) e.aplicarLento(o.lento, 600, now);
        if (o.enfraquece) e.enfraquecidoAte = now + 600;
        if (o.poisons) e.mark('poisoned', now);
      }
    },
  });
}

function iceWallTargets(c: AbilityCtx, radius: number): Map<Enemy, { damage: number; freezeMs: number }> {
  const strikes = new Map<Enemy, { damage: number; freezeMs: number }>();
  for (const e of c.arena.enemiesInRadius(c.hero.x, c.hero.y, radius)) {
    const strike = iceWallStrike(c.s.synergies, e, c.now);
    if (strike) strikes.set(e, strike);
  }
  return strikes;
}

function strikeIceWall(c: AbilityCtx, e: Enemy, strike: { damage: number; freezeMs: number } | undefined): void {
  if (!strike) return;
  e.congelar(strike.freezeMs, c.now);
  c.arena.damageEnemy(e, strike.damage, { doJogador: true, semGatilho: true, origem: new Phaser.Math.Vector2(c.hero.x, c.hero.y) });
}

function volleyHit(c: AbilityCtx): (e: Enemy) => void {
  const bleed = siegeBleed(c.s.synergies, c.now);
  return (e) => {
    if (!e.active) return;
    e.mark('embeddedShots', c.arena.now);
    if (!bleed) return;
    e.adicionarDot({ tipo: 'sangramento', dano: bleed.damagePerSecond, intervaloMs: BLEED_TICK_MS, ate: c.arena.now + bleed.durationMs }, c.arena.now);
  };
}

function avancarCombo(h: Hero, now: number, golpes: number): number {
  h.combo = now <= h.comboAte ? (h.combo + 1) % golpes : 0;
  h.comboAte = now + 600;
  return h.combo;
}

// ---------------------------------------------------------------- kits

export const KITS: Record<HeroId, Kit> = {
  /** Guardiã (Dona Cida) — tank. */
  cida: {
    ataque: (c) => golpeArco(c, { alcance: 22, aberturaGraus: 90, base: 14, empurrao: 140 }),
    habilidade: (c) => {
      // Bloqueio: escudo frontal 2 s, reflete projéteis.
      c.hero.facing.copy(c.mira);
      c.hero.bloqueandoAte = c.now + 2000;
      return true;
    },
    entrada: (c, mult) => {
      const cover = coverBonus(c.s.synergies, c.now);
      const radius = GUARDIAN_WAVE_RADIUS * guardianWaveRadiusMultiplier(c.s.synergies, c.now);
      const iceWall = iceWallTargets(c, radius);
      ondaDeChoque(c, c.hero.x, c.hero.y, radius, 10 * mult, 180 * mult * cover.pushMultiplier, (e) => {
        e.mark('taunted', c.now);
        if (cover.stunMs > 0) e.atordoar(cover.stunMs, c.now);
        strikeIceWall(c, e, iceWall.get(e));
      });
    },
  },

  /** Atirador (Kenji) — dano à distância. */
  kenji: {
    ataque: (c) => tiro(c, c.mira, 9, { onHit: embedShot(c), visual: 'bolt' }),
    habilidade: (c) => {
      // Tiro Perfurante: carrega até 1 s (a cena dispara ao soltar ou no máximo).
      c.hero.carregandoDesde = c.now;
      return true;
    },
    entrada: (c, mult) => {
      // Rajada: 5 projéteis em leque 60°, 8 dano cada.
      const alcance = c.hero.def.ataque.alcance * volleyRangeMultiplier(c.s.synergies, c.now);
      const onHit = volleyHit(c);
      for (let k = -2; k <= 2; k++) tiro(c, c.mira.clone().rotate(RAD(k * 15)), 8 * mult, { tipo: 'habilidade', alcance, onHit, visual: 'bolt' });
    },
  },

  /** Feiticeira (Lívia) — controle / área. */
  livia: {
    ataque: (c) => tiro(c, c.mira, 12, { vel: 200, escala: 1.6, cor: 0x9fdcff, visual: 'orb', onHit: (e) => e.aplicarLento(0.3, 2000, c.arena.now) }),
    habilidade: (c) => {
      // Círculo Rúnico / Campo de Glitch: área raio 64 px, 3 s, Lento 50%, 6 dano a cada 0,5 s.
      const p = c.pontoMirado(120);
      poca(c, p.x, p.y, { r: 64, ms: 3000, cor: 0x4fb06d, base: 6, lento: 0.5, visual: 'runeCircle' });
      return true;
    },
    entrada: (c, mult) => {
      // Congelar: congela inimigos em raio 48 px por 1,2 s.
      if (!c.arena.areaFx.burst('freeze', { x: c.hero.x, y: c.hero.y, radius: FREEZE_RADIUS, depth: AREA_BURST_DEPTH })) {
        const ring = c.arena.scene.add.circle(c.hero.x, c.hero.y, FREEZE_RADIUS, 0x9fdcff, 0.25).setDepth(AREA_BURST_DEPTH);
        c.arena.scene.tweens.add({ targets: ring, alpha: 0, duration: 400, onComplete: () => ring.destroy() });
      }
      const poisons = freezePoisons(c.s.synergies, c.now);
      for (const e of c.arena.enemiesInRadius(c.hero.x, c.hero.y, FREEZE_RADIUS)) {
        if (!e.active) continue;
        const extraDamage = minefieldDamage(c.s.synergies, e, c.now);
        const killZone = killZoneExplosion(c.s.synergies, e, c.now);
        e.congelar(1200 * mult, c.now);
        if (poisons) e.mark('poisoned', c.now);
        if (extraDamage > 0) c.arena.damageEnemy(e, extraDamage, { doJogador: true, origem: new Phaser.Math.Vector2(c.hero.x, c.hero.y) });
        if (killZone) c.arena.explode(e.x, e.y, killZone.radius, killZone.damage, { feriHeroi: false, feriInimigos: true, doJogador: true, semGatilho: true, cor: KILL_ZONE_COLOR });
      }
    },
  },

  /** Ladino (Duda) — corpo a corpo / crítico. */
  duda: {
    ataque: (c) => {
      // Combo de 3 golpes: 7 / 7 / 12.
      const i = avancarCombo(c.hero, c.now, 3);
      golpeArco(c, { alcance: i === 2 ? 22 : 18, aberturaGraus: 90, base: i === 2 ? 12 : 7, empurrao: i === 2 ? 160 : 60 });
    },
    habilidade: (c) => {
      // Investida Sombria: dash 96 px que atravessa, 20 dano + Sangramento (3 dano/s, 4 s).
      const { hero, arena } = c;
      const fim = new Phaser.Math.Vector2(hero.x + c.mira.x * 96, hero.y + c.mira.y * 96);
      const linha = new Phaser.Geom.Line(hero.x, hero.y, fim.x, fim.y);
      for (const e of arena.ativos()) {
        if (!Phaser.Geom.Intersects.LineToCircle(linha, new Phaser.Geom.Circle(e.x, e.y, 8 + e.hitRadius))) continue;
        const { dano, crit } = c.dano(20, 'habilidade', e);
        arena.damageEnemy(e, dano, { doJogador: true, crit, origem: new Phaser.Math.Vector2(hero.x, hero.y) });
        if (e.active) e.adicionarDot({ tipo: 'sangramento', dano: 3, intervaloMs: 1000, ate: c.now + 4000 }, c.now);
      }
      c.dash(c.mira, 96, 200);
      return true;
    },
    entrada: (c) => {
      // Emboscada: invisível 1 s; próximo ataque é crítico garantido.
      c.hero.invisivelAte = c.now + 1000;
      c.hero.criticoGarantido = true;
    },
  },

  /** Clérigo (Seu Bené) — suporte / cura. */
  bene: {
    ataque: (c) => golpeArco(c, { alcance: 20, aberturaGraus: 70, base: 10, empurrao: 80 }),
    habilidade: (c) => {
      // Santuário / Nanocura: zona raio 56 px, cura 4% HP máx/s por 4 s (quem estiver em campo dentro dela).
      const { s, hero } = c;
      c.arena.addZone({
        x: hero.x,
        y: hero.y,
        r: 56,
        durMs: 4000,
        intervaloMs: 500,
        cor: 0xf2e08a,
        visual: 'sanctuary',
        onTick: (_d, heroiDentro) => {
          if (!heroiDentro) return;
          const id = s.party.activeId;
          s.party.heal(id, Math.max(1, Math.round(s.run.heroes[id].hpMax * 0.02)));
        },
      });
      return true;
    },
    entrada: (c, mult) => {
      // Bênção: cura 12% HP máx dos 4 alunos da party.
      c.s.party.healParty(0.12 * mult);
      c.arena.floatText(c.hero.x, c.hero.y - HERO_CALLOUT_OFFSET_Y, tr('+cura'), INK.dourado, 8);
    },
  },

  /** Bardo (Rafa) — buffer / ritmo. */
  rafa: {
    ataque: (c) => golpeArco(c, { alcance: 34, aberturaGraus: 50, base: 8, empurrao: 200, visual: 'soundWave' }),
    habilidade: (c) => {
      // Canção de Marcha: +20% dano e +15% velocidade para a party por 6 s (persiste após a troca).
      c.addTempMod('dano', 0.2, 6000);
      c.addTempMod('velocidade', 0.15, 6000);
      c.arena.floatText(c.hero.x, c.hero.y - HERO_CALLOUT_OFFSET_Y, tr('♪ Canção de Marcha'), INK.dourado, 8);
      return true;
    },
    entrada: (c, mult) => {
      // Refrão: as próximas 2 trocas não têm CD global.
      c.s.party.concederTrocasSemCd(Math.round(2 * mult));
    },
  },

  /** Alquimista (Tati) — área / dano contínuo. */
  tati: {
    ataque: (c) => {
      // Frasco arremessado (alcance 96 px), 10 dano + poça ácida 2 s (3 dano/0,5 s).
      frasco(c, c.pontoMirado(96), (x, y) => {
        for (const e of c.arena.enemiesInRadius(x, y, 14)) {
          const { dano, crit } = c.dano(10, 'projetil', e);
          c.arena.damageEnemy(e, dano, { doJogador: true, crit, origem: new Phaser.Math.Vector2(x, y) });
          if (e.active) e.mark('poisoned', c.arena.now);
        }
        poca(c, x, y, { r: 16, ms: 2000, cor: 0x9ad94f, base: 3, poisons: true, visual: 'toxicPuddle' });
      });
    },
    habilidade: (c) => {
      // Caldeirão: nuvem tóxica raio 56 px por 4 s, 5 dano/0,5 s e −20% de dano dos inimigos dentro.
      const p = c.pontoMirado(96);
      poca(c, p.x, p.y, { r: 56, ms: 4000, cor: 0x7ac94f, base: 5, enfraquece: true, poisons: true, visual: 'cauldron' });
      return true;
    },
    entrada: (c, mult) => {
      // Coquetel: 3 frascos em área à frente, 12 dano cada + Lento 30% 2 s.
      const lado = new Phaser.Math.Vector2(-c.mira.y, c.mira.x);
      for (const k of [-1, 0, 1]) {
        const destino = new Phaser.Math.Vector2(c.hero.x + c.mira.x * 48 + lado.x * k * 24, c.hero.y + c.mira.y * 48 + lado.y * k * 24);
        frasco(c, destino, (x, y) => {
          for (const e of c.arena.enemiesInRadius(x, y, 18)) {
            const { dano, crit } = c.dano(12 * mult, 'habilidade', e);
            c.arena.damageEnemy(e, dano, { doJogador: true, crit, origem: new Phaser.Math.Vector2(x, y) });
            if (e.active) e.aplicarLento(0.3, 2000, c.arena.now);
            if (e.active) e.mark('poisoned', c.arena.now);
          }
          if (!c.arena.areaFx.burst('flaskBurst', { x, y, radius: FLASK_BURST_RADIUS, depth: AREA_BURST_DEPTH })) {
            const fx = c.arena.scene.add.circle(x, y, FLASK_BURST_RADIUS, 0x9ad94f, 0.4).setDepth(AREA_BURST_DEPTH);
            c.arena.scene.tweens.add({ targets: fx, alpha: 0, duration: 250, onComplete: () => fx.destroy() });
          }
        });
      }
    },
  },

  /** Lutador (Jonas) — agarrão / controle. */
  jonas: {
    ataque: (c) => {
      // 2 socos 9/9, alcance curto.
      avancarCombo(c.hero, c.now, 2);
      golpeArco(c, { alcance: 16, aberturaGraus: 80, base: 9, empurrao: 70 });
    },
    habilidade: (c) => {
      // Agarrão: arremessa o inimigo à frente 80 px (25 dano nele + 15 em quem for atingido);
      // elites e chefes só recebem 25 de dano e 0,5 s de atordoamento.
      const { arena, hero } = c;
      const alvo = arena.enemiesInCone(hero.x, hero.y, c.mira, 26, RAD(50)).sort(
        (a, b) => Phaser.Math.Distance.Between(hero.x, hero.y, a.x, a.y) - Phaser.Math.Distance.Between(hero.x, hero.y, b.x, b.y),
      )[0];
      if (!alvo) return false;
      const origem = new Phaser.Math.Vector2(hero.x, hero.y);
      if (alvo.pesado) {
        arena.damageEnemy(alvo, c.dano(25, 'habilidade', alvo).dano, { doJogador: true, origem });
        if (alvo.active) alvo.atordoar(500, c.now);
        return true;
      }
      const b = arena.bounds();
      const destino = new Phaser.Math.Vector2(
        Phaser.Math.Clamp(alvo.x + c.mira.x * 80, b.x + 8, b.right - 8),
        Phaser.Math.Clamp(alvo.y + c.mira.y * 80, b.y + 8, b.bottom - 8),
      );
      alvo.atordoar(600, c.now);
      const cocktail = ringCocktailExplosion(c.s.synergies, alvo, c.now);
      arena.scene.tweens.add({
        targets: alvo,
        x: destino.x,
        y: destino.y,
        duration: 250,
        ease: 'Quad.easeOut',
        onComplete: () => {
          for (const e of arena.enemiesInRadius(destino.x, destino.y, 20)) {
            if (e === alvo) continue;
            arena.damageEnemy(e, c.dano(15, 'habilidade', e).dano, { doJogador: true, origem: destino });
          }
          arena.damageEnemy(alvo, c.dano(25, 'habilidade', alvo).dano, { doJogador: true, origem });
          if (cocktail) arena.explode(destino.x, destino.y, cocktail.radius, cocktail.damage, { feriHeroi: false, feriInimigos: true, doJogador: true, semGatilho: true, cor: COCKTAIL_COLOR });
        },
      });
      return true;
    },
    entrada: (c, mult) => {
      // Queda: salto com impacto raio 40 px, 15 dano, atordoa 0,8 s.
      ondaDeChoque(c, c.hero.x, c.hero.y, 40, 15 * mult, 60, (e) => e.atordoar(800 * mult, c.now));
    },
  },
};

/** Dano do Tiro Perfurante pelo tempo carregado (30–60). */
export function tiroPerfurante(c: AbilityCtx, cargaMs: number): void {
  const t = Math.min(1, cargaMs / 1000);
  tiro(c, c.mira, 30 + 30 * t, { vel: 340, alcance: 320, pierce: true, escala: 2, cor: COLORS.dourado, tipo: 'habilidade', onHit: embedShot(c), visual: 'bolt', artScale: PIERCING_ART_SCALE, artTint: COLORS.dourado });
}
