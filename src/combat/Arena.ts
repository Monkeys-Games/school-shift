// Combate da sala: inimigos, projéteis, zonas de área, lasers, torretas, isca, telégrafos e o pipeline
// de dano. A WorldScene cuida do fluxo (mapa, salas, Left/Right Shift); tudo o que acontece DENTRO de
// uma luta passa por aqui. Comportamentos de inimigos e kits dos alunos só falam com a Arena.
import type { AreaFx, Removable, Segment } from '@/combat/AreaFx';
import type { AreaFxId } from '@/core/areaFx';
import { enemyHurtbox, hurtboxFromFeet, rectHitsCircle, type Rect } from '@/core/bodyAnchors';
import { depthForAirborne } from '@/core/depthSort';
import Phaser from 'phaser';
import { COLORS, TAG_INFO, type Era } from '@/config/constants';
import type { EnemyDef } from '@/data/types';
import { Enemy, type EnemyMods } from '@/entities/Enemy';
import type { Hero } from '@/entities/Hero';
import type { CombatFx } from '@/combat/CombatFx';
import type { CombatJuice } from '@/combat/CombatJuice';
import { EnemyAura } from '@/combat/EnemyAura';
import { Telegraphs } from '@/combat/Telegraphs';
import type { ProjectileVisual } from '@/core/combatFx';
import { bus } from '@/core/services';
import { behaviorFor } from '@/entities/behaviors';
import type { EnemyBuffMods } from '@/systems/EnemyBuffs';
import { NO_AREA_BONUS, type AreaBonus } from '@/systems/SynergyEffects';
import { chalkText, INK } from '@/ui/text';
import { tr } from '@/core/i18n';

export interface ArenaHooks {
  /** Golpe, projétil ou área inimiga no aluno em campo. Retorna true se causou dano. */
  hitHero(dano: number, origem?: Phaser.Math.Vector2, atacante?: Enemy): boolean;
  /** Inimigo saiu de cena (morte). `recompensa` = conta abate/XP/Notas/Giz. */
  onEnemyGone(e: Enemy, recompensa: boolean): void;
  /** Golpe do jogador acertou (Troca Perfeita, gatilhos player:hit / player:crit). */
  onPlayerHit(e: Enemy, crit: boolean, dano: number): void;
  say(texto: string, cor?: string): void;
  era(): Era;
  /** Shift forçado de era (O Apagador, GDD 3.4). */
  forceEra(era: Era): void;
  /** Encolhe a área jogável em `px` de cada lado (O Apagador, fase 4). */
  shrinkArena(px: number): void;
  /** Buffs do vilão ativos no capítulo (GDD 7.4). */
  enemyMods(): EnemyBuffMods;
  /** Ricochetes dos projéteis do jogador (B08). */
  ricochetes(): number;
  temMoral(id: string): boolean;
  revelarMoral(id: string): void;
  playerAreaBonus(): AreaBonus;
}

export interface DamageOpts {
  origem?: Phaser.Math.Vector2;
  empurrao?: Phaser.Math.Vector2;
  crit?: boolean;
  /** Dano causado pelo jogador (conta para Troca Perfeita e mostra número). */
  doJogador?: boolean;
  /** Não dispara gatilhos de "acerto" (explosões de buff, reflexo) — evita reações em cadeia. */
  semGatilho?: boolean;
}

export interface PlayerShotOpts {
  x: number;
  y: number;
  dir: Phaser.Math.Vector2;
  vel: number;
  alcance: number;
  /** Dano fixo; ou `rolar` para calcular no impacto (condições que dependem do alvo, como M06). */
  dano: number;
  rolar?: (e: Enemy) => { dano: number; crit: boolean };
  crit?: boolean;
  pierce?: boolean;
  escala?: number;
  cor?: number;
  /** Ricochetes restantes; padrão = hooks.ricochetes() (B08). */
  ricochetes?: number;
  onHit?: (e: Enemy) => void;
  /** Chamado quando o projétil acaba (alcance, parede ou acerto sem pierce) — frascos, poças. */
  onEnd?: (x: number, y: number) => void;
  visual?: ProjectileVisual;
  artTint?: number;
  artScale?: number;
}

interface ShotData {
  dano: number;
  rolar?: (e: Enemy) => { dano: number; crit: boolean };
  crit: boolean;
  pierce: boolean;
  ricochetes: number;
  acertados: Set<Enemy>;
  onHit?: (e: Enemy) => void;
  onEnd?: (x: number, y: number) => void;
  refletido?: boolean;
  terminou?: boolean;
  atacante?: Enemy;
  look?: ShotLook;
}

type ShotLook = Pick<PlayerShotOpts, 'visual' | 'artTint' | 'artScale'>;

export interface ZoneSpec {
  x: number;
  y: number;
  r: number;
  durMs: number;
  intervaloMs: number;
  cor: number;
  alpha?: number;
  visual?: AreaFxId;
  onTick: (dentro: Enemy[], heroiDentro: boolean, now: number) => void;
}

interface Zone extends ZoneSpec {
  ate: number;
  proximo: number;
  gfx: Removable;
}

export interface LaserSpec {
  cx: number;
  cy: number;
  /** Graus. */
  angulo: number;
  velGraus: number;
  comprimento: number;
  dano: number;
  cor?: number;
  visual?: 'chain' | 'laser';
}

interface Laser extends LaserSpec {
  gfx: Phaser.GameObjects.Graphics;
  art: Segment | null;
  emitter: Phaser.GameObjects.Sprite | null;
  impact: Phaser.GameObjects.Sprite | null;
  proximoDano: number;
}

interface Torreta {
  x: number;
  y: number;
  ate: number;
  proximo: number;
  intervaloMs: number;
  dano: number;
  gfx: Removable;
}

const VEL_RICOCHETE = 220;

const ENEMY_SHOT_RADIUS = 3;
const SHIELD_BAR_MIN_WIDTH = 8;
const SHIELD_BAR_ABOVE = 10;
const ZONE_DEPTH = -3;
const LASER_DEPTH = 7;
const LASER_END_DEPTH = 7.1;
const TURRET_DEPTH = 6;
const OATH_RADIUS = 64;
const OATH_DEPTH = -2;
const REFLECT_DEPTH = 12;
const DECOY_DEPTH = 9;
const DECOY_ALPHA = 0.45;
const DECOY_TINT = 0x9fdcff;
const KNOCKBACK_FLINCH_MS = 90;

function isReflected(p: Phaser.Physics.Arcade.Image): boolean {
  return !!(p.getData('shot') as ShotData | undefined)?.refletido;
}

export class Arena {
  readonly enemies: Phaser.Physics.Arcade.Group;
  readonly playerShots: Phaser.Physics.Arcade.Group;
  readonly enemyShots: Phaser.Physics.Arcade.Group;
  private zones: Zone[] = [];
  private lasers: Laser[] = [];
  private torretas: Torreta[] = [];
  private isca?: { x: number; y: number; ate: number; gfx: Phaser.GameObjects.Image };
  private congelados = new WeakSet<Enemy>();
  private auras: Phaser.GameObjects.Graphics;
  private readonly aura: EnemyAura;
  private readonly telegraphs: Telegraphs;
  private regenAcumulado = new WeakMap<Enemy, number>();

  constructor(
    readonly scene: Phaser.Scene,
    readonly hero: Hero,
    readonly hooks: ArenaHooks,
    private readonly juice: CombatJuice,
    readonly fx: CombatFx,
    readonly areaFx: AreaFx,
  ) {
    const physics = scene.physics;
    this.telegraphs = new Telegraphs(scene, areaFx);
    this.enemies = physics.add.group();
    this.playerShots = physics.add.group({ classType: Phaser.Physics.Arcade.Sprite });
    this.enemyShots = physics.add.group();
    this.auras = scene.add.graphics().setDepth(4);
    this.aura = new EnemyAura(scene);
    physics.add.collider(this.enemies, this.enemies);
  }

  get now(): number {
    return this.scene.time.now;
  }

  // ---------------------------------------------------------------- consultas

  /** Para onde os inimigos miram: a isca (B14), o aluno, ou null se ele estiver invisível (Emboscada). */
  alvo(): Phaser.Math.Vector2 | null {
    if (this.isca && this.now < this.isca.ate) return new Phaser.Math.Vector2(this.isca.x, this.isca.y);
    if (this.now < this.hero.invisivelAte) return null;
    return new Phaser.Math.Vector2(this.hero.x, this.hero.y);
  }

  heroPos(): Phaser.Math.Vector2 {
    return new Phaser.Math.Vector2(this.hero.x, this.hero.y);
  }

  ativos(): Enemy[] {
    return (this.enemies.getChildren() as Enemy[]).filter((e) => e.active);
  }

  enemiesInRadius(x: number, y: number, r: number): Enemy[] {
    return this.ativos().filter((e) => Phaser.Math.Distance.Between(x, y, e.x, e.y) <= r + e.hitRadius);
  }

  /** Inimigos num cone à frente de (x, y). */
  enemiesInCone(x: number, y: number, dir: Phaser.Math.Vector2, r: number, meiaAberturaRad: number): Enemy[] {
    const cos = Math.cos(meiaAberturaRad);
    return this.ativos().filter((e) => {
      const to = new Phaser.Math.Vector2(e.x - x, e.y - y);
      if (to.length() > r + e.hitRadius) return false;
      return to.lengthSq() < 1 || to.normalize().dot(dir) >= cos;
    });
  }

  maisProximo(x: number, y: number, raio: number, exceto?: Set<Enemy>): Enemy | null {
    let melhor: Enemy | null = null;
    let d = raio;
    for (const e of this.ativos()) {
      if (exceto?.has(e) || e.def.comportamento === 'static') continue;
      const de = Phaser.Math.Distance.Between(x, y, e.x, e.y);
      if (de < d) {
        d = de;
        melhor = e;
      }
    }
    return melhor;
  }

  heroiDentro(x: number, y: number, r: number): boolean {
    const feet = this.heroFeet();
    return Phaser.Math.Distance.Between(x, y, feet.x, feet.y) <= r + 4;
  }

  heroFeet(): Phaser.Math.Vector2 {
    const body = this.hero.body as Phaser.Physics.Arcade.Body;
    return new Phaser.Math.Vector2(body.center.x, body.bottom);
  }

  heroHurtbox(): Rect {
    const feet = this.heroFeet();
    return hurtboxFromFeet(feet.x, feet.y);
  }

  private hitHeroWithShots(): void {
    const hurtbox = this.heroHurtbox();
    for (const p of this.enemyShots.getChildren() as Phaser.Physics.Arcade.Image[]) {
      if (!p.active) continue;
      if (rectHitsCircle(hurtbox, p.x, p.y, ENEMY_SHOT_RADIUS)) this.onEnemyShotHero(p);
    }
  }

  enemyHurtbox(e: Enemy): Rect {
    const body = e.body as Phaser.Physics.Arcade.Body;
    return enemyHurtbox(body.center.x, body.bottom, body.width, body.height);
  }

  private hitEnemiesWithShots(): void {
    const enemies = this.ativos();
    this.hitEnemiesWith(this.playerShots, enemies, (p, e) => this.onPlayerShot(p, e));
    this.hitEnemiesWith(this.enemyShots, enemies, (p, e) => this.onReflectedShot(p, e), isReflected);
  }

  private hitEnemiesWith(
    shots: Phaser.Physics.Arcade.Group,
    enemies: Enemy[],
    onHit: (p: Phaser.Physics.Arcade.Image, e: Enemy) => void,
    accepts: (p: Phaser.Physics.Arcade.Image) => boolean = () => true,
  ): void {
    for (const p of shots.getChildren() as Phaser.Physics.Arcade.Image[]) {
      if (!p.active || !accepts(p)) continue;
      const radius = (p.body as Phaser.Physics.Arcade.Body).halfWidth;
      for (const e of enemies) {
        if (!p.active) break;
        if (!e.active) continue;
        if (rectHitsCircle(this.enemyHurtbox(e), p.x, p.y, radius)) onHit(p, e);
      }
    }
  }

  private sortShotsByHeight(): void {
    for (const group of [this.playerShots, this.enemyShots]) {
      for (const p of group.getChildren() as Phaser.GameObjects.Sprite[]) {
        if (p.active) p.setDepth(depthForAirborne(p.y));
      }
    }
  }

  bounds(): Phaser.Geom.Rectangle {
    return this.scene.physics.world.bounds;
  }

  // ---------------------------------------------------------------- inimigos

  /** Cria um inimigo já com os buffs do vilão do capítulo (GDD 7.4). */
  spawnEnemy(def: EnemyDef, x: number, y: number, mods: EnemyMods = { hp: 1, dano: 1, vel: 1 }): Enemy {
    const vilao = this.hooks.enemyMods();
    const objeto = def.comportamento === 'static';
    const m: EnemyMods = objeto
      ? mods
      : {
          hp: mods.hp * (def.elite && def.comportamento !== 'boss' ? vilao.hpElite : 1),
          dano: mods.dano * vilao.dano,
          vel: mods.vel * vilao.vel,
        };
    const e = new Enemy(this.scene, x, y, def, this.hooks.era(), m);
    e.behavior = behaviorFor(def);
    this.enemies.add(e);
    // O group.add reaplica os padrões do grupo no corpo (collideWorldBounds=false, immovable=false):
    // reconfigura depois, senão investidas atravessam as bordas da arena.
    e.setCollideWorldBounds(true);
    if (objeto) (e.body as Phaser.Physics.Arcade.Body).setImmovable(true);
    else if (vilao.escudo > 0) e.escudo = Math.round(e.hpMax * vilao.escudo); // X03 Blindagem
    return e;
  }

  damageEnemy(e: Enemy, dano: number, opts: DamageOpts = {}): void {
    if (!e.active) return;
    const now = this.now;
    if (e.invulneravel) {
      if (opts.doJogador) this.floatText(e.x, e.y - 10, tr('imune'), INK.apagado);
      return;
    }
    let d = e.behavior.modDano?.(e, dano, opts.origem, now) ?? dano;
    if (now < e.vulneravelAte) d *= e.vulneravelMult;
    d = Math.max(0, Math.round(d));
    if (d === 0) {
      if (opts.doJogador) this.floatText(e.x, e.y - 10, tr('imune'), INK.apagado);
      return;
    }
    if (opts.doJogador && !opts.semGatilho) this.hooks.onPlayerHit(e, !!opts.crit, d);
    if (!e.active) return; // um gatilho (ex.: explosão) pode ter matado o alvo
    if (e.escudo > 0) {
      const absorvido = Math.min(e.escudo, d);
      e.escudo -= absorvido;
      d -= absorvido;
    }
    e.hp -= d;
    e.ultimoDanoEm = now;
    e.flashHit();
    if (opts.empurrao && !e.pesado) {
      e.setVelocity(opts.empurrao.x, opts.empurrao.y);
      e.holdStill(KNOCKBACK_FLINCH_MS, now);
    }
    const killed = e.hp <= 0;
    if (opts.doJogador && d > 0) this.playerHitFeedback(e, d, !!opts.crit, killed, opts.origem);
    if (killed) this.kill(e, e.recompensa);
  }

  private playerHitFeedback(e: Enemy, damage: number, crit: boolean, killed: boolean, from?: Phaser.Math.Vector2): void {
    const eliteOrBoss = e.def.elite || e.isBoss;
    this.juice.playerHit({ x: e.x, y: e.y, radius: e.hitRadius, damage, crit, killed, eliteOrBoss, from });
  }

  kill(e: Enemy, recompensa = e.recompensa): void {
    if (!e.active) return;
    const { x, y } = e;
    const vilao = this.hooks.enemyMods();
    const objeto = e.def.comportamento === 'static';
    e.behavior.onDeath?.(e, this);
    if (!objeto) e.dropCorpse();
    e.destroy();

    if (!objeto && vilao.juramento > 0) {
      // X08 Juramento: ao morrer, cura aliados em 64 px.
      if (!this.areaFx.burst('oath', { x, y, radius: OATH_RADIUS, depth: OATH_DEPTH })) {
        const anel = this.scene.add.circle(x, y, OATH_RADIUS, TAG_INFO.coracao.cor, 0.12).setStrokeStyle(1, TAG_INFO.coracao.cor).setDepth(OATH_DEPTH);
        this.scene.tweens.add({ targets: anel, alpha: 0, duration: 400, onComplete: () => anel.destroy() });
      }
      for (const a of this.enemiesInRadius(x, y, 64)) a.hp = Math.min(a.hpMax, a.hp + Math.round(a.hpMax * vilao.juramento));
    }
    if (!objeto && !e.isBoss && vilao.explosivos > 0) {
      // X09 Explosivos: explodem após 0,8 s (telegrafado).
      const dano = Math.max(6, e.dano);
      this.telegraphCircle(x, y, vilao.explosivos, 800, TAG_INFO.caos.cor);
      this.scene.time.delayedCall(800, () => this.explosaoInimiga(x, y, vilao.explosivos, dano));
    }
    this.hooks.onEnemyGone(e, recompensa);
  }

  // ---------------------------------------------------------------- projéteis

  playerShot(o: PlayerShotOpts): Phaser.Physics.Arcade.Sprite {
    const p = this.playerShots.create(o.x, o.y, 'projectile') as Phaser.Physics.Arcade.Sprite;
    const dir = o.dir.clone().normalize();
    p.setVelocity(dir.x * o.vel, dir.y * o.vel).setDepth(8).setScale(o.escala ?? 1);
    if (o.cor !== undefined) p.setTint(o.cor);
    if (o.visual) this.fx.dressProjectile(p, o.visual, o.artTint, o.artScale);
    const veiculo = o.dano <= 0 && !o.rolar; // frasco: o efeito é no onEnd
    const data: ShotData = {
      dano: o.dano,
      rolar: o.rolar,
      crit: !!o.crit,
      pierce: !!o.pierce,
      ricochetes: veiculo ? 0 : (o.ricochetes ?? this.hooks.ricochetes()),
      acertados: new Set(),
      onHit: o.onHit,
      onEnd: o.onEnd,
      look: { visual: o.visual, artTint: o.artTint, artScale: o.artScale },
    };
    p.setData('shot', data);
    this.scene.time.delayedCall((o.alcance / o.vel) * 1000, () => this.endShot(p));
    return p;
  }

  /** Fim de um projétil do jogador (alcance, obstáculo alto). */
  endShot(p: Phaser.Physics.Arcade.Image): void {
    if (!p.active) return;
    const data = p.getData('shot') as ShotData | undefined;
    if (data && !data.terminou) {
      data.terminou = true;
      data.onEnd?.(p.x, p.y);
    }
    p.destroy();
  }

  enemyShot(x: number, y: number, dir: Phaser.Math.Vector2, vel: number, dano: number, atacante?: Enemy): Phaser.Physics.Arcade.Image {
    // GDD DA-26: projéteis 10% mais rápidos no Futuro, 10% mais lentos no Passado. X04 Mira Treinada.
    const v = vel * (this.hooks.era() === 'FUTURO' ? 1.1 : 0.9) * this.hooks.enemyMods().velProjetil;
    const p = this.enemyShots.create(x, y, 'enemyShot') as Phaser.Physics.Arcade.Image;
    const d = dir.clone().normalize();
    p.setVelocity(d.x * v, d.y * v).setDepth(8);
    if (this.hooks.enemyMods().velProjetil > 1) p.setTint(0x6fa8ff); // rastro azul
    p.setData('shot', { dano, crit: false, pierce: false, ricochetes: 0, acertados: new Set(), atacante } satisfies ShotData);
    this.scene.time.delayedCall(3500, () => p.active && p.destroy());
    return p;
  }

  private onPlayerShot(p: Phaser.Physics.Arcade.Image, e: Enemy): void {
    const data = p.getData('shot') as ShotData | undefined;
    if (!p.active || !e.active || !data || data.acertados.has(e)) return;
    data.acertados.add(e);
    const vel = (p.body as Phaser.Physics.Arcade.Body).velocity.clone();
    const golpe = data.rolar ? data.rolar(e) : { dano: data.dano, crit: data.crit };
    if (golpe.dano > 0) this.damageEnemy(e, golpe.dano, { doJogador: true, crit: golpe.crit, empurrao: vel.normalize().scale(60), origem: this.heroPos() });
    data.onHit?.(e);
    if (data.ricochetes > 0 && golpe.dano > 0) {
      // B08 Ricochete: quica 1 vez para o inimigo mais próximo com 60% do dano.
      const prox = this.maisProximo(p.x, p.y, 140, data.acertados);
      if (prox) {
        this.playerShot({
          x: p.x,
          y: p.y,
          dir: new Phaser.Math.Vector2(prox.x - p.x, prox.y - p.y),
          vel: VEL_RICOCHETE,
          alcance: 160,
          dano: Math.max(1, Math.round(golpe.dano * 0.6)),
          ricochetes: data.ricochetes - 1,
          cor: COLORS.dourado,
          ...data.look,
        }).getData('shot').acertados.add(e);
      }
    }
    if (!data.pierce) this.endShot(p);
  }

  private onEnemyShotHero(p: Phaser.Physics.Arcade.Image): void {
    const data = p.getData('shot') as ShotData | undefined;
    if (!p.active || !data || data.refletido) return;
    const body = p.body as Phaser.Physics.Arcade.Body;
    const origem = new Phaser.Math.Vector2(p.x - body.velocity.x * 0.2, p.y - body.velocity.y * 0.2);
    if (this.hero.bloqueia(origem, this.now)) {
      // Bloqueio da Guardiã reflete projéteis (GDD 5.2).
      body.velocity.scale(-1.2);
      data.refletido = true;
      this.areaFx.burst('frontShieldReflect', { x: this.hero.x, y: this.hero.y, rotation: Math.atan2(this.hero.facing.y, this.hero.facing.x), depth: REFLECT_DEPTH });
      p.setTint(COLORS.dourado);
      bus.emit('player:blocked', { reflected: true });
      return;
    }
    this.hooks.hitHero(data.dano, origem, data.atacante?.active ? data.atacante : undefined);
    p.destroy();
  }

  private onReflectedShot(p: Phaser.Physics.Arcade.Image, e: Enemy): void {
    const data = p.getData('shot') as ShotData | undefined;
    if (!p.active || !data?.refletido) return;
    p.destroy();
    // M05 "O feitiço vira contra o feiticeiro": projéteis refletidos causam ×2.
    const m05 = this.hooks.temMoral('M05');
    if (m05) this.hooks.revelarMoral('M05');
    this.damageEnemy(e, data.dano * (m05 ? 2 : 1), { doJogador: true, origem: this.heroPos() });
  }

  // ---------------------------------------------------------------- áreas

  addZone(spec: ZoneSpec): Zone {
    const now = this.now;
    const art = spec.visual ? this.areaFx.zone(spec.visual, { x: spec.x, y: spec.y, radius: spec.r, depth: ZONE_DEPTH }, spec.durMs) : null;
    const gfx = art ?? this.scene.add.circle(spec.x, spec.y, spec.r, spec.cor, spec.alpha ?? 0.22).setStrokeStyle(1, spec.cor, 0.7).setDepth(ZONE_DEPTH);
    const z: Zone = { ...spec, ate: now + spec.durMs, proximo: now, gfx };
    this.zones.push(z);
    return z;
  }

  addLaser(spec: LaserSpec): Laser {
    const art = spec.visual ? this.areaFx.segment(spec.visual, LASER_DEPTH) : null;
    const ends = spec.visual === 'laser' && art;
    const emitter = ends ? this.areaFx.loop('laserEmitter', { x: spec.cx, y: spec.cy, depth: LASER_END_DEPTH }) : null;
    const impact = ends ? this.areaFx.loop('laserImpact', { x: spec.cx, y: spec.cy, depth: LASER_END_DEPTH }) : null;
    const l: Laser = { ...spec, gfx: this.scene.add.graphics().setDepth(LASER_DEPTH), art, emitter, impact, proximoDano: 0 };
    this.lasers.push(l);
    return l;
  }

  removeLasers(): void {
    for (const l of this.lasers) {
      l.gfx.destroy();
      l.art?.destroy();
      l.emitter?.destroy();
      l.impact?.destroy();
    }
    this.lasers = [];
  }

  /** B09 Torre Portátil: atira no inimigo mais próximo a cada `intervaloMs`. */
  addTurret(x: number, y: number, durMs: number, dano: number, intervaloMs: number): void {
    const art = this.areaFx.loop('turret', { x, y, depth: TURRET_DEPTH });
    const gfx = art ?? this.scene.add.rectangle(x, y, 8, 8, COLORS.giz).setStrokeStyle(1, TAG_INFO.engenho.cor).setDepth(TURRET_DEPTH);
    this.torretas.push({ x, y, ate: this.now + durMs, proximo: this.now, intervaloMs, dano, gfx });
  }

  /** B14 Sombra no Dash: clone-isca que atrai os inimigos. */
  setDecoy(x: number, y: number, durMs: number): void {
    this.isca?.gfx.destroy();
    const hero = this.hero;
    const gfx = this.scene.add
      .image(x, y, hero.texture.key, hero.frame.name)
      .setScale(hero.scaleX, hero.scaleY)
      .setOrigin(hero.originX, hero.originY)
      .setFlipX(hero.flipX)
      .setAlpha(DECOY_ALPHA)
      .setDepth(DECOY_DEPTH)
      .setTint(DECOY_TINT);
    this.isca = { x, y, ate: this.now + durMs, gfx };
  }

  /** Explosão instantânea. Telegrafe antes quando for inimiga. */
  explode(
    x: number,
    y: number,
    r: number,
    dano: number,
    o: { feriHeroi: boolean; feriInimigos: boolean; doJogador?: boolean; semGatilho?: boolean; cor?: number; multInimigos?: number },
  ): void {
    const bonus = o.doJogador ? this.hooks.playerAreaBonus() : NO_AREA_BONUS;
    r *= bonus.radiusMultiplier;
    dano *= bonus.damageMultiplier;
    this.fx.explosion(x, y, r, o.cor);
    const origem = new Phaser.Math.Vector2(x, y);
    if (o.feriInimigos) {
      for (const e of this.enemiesInRadius(x, y, r)) {
        const emp = new Phaser.Math.Vector2(e.x - x, e.y - y).normalize().scale(140);
        this.damageEnemy(e, dano * (o.multInimigos ?? 1), { origem, empurrao: emp, doJogador: o.doJogador, semGatilho: o.semGatilho });
      }
    }
    if (o.feriHeroi && this.heroiDentro(x, y, r)) this.hooks.hitHero(dano, origem);
  }

  /**
   * Explosão de inimigo (Bombardeiro, X09). Fere o aluno; fere outros inimigos ×1 — ou ×2 com a
   * Moral M05 "O feitiço vira contra o feiticeiro". X09 sem M05 não fere inimigos.
   */
  explosaoInimiga(x: number, y: number, r: number, dano: number, feriInimigosSempre = false): void {
    const m05 = this.hooks.temMoral('M05');
    const atingeInimigos = this.enemiesInRadius(x, y, r).length > 0;
    if (m05 && atingeInimigos) this.hooks.revelarMoral('M05');
    this.explode(x, y, r, dano, {
      feriHeroi: true,
      feriInimigos: feriInimigosSempre || m05,
      multInimigos: m05 ? 2 : 1,
      cor: TAG_INFO.caos.cor,
    });
  }

  // ---------------------------------------------------------------- telégrafos (GDD 6.1: ≥ 0,4 s)

  telegraphSummon(x: number, y: number, ms: number): Removable {
    return this.telegraphs.summon(x, y, ms);
  }

  telegraphCircle(x: number, y: number, r: number, ms: number, cor: number = COLORS.perigo): Removable {
    return this.telegraphs.circle(x, y, r, ms, cor);
  }

  telegraphRect(x: number, y: number, w: number, h: number, ms: number, cor: number = COLORS.perigo): Phaser.GameObjects.Rectangle {
    return this.telegraphs.rect(x, y, w, h, ms, cor);
  }

  telegraphLine(x1: number, y1: number, x2: number, y2: number, ms: number, cor: number = COLORS.perigo): Removable {
    return this.telegraphs.line(x1, y1, x2, y2, ms, cor);
  }

  telegraphCone(x: number, y: number, dir: Phaser.Math.Vector2, reach: number, halfAngleRad: number, ms: number): Removable {
    return this.telegraphs.cone(x, y, dir, reach, halfAngleRad, ms);
  }

  telegraphArrow(x1: number, y1: number, x2: number, y2: number, ms: number, cor: number = COLORS.perigo): Removable {
    return this.telegraphs.arrow(x1, y1, x2, y2, ms, cor);
  }

  floatText(x: number, y: number, texto: string, cor: string = INK.giz, size = 7): void {
    const t = chalkText(this.scene, x, y, texto, { size, color: cor, align: 'center' }).setOrigin(0.5).setDepth(50);
    this.scene.tweens.add({ targets: t, y: y - 10, alpha: 0, duration: 600, onComplete: () => t.destroy() });
  }

  // ---------------------------------------------------------------- quadro a quadro

  update(now: number, dt: number): void {
    this.hitHeroWithShots();
    this.hitEnemiesWithShots();
    this.sortShotsByHeight();
    const vilao = this.hooks.enemyMods();
    for (const e of this.ativos()) {
      this.tickStatus(e, now, dt, vilao.regen);
      if (!e.active) continue;
      if (e.podeAgir(now)) e.behavior.update(e, this, now, dt);
      else e.setVelocity(0, 0);
    }
    this.desenharAuras(vilao, now);

    for (const z of [...this.zones]) {
      if (now >= z.ate) {
        z.gfx.destroy();
        this.zones.splice(this.zones.indexOf(z), 1);
        continue;
      }
      if (now >= z.proximo) {
        z.proximo = now + z.intervaloMs;
        z.onTick(this.enemiesInRadius(z.x, z.y, z.r), this.heroiDentro(z.x, z.y, z.r), now);
      }
    }

    for (const l of this.lasers) {
      l.angulo += (l.velGraus * dt) / 1000;
      const a = Phaser.Math.DegToRad(l.angulo);
      const x2 = l.cx + Math.cos(a) * l.comprimento;
      const y2 = l.cy + Math.sin(a) * l.comprimento;
      l.impact?.setPosition(x2, y2);
      if (l.art) l.art.setEnds(l.cx, l.cy, x2, y2);
      else l.gfx.clear().lineStyle(2, l.cor ?? 0xff3fa0, 0.9).lineBetween(l.cx, l.cy, x2, y2);
      const linha = new Phaser.Geom.Line(l.cx, l.cy, x2, y2);
      const box = this.heroHurtbox();
      const perto = Phaser.Geom.Intersects.LineToRectangle(linha, new Phaser.Geom.Rectangle(box.x, box.y, box.width, box.height));
      if (perto && now >= l.proximoDano) {
        l.proximoDano = now + 600;
        this.hooks.hitHero(l.dano, new Phaser.Math.Vector2(l.cx, l.cy));
      }
    }

    for (const t of [...this.torretas]) {
      if (now >= t.ate) {
        t.gfx.destroy();
        this.torretas.splice(this.torretas.indexOf(t), 1);
        continue;
      }
      if (now < t.proximo) continue;
      t.proximo = now + t.intervaloMs;
      const alvo = this.maisProximo(t.x, t.y, 150);
      if (alvo) this.areaFx.burst('turretShot', { x: t.x, y: t.y, depth: TURRET_DEPTH });
      if (alvo) this.playerShot({ x: t.x, y: t.y, dir: new Phaser.Math.Vector2(alvo.x - t.x, alvo.y - t.y), vel: 260, alcance: 160, dano: t.dano, ricochetes: 0, cor: TAG_INFO.engenho.cor });
    }

    if (this.isca && now >= this.isca.ate) {
      this.isca.gfx.destroy();
      this.isca = undefined;
    }
  }

  private desenharAuras(vilao: EnemyBuffMods, now: number): void {
    const g = this.auras.clear();
    const enemies = this.ativos();
    this.aura.update(enemies, vilao.tags, now);
    for (const e of enemies) {
      if (e.def.comportamento === 'static') continue;
      const body = e.body as Phaser.Physics.Arcade.Body;
      if (e.escudo > 0) {
        const w = Math.max(SHIELD_BAR_MIN_WIDTH, body.width * 1.5);
        g.fillStyle(0xb0b0b0, 0.9).fillRect(body.center.x - w / 2, body.top - SHIELD_BAR_ABOVE, w * Math.min(1, e.escudo / (e.hpMax * 0.3 || 1)), 2);
      }
    }
  }

  private tickStatus(e: Enemy, now: number, dt: number, regen: number): void {
    const congelado = now < e.congeladoAte;
    if (congelado !== this.congelados.has(e)) {
      if (congelado) this.congelados.add(e);
      else this.congelados.delete(e);
      e.restoreTint(now);
    }
    // X07 Regeneração: após 3 s sem dano.
    if (regen > 0 && e.hp < e.hpMax && now - e.ultimoDanoEm > 3000 && e.def.comportamento !== 'static') {
      const acumulado = (this.regenAcumulado.get(e) ?? 0) + (e.hpMax * regen * dt) / 1000;
      const inteiro = Math.floor(acumulado);
      e.hp = Math.min(e.hpMax, e.hp + inteiro);
      this.regenAcumulado.set(e, acumulado - inteiro);
    }
    for (const d of [...e.dots]) {
      if (now >= d.ate) {
        e.dots.splice(e.dots.indexOf(d), 1);
        continue;
      }
      if (now >= d.proximo) {
        d.proximo = now + d.intervaloMs;
        this.damageEnemy(e, d.dano);
        if (!e.active) return;
      }
    }
  }

  /** Limpa a sala inteira (troca de sala, fim de chefe). */
  clear(): void {
    this.enemies.clear(true, true);
    this.playerShots.clear(true, true);
    this.enemyShots.clear(true, true);
    this.clearHazards();
    for (const t of this.torretas) t.gfx.destroy();
    this.torretas = [];
    this.isca?.gfx.destroy();
    this.isca = undefined;
    this.auras.clear();
    this.aura.clear();
  }

  /** Remove só as zonas/lasers e projéteis inimigos (morte do chefe). */
  clearHazards(): void {
    this.enemyShots.clear(true, true);
    for (const z of this.zones) z.gfx.destroy();
    this.zones = [];
    this.removeLasers();
  }
}
