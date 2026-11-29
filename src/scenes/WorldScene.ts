import { AreaFx } from '@/combat/AreaFx';
import Phaser from 'phaser';
import { BALANCE } from '@/config/balance';
import { COLORS, GAME_WIDTH, HERO_CALLOUT_OFFSET_Y, SCENE_KEYS, type Era } from '@/config/constants';
import { Arena, type ArenaHooks } from '@/combat/Arena';
import { KITS, tiroPerfurante, type AbilityCtx, type DamageSource } from '@/combat/kits';
import { Subscriptions } from '@/core/EventBus';
import type { PresentMotivo } from '@/core/events';
import { shuffle } from '@/core/Rng';
import { activeHeroId } from '@/core/RunState';
import { bus, input, save, session, type Session } from '@/core/services';
import { COMBAT_LAYOUTS, ENEMIES, bossFor, enemy, hero, room } from '@/data/content';
import { Enemy, type EnemyGroup } from '@/entities/Enemy';
import type { HeroId } from '@/data/types';
import type { BuffContexto, BuffWorld } from '@/systems/BuffSystem';
import { Hero } from '@/entities/Hero';
import { findNode, generateMap, type MapNode } from '@/systems/MapGenerator';
import { TILE, ROOM_ROWS, ARENA_BOX, buildRoom, type BuiltRoom } from '@/systems/RoomBuilder';
import { framedSpan } from '@/core/hudLayout';
import { multiplicadores, planRoom, type SpawnPlan } from '@/systems/SpawnDirector';
import {
  areaBonus,
  assemblyLineExplosion,
  critMultiplierBonus,
  partyDamageMultiplier,
  projectileDamageMultiplier,
  shatterHit,
} from '@/systems/SynergyEffects';
import { playSynergyChime } from '@/systems/SynergySfx';
import { showSynergyFeedback } from '@/ui/synergyFeedback';
import type { SynergyLevel } from '@/data/types';
import { chalkText, INK } from '@/ui/text';
import { baseZoom, setContentSpan } from '@/ui/display';
import { TimeTransitionFx } from '@/systems/TimeTransitionFx';
import { ArenaFrame } from '@/systems/ArenaFrame';
import { returnHueStartDegrees } from '@/core/timeTransitionFx';
import { openOptions } from '@/scenes/OptionsScene';
import { CombatFx } from '@/combat/CombatFx';
import { CombatJuice } from '@/combat/CombatJuice';
import { shakeIntensity } from '@/core/combatJuice';
import { HitStop } from '@/systems/HitStop';
import { bossHealthFraction } from '@/core/bossHealth';
import { DebugHeroCycle } from '@/systems/DebugHeroCycle';
import { PauseOverlay } from '@/ui/pauseOverlay';
import { returnToTitle } from '@/ui/boardTransition';
import { relogio } from '@/ui/clock';

const ENXAME_TAMANHO = 6;
const HIT_IFRAMES_MS = 250;
const AMBUSH_SMOKE_RADIUS = 24;
const AMBUSH_SMOKE_DEPTH = 9;
const BOUNDS = new Phaser.Geom.Rectangle(TILE, TILE, GAME_WIDTH - TILE * 2, ROOM_ROWS * TILE - TILE * 2);

interface TempMod {
  stat: 'dano' | 'velocidade';
  valor: number;
  ate: number;
}

const ASSEMBLY_LINE_DELAY_MS = 120;
const SHATTER_COLOR = 0x9fdcff;
const ASSEMBLY_LINE_COLOR = 0x9ad94f;
const DEBUG_LABEL_GAP = 10;

/**
 * Mundo de ação (GDD 4.1). Cuida do FLUXO: mapa → sala → ondas → porta → mapa; Left/Right Shift;
 * transições. O combate em si (inimigos, projéteis, áreas, dano) vive na `Arena`; os kits dos
 * alunos em `combat/kits.ts`; os comportamentos dos inimigos em `entities/behaviors`.
 * Ao entrar no Presente esta cena é PAUSADA; enquanto o mapa está aberto ela DORME.
 */
export class WorldScene extends Phaser.Scene {
  private s!: Session;
  private subs = new Subscriptions();
  private hero!: Hero;
  private arena!: Arena;
  private room?: BuiltRoom;
  private node?: MapNode;
  private plan?: SpawnPlan;
  private onda = 0;
  private boss?: Enemy;
  private bossBar?: Phaser.GameObjects.Container;
  private moldura?: Phaser.GameObjects.Graphics;
  private transitionFx!: TimeTransitionFx;
  private hitStop!: HitStop;
  private juice!: CombatJuice;
  private fx!: CombatFx;
  private pauseOverlay!: PauseOverlay;
  /** Fator do efeito de zoom da câmera (1 = normal); o zoom real é baseZoom() × fator. */
  private zoomFx = { f: 1 };
  private tempMods: TempMod[] = [];
  /** Último ponto mirado com o mouse (null = mira automática). */
  private miraMouse: Phaser.Math.Vector2 | null = null;
  /** Instante em que o aluno parou de se mover (M02 / player:idle1s). */
  private paradoDesde = 0;
  private idleEmitido = false;
  private encontroInicio = 0;
  private proximaRegenEspera = 0;
  private arenaFrame?: ArenaFrame;
  /** Histórico de posição/HP para o Déjà Vu (B15). */
  private historico: { t: number; x: number; y: number; heroId: HeroId; hp: number }[] = [];

  private attackReadyAt = 0;
  private dashReadyAt = 0;
  private dashingUntil = 0;
  private invulUntil = 0;
  private avisoRecargaEm = 0;
  private salaAtiva = false;
  private salaComDano = false;
  private virada = false;
  private pausado = false;
  private emTransicao = false;
  private saindo = false;
  private voltandoDoPresente = false;

  constructor() {
    super(SCENE_KEYS.world);
  }

  create(): void {
    this.s = session();
    this.resetLocalState();
    const { run, rng } = this.s;
    if (!run.mapa || run.mapa.capitulo !== run.capitulo) {
      run.mapa = generateMap({ capitulo: run.capitulo, rnd: rng.stream(`map:${run.capitulo}`), layouts: COMBAT_LAYOUTS });
    }

    this.physics.world.setBounds(BOUNDS.x, BOUNDS.y, BOUNDS.width, BOUNDS.height);
    setContentSpan(this, framedSpan(ARENA_BOX));
    this.arenaFrame = ArenaFrame.available(this) ? new ArenaFrame(this, ARENA_BOX) : undefined;
    this.hero = new Hero(this, 40, 136, hero(activeHeroId(run)), this.era);
    this.hitStop = new HitStop(this);
    this.fx = new CombatFx(this, { era: () => this.era, reduceFlashes: () => save.data.opcoes.reduzirFlashes });
    this.juice = new CombatJuice(
      this,
      {
        hitStop: (ms) => this.requestHitStop(ms),
        shake: (spec) => this.shake(spec.durationMs, shakeIntensity(spec, GAME_WIDTH)),
        options: () => ({ screenShake: save.data.opcoes.tremorTela, hitStop: save.data.opcoes.hitStop }),
      },
      this.fx,
    );
    const areaFx = new AreaFx(this, { era: () => this.era });
    this.arena = new Arena(this, this.hero, this.hooks(), this.juice, this.fx, areaFx);
    this.hero.overlays.use(areaFx);
    this.s.buffs.attach(this.buffWorld(), () => this.buffContexto());
    this.s.synergies.useClock(() => this.time.now);
    this.buildRoomFor(this.node); // sala de entrada vazia no início do capítulo

    this.transitionFx = new TimeTransitionFx(this, this.cameras.main);
    this.pauseOverlay = new PauseOverlay(this, {
      resume: () => this.togglePause(),
      options: () => {
        this.pauseOverlay.menuEnabled = false;
        openOptions(this);
      },
      quit: () => this.voltarAoTitulo(),
    });
    this.events.on('options:closed', () => (this.pauseOverlay.menuEnabled = true));

    this.bindInput();
    this.events.on(Phaser.Scenes.Events.RESUME, () => {
      this.voltandoDoPresente = true;
      this.playReturn();
    });
    this.events.on(Phaser.Scenes.Events.WAKE, (_sys: unknown, data?: { nodeId?: string }) => this.onWakeFromMap(data?.nodeId));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      bus.emit('world:exit');
      this.hitStop.release();
      this.subs.dispose();
      this.s.buffs.detach();
      this.events.off(Phaser.Scenes.Events.RESUME);
      this.events.off(Phaser.Scenes.Events.WAKE);
      this.events.off('options:closed');
      this.scene.stop(SCENE_KEYS.hud);
      this.scene.stop(SCENE_KEYS.map);
    });

    this.scene.launch(SCENE_KEYS.hud);
    this.events.once(Phaser.Scenes.Events.CREATE, () => this.startChapter());
  }

  update(time: number, delta: number): void {
    this.hero.syncVisuals(time);
    this.arenaFrame?.update(this.era);
    if (this.pausado || this.emTransicao) return;
    if (this.hitStop.holds(time)) return;
    this.tempMods = this.tempMods.filter((m) => m.ate > time);
    this.updateMovement(time);
    this.updateBuffsPorTempo(time);
    this.updateCarga(time);
    this.arena.update(time, delta);
    this.updateBossBar();

    // Saída: porta aberta + aluno encostou → mapa.
    if (this.room?.portasAbertas && !this.saindo && this.physics.overlap(this.hero, this.room.saida)) this.openMap();
  }

  // ------------------------------------------------------------------ hooks da Arena

  private hooks(): ArenaHooks {
    return {
      hitHero: (dano, origem, atacante) => this.hitHero(dano, origem, atacante),
      onEnemyGone: (e, recompensa) => this.onEnemyGone(e, recompensa),
      onPlayerHit: (e, crit, dano) => {
        this.s.party.registrarAcerto(this.time.now);
        this.tryShatter(e, crit);
        if (!e.active) return;
        const p = { alvo: e, dano, crit, x: e.x, y: e.y };
        bus.emit('player:hit', p);
        if (crit) bus.emit('player:crit', p);
      },
      say: (texto, cor) => this.say(texto, cor),
      era: () => this.era,
      forceEra: (era) => this.setEra(era),
      shrinkArena: (px) => this.shrinkArena(px),
      enemyMods: () => this.s.buffs.enemyMods(),
      ricochetes: () => this.s.buffs.add('ricochetes'),
      temMoral: (id) => this.s.buffs.temMoral(id),
      revelarMoral: (id) => this.s.buffs.revelar(id),
      playerAreaBonus: () => areaBonus(this.s.synergies, this.time.now),
    };
  }

  private tryShatter(e: Enemy, crit: boolean): void {
    const now = this.time.now;
    const shatter = shatterHit(this.s.synergies, this.hero.def.id, e, crit, now);
    if (!shatter) return;
    const { x, y } = e;
    e.thaw(now);
    this.arena.explode(x, y, shatter.radius, shatter.damage, { feriHeroi: false, feriInimigos: true, doJogador: true, semGatilho: true, cor: SHATTER_COLOR });
    for (const neighbor of this.arena.enemiesInRadius(x, y, shatter.radius)) {
      if (!neighbor.active) continue;
      neighbor.aplicarLento(shatter.slow, shatter.slowMs, now);
    }
  }

  private scheduleAssemblyLine(e: Enemy): void {
    const explosion = assemblyLineExplosion(this.s.synergies, e, this.time.now);
    if (!explosion) return;
    const { x, y } = e;
    this.time.delayedCall(ASSEMBLY_LINE_DELAY_MS, () => {
      if (!this.scene.isActive() || !this.salaAtiva) return;
      this.arena.explode(x, y, explosion.radius, explosion.damage, { feriHeroi: false, feriInimigos: true, doJogador: true, semGatilho: true, cor: ASSEMBLY_LINE_COLOR });
    });
  }

  private hitHero(dano: number, origem?: Phaser.Math.Vector2, atacante?: Enemy): boolean {
    const now = this.time.now;
    if (this.emTransicao || now < this.invulUntil) return false;
    if (this.hero.bloqueia(origem, now)) {
      this.arena.floatText(this.hero.x, this.hero.y - 14, 'bloqueado', INK.azul);
      bus.emit('player:blocked', { reflected: false });
      return false;
    }
    const atacanteEliteOuChefe = !!atacante && (atacante.def.elite || atacante.isBoss);
    const reducao = Math.min(0.8, this.s.buffs.add('reducaoDano', { atacanteEliteOuChefe, real: true }));
    let d = Math.max(1, Math.round(dano * (1 - reducao)));
    if (this.hero.escudo > 0) {
      const absorvido = Math.min(this.hero.escudo, d);
      this.hero.escudo -= absorvido;
      d -= absorvido;
      if (d === 0) return false;
    }
    this.invulUntil = now + HIT_IFRAMES_MS;
    this.salaComDano = true;
    this.hero.flash(COLORS.perigo);
    this.shake(60, 0.004);
    this.juice.heroHurt();
    this.arena.floatText(this.hero.x, this.hero.y - 12, `-${d}`, INK.perigo);
    const heroi = this.s.run.heroes[this.s.party.activeId];
    // B15 Déjà Vu: o golpe letal pode ser desfeito voltando 3 s no tempo.
    if (d >= heroi.hp && this.s.buffs.tryPreventLethal()) return true;
    this.s.party.damageActive(d, now);
    bus.emit('player:damaged', { dano: d, hpMax: heroi.hpMax, atacante });
    return true;
  }

  // ------------------------------------------------------------------ mapa e salas

  private openMap(): void {
    this.hitStop.release();
    this.saindo = true;
    this.s.time.setActionSub('EXPLORANDO');
    this.hero.setVelocity(0, 0);
    this.scene.sleep(SCENE_KEYS.hud);
    this.scene.launch(SCENE_KEYS.map);
    this.scene.sleep();
  }

  private onWakeFromMap(nodeId?: string): void {
    this.saindo = false;
    if (this.scene.isSleeping(SCENE_KEYS.hud)) this.scene.wake(SCENE_KEYS.hud);
    const node = nodeId ? findNode(this.s.run.mapa!, nodeId) : undefined;
    if (node) this.enterNode(node);
  }

  private enterNode(node: MapNode): void {
    const { run, time } = this.s;
    this.node = node;
    run.sala++;
    this.buildRoomFor(node);
    this.encontroInicio = this.time.now;
    bus.emit('room:enter', { sala: run.sala });
    this.invulUntil = this.time.now + 500;

    if (node.tipo === 'salaDeAula') {
      // Visita gratuita ao Presente (GDD 9.2): sem gastar Giz.
      this.room!.setPortas(true);
      this.time.delayedCall(400, () => {
        if (time.send('visitaGratuita', this.time.now)) this.goToPresent('salaDeAula');
      });
      return;
    }

    this.salaAtiva = true;
    this.salaComDano = false;
    this.virada = false;
    this.onda = 0;
    bus.emit('room:combatStart');

    if (node.tipo === 'chefe') {
      time.setActionSub('CHEFE');
      const def = bossFor(run.capitulo, this.era);
      const sp = this.room!.spawns[0];
      // GDD 6.4: B1/B2 usam o multiplicador do capítulo em que aparecem; O Apagador tem HP fixo.
      const mult = def.id === 'B3' ? { hp: 1, dano: 1, vel: 1 } : multiplicadores(run.capitulo, 1);
      this.boss = this.arena.spawnEnemy(def, sp.x, sp.y, mult);
      this.plan = { ondas: [[def.id]], mult, virada: false };
      this.makeBossBar(def.arquetipo, this.boss.behavior.marcas ?? []);
      return;
    }

    time.setActionSub('COMBATE');
    this.plan = planRoom({
      capitulo: run.capitulo,
      camada: node.camada,
      tipo: node.tipo === 'elite' ? 'elite' : 'combate',
      rnd: this.s.rng.stream(`spawn:cap${run.capitulo}:${node.id}`),
      enemies: ENEMIES,
    });
    this.spawnWave(0);
  }

  private buildRoomFor(node?: MapNode): void {
    this.room?.destroy();
    this.arena.clear();
    this.boss = undefined;
    this.bossBar?.destroy();
    this.bossBar = undefined;
    this.moldura?.destroy();
    this.moldura = undefined;
    this.physics.world.setBounds(BOUNDS.x, BOUNDS.y, BOUNDS.width, BOUNDS.height);

    const id = !node ? 'vazia' : node.tipo === 'chefe' ? 'arena' : node.layout ?? 'vazia';
    this.room = buildRoom(this, room(id), this.era, {
      hero: this.hero,
      enemies: this.arena.enemies,
      playerShots: this.arena.playerShots,
      enemyShots: this.arena.enemyShots,
      onPlayerShotBlocked: (p) => this.arena.endShot(p),
    }, node?.camada ?? 0);
    this.hero.setPosition(this.room.entrada.x, this.room.entrada.y).setVelocity(0, 0);
    this.room.setPortas(!node); // a sala de entrada já nasce com a porta aberta
  }

  private spawnWave(i: number): void {
    const plan = this.plan;
    const room = this.room;
    if (!plan || !room) return;
    this.onda = i;
    const total = plan.ondas.length;
    bus.emit('room:wave', { onda: i + 1, total });

    if (plan.virada && i === total - 1) {
      this.virada = true;
      bus.emit('room:tideTurn');
      this.say('Professor: "E a maré virou!"', INK.dourado);
    } else if (total > 1) {
      this.say(`Onda ${i + 1}/${total}`);
    }

    if (i === 0) this.emboscada(plan.mult);
    const rnd = this.s.rng.stream(`spawn:pos:${this.node?.id}:${i}`);
    const longe = room.spawns.filter((p) => Phaser.Math.Distance.Between(p.x, p.y, this.hero.x, this.hero.y) >= BALANCE.salas.distanciaMinSpawn);
    const pontos = shuffle(rnd, longe.length > 0 ? longe : room.spawns);

    plan.ondas[i].forEach((id, k) => {
      const p = pontos[k % pontos.length];
      const jitter = () => (rnd() - 0.5) * 12;
      const def = enemy(id);
      const n = def.comportamento === 'swarm' ? ENXAME_TAMANHO : 1;
      const grupo: EnemyGroup | undefined = n > 1 ? { restantes: n } : undefined;
      for (let j = 0; j < n; j++) {
        const e = this.arena.spawnEnemy(def, p.x + jitter(), p.y + jitter(), plan.mult);
        e.grupo = grupo;
      }
    });
  }

  private onEnemyGone(e: Enemy, recompensa: boolean): void {
    this.scheduleAssemblyLine(e);
    const { run, giz } = this.s;
    const { xp, notas } = BALANCE.recompensas;
    const contaAbate = !e.grupo || --e.grupo.restantes === 0; // Enxame: o grupo vale 1 abate
    if (recompensa && contaAbate && !e.isBoss) {
      const elite = e.def.elite;
      run.abates++;
      run.xp += elite ? xp.elite : xp.comum;
      run.notas += elite ? notas.elite : notas.comum;
      giz.add(elite ? BALANCE.giz.porElite : BALANCE.giz.porInimigoComum);
      const ultimoDaSala =
        this.salaAtiva && this.node?.tipo !== 'chefe' && this.arena.ativos().length === 0 && !!this.plan && this.onda + 1 >= this.plan.ondas.length;
      bus.emit('enemy:killed', { enemyId: e.def.id, elite, x: e.x, y: e.y, ultimoDaSala });
    }
    if (e === this.boss) {
      this.onBossDefeated(e);
      return;
    }
    if (!this.salaAtiva || this.node?.tipo === 'chefe' || this.arena.ativos().length > 0) return;
    const proxima = this.onda + 1;
    if (this.plan && proxima < this.plan.ondas.length) {
      this.time.delayedCall(BALANCE.salas.intervaloOndasMs, () => this.salaAtiva && this.spawnWave(proxima));
    } else {
      this.clearRoom();
    }
  }

  private clearRoom(): void {
    const { run, giz, time } = this.s;
    this.salaAtiva = false;
    this.virada = false;
    giz.add(BALANCE.giz.porSalaLimpa + (this.salaComDano ? 0 : BALANCE.giz.bonusSalaSemDano));
    run.xp += BALANCE.recompensas.xp.salaLimpa;
    run.notas += BALANCE.recompensas.notas.salaLimpa;
    time.setActionSub('EXPLORANDO');
    bus.emit('room:cleared', { sala: run.sala, semDano: !this.salaComDano });
    this.say(this.salaComDano ? 'Sala limpa! A porta abriu →' : 'Sala limpa sem dano! A porta abriu →', INK.dourado);
    this.room?.setPortas(true);
  }

  private onBossDefeated(e: Enemy): void {
    const { run, time } = this.s;
    this.salaAtiva = false;
    run.xp += BALANCE.recompensas.xp.chefe;
    bus.emit('boss:defeated', { bossId: e.def.id });
    this.updateBossBar();
    this.arena.clear();
    this.say(`${e.def.arquetipo} foi derrotado!`, INK.dourado);
    this.hitStop.release();
    this.emTransicao = true;
    this.physics.pause();
    this.time.delayedCall(1500, () => {
      if (time.send('chefeDerrotado', this.time.now)) this.scene.start(SCENE_KEYS.boletim);
    });
  }

  /** Shift forçado de era (O Apagador) e Convergência: mesma colisão, outra pele. */
  private setEra(era: Era): void {
    const { run } = this.s;
    if (run.era === era) return;
    run.era = era;
    bus.emit('era:changed', { era });
    this.room?.paint(era);
    this.hero.setEra(era);
    for (const e of this.arena.ativos()) e.setEra(era);
  }

  /** O Apagador, fase 4: a lousa encolhe. */
  private shrinkArena(px: number): void {
    const b = this.physics.world.bounds;
    if (b.width - px * 2 < 160 || b.height - px * 2 < 80) return;
    this.physics.world.setBounds(b.x + px, b.y + px, b.width - px * 2, b.height - px * 2);
    const nb = this.physics.world.bounds;
    this.moldura?.destroy();
    this.moldura = this.add.graphics().setDepth(4);
    this.moldura.fillStyle(0x000000, 0.7);
    this.moldura.fillRect(BOUNDS.x, BOUNDS.y, BOUNDS.width, nb.y - BOUNDS.y);
    this.moldura.fillRect(BOUNDS.x, nb.bottom, BOUNDS.width, BOUNDS.bottom - nb.bottom);
    this.moldura.fillRect(BOUNDS.x, nb.y, nb.x - BOUNDS.x, nb.height);
    this.moldura.fillRect(nb.right, nb.y, BOUNDS.right - nb.right, nb.height);
    this.hero.setPosition(Phaser.Math.Clamp(this.hero.x, nb.x + 6, nb.right - 6), Phaser.Math.Clamp(this.hero.y, nb.y + 6, nb.bottom - 6));
    this.say('A lousa está sendo apagada!', INK.perigo);
  }

  // ------------------------------------------------------------------ input

  private bindInput(): void {
    const ativo = (fn: () => void) => () => {
      if (this.scene.isActive() && !this.pausado && !this.emTransicao) fn();
    };
    const { party } = this.s;
    this.subs.add(bus.on('input:partySwap', ativo(() => party.swapNext(this.time.now))));
    this.subs.add(bus.on('input:timeShift', ativo(() => this.tryTimeShift())));
    this.subs.add(bus.on('input:attack', ativo(() => this.attack(null))));
    this.subs.add(bus.on('input:skill', ativo(() => this.skill(null))));
    this.subs.add(bus.on('input:dash', ativo(() => this.dash())));
    // Com as Opções abertas, Esc fecha só as Opções.
    this.subs.add(bus.on('input:pause', () => this.scene.isActive() && !this.scene.isActive(SCENE_KEYS.options) && this.togglePause()));
    this.subs.add(bus.on('game:autoPause', () => this.scene.isActive() && !this.pausado && this.togglePause()));

    this.subs.add(bus.on('party:swapIn', (e) => this.onSwapIn(e.heroId, e.perfect, e.forced)));
    this.subs.add(bus.on('party:entryFired', (e) => this.onEntry(e.perfect)));
    this.subs.add(bus.on('party:synergy', (e) => this.onSynergy(e.id, e.level)));
    this.subs.add(bus.on('party:wiped', () => this.onWipe()));
    this.bindDebugHeroCycle();

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.scene.isActive() || this.pausado || this.emTransicao) return;
      const ponto = new Phaser.Math.Vector2(p.worldX, p.worldY);
      if (p.rightButtonDown()) this.skill(ponto);
      else this.attack(ponto);
    });
  }

  private bindDebugHeroCycle(): void {
    const cycle = new DebugHeroCycle(this.s.run, this.s.party, bus, {
      now: () => this.time.now,
      canCycle: () => this.scene.isActive() && !this.pausado && !this.emTransicao,
      onCycle: ({ entering }) => this.arena.floatText(this.hero.x, this.hero.y - HERO_CALLOUT_OFFSET_Y - DEBUG_LABEL_GAP, `[Z+X] ${hero(entering).nome}`, INK.azul, 8),
    });
    this.subs.add(() => cycle.dispose());
  }

  private updateMovement(now: number): void {
    if (now < this.dashingUntil) return;
    const dir = new Phaser.Math.Vector2(
      (input.isDown('moveRight') ? 1 : 0) - (input.isDown('moveLeft') ? 1 : 0),
      (input.isDown('moveDown') ? 1 : 0) - (input.isDown('moveUp') ? 1 : 0),
    );
    if (dir.lengthSq() > 0) {
      this.paradoDesde = now;
      this.idleEmitido = false;
      dir.normalize();
      if (!this.hero.bloqueando(now)) this.hero.facing.copy(dir); // o escudo fica para onde foi erguido
      this.hero.facePlaceholder(dir.x < 0);
    }
    const carregando = this.hero.carregandoDesde !== null ? 0.5 : 1;
    const vel = this.hero.def.velocidade * this.s.buffs.mul('velocidade') * this.tempMult('velocidade') * carregando;
    this.hero.setVelocity(dir.x * vel, dir.y * vel);
  }

  /** Tiro Perfurante: dispara ao soltar a Habilidade ou ao completar 1 s de carga. */
  private updateCarga(now: number): void {
    const inicio = this.hero.carregandoDesde;
    if (inicio === null) return;
    const segurando = input.isDown('skill') || this.input.activePointer.rightButtonDown();
    const carga = now - inicio;
    if ((segurando && carga < 1000) || carga < 80) return;
    this.hero.carregandoDesde = null;
    tiroPerfurante(this.ctx(this.miraMouse), carga);
    bus.emit('player:chargeReleased', { heroId: this.hero.def.id });
  }

  // ------------------------------------------------------------------ combate do aluno

  /** Contexto para os kits: mira pelo mouse (se veio de clique) ou automática. */
  private ctx(pontoMouse: Phaser.Math.Vector2 | null): AbilityCtx {
    const h = this.hero;
    const alvoAuto = this.autoAimTarget();
    const ponto = pontoMouse ?? alvoAuto ?? new Phaser.Math.Vector2(h.x + h.facing.x * 48, h.y + h.facing.y * 48);
    const mira = new Phaser.Math.Vector2(ponto.x - h.x, ponto.y - h.y);
    if (mira.lengthSq() < 1) mira.copy(h.facing);
    mira.normalize();
    return {
      arena: this.arena,
      hero: h,
      s: this.s,
      now: this.time.now,
      mira,
      pontoMirado: (alcance) => {
        const d = Math.min(alcance, Phaser.Math.Distance.Between(h.x, h.y, ponto.x, ponto.y) || alcance);
        return new Phaser.Math.Vector2(h.x + mira.x * d, h.y + mira.y * d);
      },
      dano: (base, tipo, alvo, source) => this.rollDamage(base, tipo, alvo, source),
      addTempMod: (stat, valor, ms) => this.tempMods.push({ stat, valor, ate: this.time.now + ms }),
      dash: (dir, distancia, ms) => this.doDash(dir, distancia, ms),
    };
  }

  private autoAimTarget(): Phaser.Math.Vector2 | null {
    let melhor: Enemy | null = null;
    let dist = 180;
    for (const e of this.arena.ativos()) {
      const d = Phaser.Math.Distance.Between(this.hero.x, this.hero.y, e.x, e.y);
      if (d < dist) {
        dist = d;
        melhor = e;
      }
    }
    return melhor ? new Phaser.Math.Vector2(melhor.x, melhor.y) : null;
  }

  private attack(pontoMouse: Phaser.Math.Vector2 | null): void {
    const now = this.time.now;
    if (now < this.attackReadyAt || this.emTransicao || this.hero.carregandoDesde !== null) return;
    this.attackReadyAt = now + (this.hero.def.ataque.cadencia * 1000) / this.s.synergies.attackSpeedMultiplier(now, this.hero.def.id);
    this.miraMouse = pontoMouse;
    const c = this.ctx(pontoMouse);
    if (!this.hero.bloqueando(now)) this.hero.facing.copy(c.mira);
    bus.emit('player:swing', { heroId: this.hero.def.id });
    KITS[this.hero.def.id].ataque(c);
    bus.emit('player:attack', { heroId: this.hero.def.id, comboStep: this.hero.combo });
    this.hero.playAction('attack');
  }

  private skill(pontoMouse: Phaser.Math.Vector2 | null): void {
    const now = this.time.now;
    if (this.emTransicao) return;
    const id = this.hero.def.id;
    const dados = this.s.run.heroes[id];
    if (now < dados.habilidadeProntaEm) {
      if (now - this.avisoRecargaEm > 600) {
        this.avisoRecargaEm = now;
        this.arena.floatText(this.hero.x, this.hero.y - HERO_CALLOUT_OFFSET_Y, `recarga ${((dados.habilidadeProntaEm - now) / 1000).toFixed(1)}s`, INK.apagado);
      }
      return;
    }
    this.miraMouse = pontoMouse;
    const reinforced = this.s.synergies.beginSkill(now, id);
    if (!KITS[id].habilidade(this.ctx(pontoMouse))) {
      this.s.synergies.refundSkill(reinforced);
      return;
    }
    dados.habilidadeProntaEm = now + this.hero.def.habilidade.cdS * 1000;
    bus.emit('player:skill', { heroId: id });
    this.hero.playAction('skill');
    this.arena.floatText(this.hero.x, this.hero.y - HERO_CALLOUT_OFFSET_Y, this.hero.def.habilidade.nome, INK.azul, 8);
  }

  private onSynergy(id: string, level: SynergyLevel): void {
    if (!this.scene.isActive()) return;
    const synergy = this.s.synergies.definition(id);
    if (!synergy) return;
    const floatText = (x: number, y: number, text: string, color: string, size: number) => this.arena.floatText(x, y, text, color, size);
    showSynergyFeedback(this, floatText, this.hero, synergy, save.data.opcoes.reduzirFlashes);
    playSynergyChime(this.sound, level, save.data.opcoes.volume.sfx);
  }

  private rollDamage(base: number, tipo: 'melee' | 'projetil' | 'habilidade', alvo?: Enemy, source: DamageSource = {}): { dano: number; crit: boolean } {
    const { buffs } = this.s;
    const q = { alvo: alvo ? { ref: alvo, controlado: alvo.controlado(this.time.now) } : undefined, real: true };
    const critBase = this.hero.def.id === 'duda' ? 0.15 : BALANCE.critico.base;
    let crit = Math.random() < critBase + buffs.add('critChance', q);
    if (this.hero.criticoGarantido && tipo !== 'habilidade') {
      crit = true;
      this.hero.criticoGarantido = false; // Emboscada: só o próximo ataque
    }
    const porTipo = tipo === 'melee' ? buffs.mul('danoMelee') : tipo === 'projetil' ? buffs.mul('danoProjetil') : 1;
    const virada = this.virada ? 1 + BALANCE.salas.viradaBonus : 1;
    const dano = Math.round(base * buffs.mul('dano', q) * porTipo * this.tempMult('dano') * virada * this.synergyDamageMultiplier(tipo, alvo, source, crit));
    return { dano, crit };
  }

  private synergyDamageMultiplier(tipo: 'melee' | 'projetil' | 'habilidade', target: Enemy | undefined, source: DamageSource, crit: boolean): number {
    const now = this.time.now;
    const synergies = this.s.synergies;
    const critMultiplier = crit ? BALANCE.critico.mult + critMultiplierBonus(synergies, this.hero.def.id, target, now) : 1;
    const isProjectile = source.projectile === true || tipo === 'projetil';
    const projectileMultiplier = isProjectile ? projectileDamageMultiplier(synergies, target, now) : 1;
    const skillMultiplier = tipo === 'habilidade' ? synergies.skillDamageMultiplier(now, this.hero.def.id) : 1;
    return critMultiplier * projectileMultiplier * skillMultiplier * partyDamageMultiplier(synergies, now);
  }

  private tempMult(stat: TempMod['stat']): number {
    return 1 + this.tempMods.filter((m) => m.stat === stat).reduce((s, m) => s + m.valor, 0);
  }

  private dash(): void {
    const now = this.time.now;
    if (now < this.dashReadyAt || this.emTransicao) return;
    const { distancia, duracaoMs, cdMs } = BALANCE.dash;
    this.dashReadyAt = now + cdMs * this.s.buffs.mul('cdDash');
    this.doDash(this.hero.facing.clone(), distancia, duracaoMs);
  }

  private doDash(dir: Phaser.Math.Vector2, distancia: number, ms: number): void {
    const now = this.time.now;
    const d = dir.clone().normalize();
    const vel = distancia / (ms / 1000);
    this.hero.setVelocity(d.x * vel, d.y * vel);
    this.dashingUntil = now + ms;
    this.hero.playAction('dash');
    bus.emit('player:dash');
    this.invulUntil = Math.max(this.invulUntil, now + Math.max(ms, BALANCE.dash.invulMs));
    this.s.party.bloquear('dash');
    this.time.delayedCall(ms, () => this.s.party.desbloquear('dash'));
    this.hero.setAlpha(0.5);
    this.time.delayedCall(ms, () => this.hero.setAlpha(1));
  }

  // ------------------------------------------------------------------ chefe

  private makeBossBar(nome: string, marcas: number[]): void {
    const w = 240;
    const x0 = GAME_WIDTH / 2 - w / 2;
    const bg = this.add.rectangle(x0, 34, w, 5, 0x000000, 0.7).setOrigin(0, 0.5).setStrokeStyle(1, COLORS.giz);
    const fill = this.add.rectangle(x0, 34, w, 5, COLORS.perigo).setOrigin(0, 0.5).setName('fill');
    const tracos = marcas.map((f) => this.add.rectangle(x0 + w * f, 34, 1, 7, COLORS.giz));
    const label = chalkText(this, GAME_WIDTH / 2, 24, nome, { size: 8, align: 'center', color: INK.perigo }).setOrigin(0.5);
    this.bossBar = this.add.container(0, 0, [bg, fill, ...tracos, label]).setDepth(60);
  }

  private requestHitStop(ms: number): void {
    if (this.emTransicao) return;
    this.hitStop.request(ms);
  }

  private updateBossBar(): void {
    if (!this.boss || !this.bossBar) return;
    const fill = this.bossBar.getByName('fill') as Phaser.GameObjects.Rectangle;
    fill.width = 240 * bossHealthFraction(this.boss.hp, this.boss.hpMax);
    fill.setFillStyle(this.boss.invulneravel ? 0x808080 : COLORS.perigo);
  }

  // ------------------------------------------------------------------ party (Right Shift)

  private onSwapIn(heroId: Parameters<typeof hero>[0], perfect: boolean, forced: boolean): void {
    if (!this.scene.isActive()) return;
    const now = this.time.now;
    this.fx.poof(this.hero.x, this.hero.y);
    this.hero.setDef(hero(heroId));
    this.hero.playAction('entry');
    this.flashHero(0xffffff, BALANCE.partySwap.animMs);
    this.invulUntil = Math.max(this.invulUntil, now + BALANCE.partySwap.invulMs);

    if (forced) {
      // GDD 3.3.1 — morte do herói ativo: câmera lenta 0,6 s + 1 s de invulnerabilidade.
      this.invulUntil = Math.max(this.invulUntil, now + BALANCE.partySwap.morteInvulMs);
      this.physics.world.timeScale = 1 / BALANCE.partySwap.morteTimeScale;
      this.time.delayedCall(BALANCE.partySwap.morteSlowMoMs, () => (this.physics.world.timeScale = 1));
    }
    if (perfect) {
      this.shake(80, 2 / GAME_WIDTH);
      this.fx.perfectSwapRing(this.hero.x, this.hero.y);
      if (save.data.opcoes.hitStop) this.requestHitStop(BALANCE.partySwap.trocaPerfeitaHitStopMs);
    }
  }

  /** Habilidade de Entrada do aluno que entrou (GDD 5.2); Troca Perfeita = +50% de efeito. */
  private onEntry(perfect: boolean): void {
    if (!this.scene.isActive()) return;
    const mult = perfect ? 1 + BALANCE.partySwap.trocaPerfeitaBonus : 1;
    this.arena.floatText(this.hero.x, this.hero.y - HERO_CALLOUT_OFFSET_Y, this.hero.def.entrada.nome, perfect ? INK.dourado : INK.giz, 8);
    KITS[this.hero.def.id].entrada(this.ctx(null), mult);
  }

  private onWipe(): void {
    const { run, giz, time } = this.s;
    if (giz.cheio && !run.sinalUsado) {
      // GDD 3.2.5 — Salvo pelo Sinal (1× por run; funciona também no chefe).
      run.sinalUsado = true;
      giz.consume();
      if (time.send('salvoPeloSinal', this.time.now)) {
        bus.emit('time:emergencyShift');
        this.goToPresent('sinal');
      }
      return;
    }
    time.send('partyCaiu', this.time.now);
    this.scene.start(SCENE_KEYS.runEnd, { vitoria: false });
  }

  // ------------------------------------------------------------------ tempo (Left Shift)

  private tryTimeShift(): void {
    const ok = this.s.time.requestLeftShift({ giz: this.s.run.giz, now: this.time.now, menuAberto: this.pausado });
    if (!ok) return; // a HUD mostra o motivo (time:shiftDenied)
    this.s.giz.consume();
    this.s.run.visitasNoCapitulo++;
    this.goToPresent('voluntario');
  }

  /** Transição de saída (GDD 3.2.3): freio → dessaturação → lousa. */
  private goToPresent(motivo: PresentMotivo): void {
    this.hitStop.release();
    this.emTransicao = true;
    this.s.party.bloquear('transicao');
    this.hero.carregandoDesde = null;
    bus.emit('time:freezeStart');
    this.physics.pause();
    this.hero.setVelocity(0, 0);
    this.scene.sleep(SCENE_KEYS.hud);

    const reduzir = save.data.opcoes.reduzirFlashes;
    const ms = reduzir ? BALANCE.timeShift.reduzirFlashesMs : BALANCE.timeShift.saidaMs;
    if (!reduzir) this.tweenZoom(1.08, ms / 2);
    this.transitionFx.play({ direction: 'exit', durationMs: ms, reduceFlashes: reduzir, hueStartDegrees: 0 });

    this.time.delayedCall(ms, () => {
      this.s.time.send('congelamentoConcluido');
      bus.emit('time:presentEnter', { motivo });
      this.scene.launch(SCENE_KEYS.classroom, { motivo });
      this.scene.bringToTop(SCENE_KEYS.classroom);
      this.transitionFx.finish();
      this.scene.pause();
    });
  }

  private startChapter(): void {
    if (!this.scene.isActive()) return;
    this.beginReturn();
    this.finishReturn();
  }

  private playReturn(): void {
    const eraFlipped = this.beginReturn();
    const reduzir = save.data.opcoes.reduzirFlashes;
    const ms = reduzir ? BALANCE.timeShift.reduzirFlashesMs : BALANCE.timeShift.retornoMs;
    this.tweenZoom(1, ms);
    const hueStartDegrees = returnHueStartDegrees(this.era, eraFlipped);
    this.transitionFx.play({ direction: 'return', durationMs: ms, reduceFlashes: reduzir, hueStartDegrees });
    this.time.delayedCall(ms, () => this.finishReturn());
  }

  private beginReturn(): boolean {
    const { run } = this.s;
    this.emTransicao = true;
    this.s.party.bloquear('transicao');
    bus.emit('time:returnStart');
    const eraFlipped = this.voltandoDoPresente && run.capitulo === 3 && run.era !== null;
    if (eraFlipped) this.setEra(this.era === 'PASSADO' ? 'FUTURO' : 'PASSADO');
    this.voltandoDoPresente = false;
    this.room?.paint(this.era);
    this.hero.setEra(this.era);
    this.hero.setDef(hero(activeHeroId(run)));
    if (this.scene.isSleeping(SCENE_KEYS.hud)) this.scene.wake(SCENE_KEYS.hud);
    return eraFlipped;
  }

  private finishReturn(): void {
    const now = this.time.now;
    this.physics.resume();
    this.emTransicao = false;
    this.s.party.desbloquear('transicao');
    this.s.time.send('retornoConcluido', now);
    this.invulUntil = now + BALANCE.timeShift.invulRetornoMs;
    for (const e of this.arena.ativos()) e.atordoadoAte = Math.max(e.atordoadoAte, now + BALANCE.timeShift.atordoamentoInimigosMs);
    bus.emit('time:returnEnd');
    if (!this.node) this.openMap();
  }

  // ------------------------------------------------------------------ buffs e Morais no mundo

  private buffContexto(): BuffContexto {
    const now = this.time.now;
    const h = this.s.run.heroes[this.s.party.activeId];
    return {
      now,
      hpFrac: h.hp / h.hpMax,
      vivos: this.s.party.aliveCount(),
      parado: this.idleEmitido,
      msNoEncontro: now - this.encontroInicio,
    };
  }

  /** Efeitos de buff que precisam do mundo (GDD 7.2 / 7.3). */
  private buffWorld(): BuffWorld {
    const { party, run, buffs } = this.s;
    return {
      shield: (pontos) => {
        this.hero.escudo += pontos;
        this.arena.floatText(this.hero.x, this.hero.y - HERO_CALLOUT_OFFSET_Y, `+${pontos} escudo`, INK.azul);
      },
      regenActive: (fracao, ms) => {
        const tiques = Math.max(1, Math.round(ms / 500));
        const id = party.activeId;
        const porTique = Math.max(1, Math.round((run.heroes[id].hpMax * fracao) / tiques));
        this.time.addEvent({ delay: 500, repeat: tiques - 1, callback: () => party.heal(id, porTique) });
      },
      explosion: (x, y, raio, dano) =>
        this.arena.explode(x, y, raio, dano, { feriHeroi: false, feriInimigos: true, doJogador: true, semGatilho: true, cor: COLORS.dourado }),
      reflect: (atacante, dano) => {
        if (atacante instanceof Enemy && atacante.active) this.arena.damageEnemy(atacante, dano, { doJogador: true, semGatilho: true });
      },
      spawnTurret: (ms, dano, intervaloMs) =>
        this.arena.addTurret(this.hero.x + this.hero.facing.x * 12, this.hero.y + this.hero.facing.y * 12, ms, Math.round(dano * buffs.mul('dano')), intervaloMs),
      spawnDecoy: (ms) => this.arena.setDecoy(this.hero.x, this.hero.y, ms),
      revive: (heroId, fracao, atrasoMs) => {
        this.time.delayedCall(atrasoMs, () => {
          const h = run.heroes[heroId];
          if (h.hp > 0 || !run.party.includes(heroId)) return;
          h.hp = Math.max(1, Math.round(h.hpMax * fracao));
          this.say(`Segunda Chance: ${hero(heroId).nome} voltou!`, INK.dourado);
        });
      },
      rewind: (segundos) => this.rewind(segundos),
      announceMoral: (nome) => this.anunciarMoral(nome),
    };
  }

  /** Coisas que dependem do relógio: parado ≥ 1 s (M02), regeneração em espera (B17), histórico (B15). */
  private updateBuffsPorTempo(now: number): void {
    if (!this.idleEmitido && now - this.paradoDesde >= 1000) {
      this.idleEmitido = true;
      bus.emit('player:idle1s');
    }
    const regen = this.s.buffs.add('regenEspera');
    if (regen > 0 && now >= this.proximaRegenEspera) {
      this.proximaRegenEspera = now + 1000;
      for (const id of this.s.run.party) {
        if (id === this.s.party.activeId) continue;
        this.s.party.heal(id, Math.max(1, Math.round(this.s.run.heroes[id].hpMax * regen)));
      }
    }
    const ultimo = this.historico[this.historico.length - 1];
    if (!ultimo || now - ultimo.t >= 100) {
      const id = this.s.party.activeId;
      this.historico.push({ t: now, x: this.hero.x, y: this.hero.y, heroId: id, hp: this.s.run.heroes[id].hp });
      while (this.historico.length > 0 && now - this.historico[0].t > 3500) this.historico.shift();
    }
  }

  /** B15 Déjà Vu: volta `segundos` no tempo (posição e HP do aluno em campo). */
  private rewind(segundos: number): boolean {
    const now = this.time.now;
    const alvoT = now - segundos * 1000;
    const ponto = this.historico.find((h) => h.t >= alvoT) ?? this.historico[0];
    if (!ponto || now - ponto.t < 500) return false;
    const id = this.s.party.activeId;
    const h = this.s.run.heroes[id];
    h.hp = Math.max(1, ponto.heroId === id ? ponto.hp : Math.round(h.hpMax * 0.3));
    this.hero.setPosition(ponto.x, ponto.y);
    this.invulUntil = now + 1000;
    this.historico = [];
    this.flashHero(0x9fdcff, 250);
    this.flashScreen(200, 120, 160, 255);
    this.say('Déjà Vu! (3 segundos atrás…)', INK.azul);
    return true;
  }

  /** X06 Emboscada: inimigos extras surgem às costas do aluno na 1ª onda (fumaça verde). */
  private emboscada(mult: SpawnPlan['mult']): void {
    const n = this.s.buffs.enemyMods().emboscada;
    if (n <= 0 || this.node?.tipo === 'chefe') return;
    const b = this.physics.world.bounds;
    for (let k = 0; k < n; k++) {
      const atras = this.hero.facing.clone().scale(-48).rotate((k - (n - 1) / 2) * 0.6);
      const x = Phaser.Math.Clamp(this.hero.x + atras.x, b.x + 8, b.right - 8);
      const y = Phaser.Math.Clamp(this.hero.y + atras.y, b.y + 8, b.bottom - 8);
      if (!this.arena.areaFx.burst('smoke', { x, y, radius: AMBUSH_SMOKE_RADIUS, depth: AMBUSH_SMOKE_DEPTH })) {
        const fumaca = this.add.circle(x, y, 12, 0x4fb06d, 0.5).setDepth(AMBUSH_SMOKE_DEPTH);
        this.tweens.add({ targets: fumaca, scale: 2, alpha: 0, duration: 500, onComplete: () => fumaca.destroy() });
      }
      this.arena.spawnEnemy(enemy('E01'), x, y, mult).atordoar(400, this.time.now);
    }
    this.say('Emboscada!', INK.perigo);
  }

  /** GDD 3.1 Q3, camada 4: balão de giz "MORAL DA HISTÓRIA" + "Ahhh!" da turma. */
  private anunciarMoral(nome: string): void {
    const caixa = this.add.container(GAME_WIDTH / 2, 92).setDepth(90);
    const texto = chalkText(this, 0, 0, `MORAL DA HISTÓRIA:\n"${nome}"`, { size: 9, color: INK.dourado, align: 'center' }).setOrigin(0.5);
    const fundo = this.add.rectangle(0, 0, texto.width + 16, texto.height + 10, 0x16241d, 0.92).setStrokeStyle(1, COLORS.dourado);
    const turma = chalkText(this, 0, texto.height / 2 + 10, 'Turma: "Ahhh!"', { size: 7, color: INK.apagado, align: 'center' }).setOrigin(0.5);
    caixa.add([fundo, texto, turma]);
    caixa.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: caixa, scale: 1, alpha: 1, duration: 200, ease: 'Back.easeOut' });
    this.tweens.add({ targets: caixa, alpha: 0, delay: 2600, duration: 400, onComplete: () => caixa.destroy() });
  }

  // ------------------------------------------------------------------ util

  private get era(): Era {
    return this.s.run.era ?? 'PASSADO';
  }

  private togglePause(): void {
    if (this.emTransicao) return;
    this.hitStop.release();
    this.pausado = !this.pausado;
    if (this.pausado) this.showPause();
    else this.hidePause();
    if (this.pausado) {
      this.physics.pause();
      this.time.paused = true;
      this.tweens.pauseAll();
    } else {
      this.physics.resume();
      this.time.paused = false;
      this.tweens.resumeAll();
    }
  }

  private showPause(): void {
    this.scene.bringToTop();
    this.pauseOverlay.show(this.pauseInfo());
  }

  private hidePause(): void {
    this.pauseOverlay.hide();
    if (this.scene.isActive(SCENE_KEYS.hud)) this.scene.bringToTop(SCENE_KEYS.hud);
  }

  private pauseInfo(): string {
    const { run } = this.s;
    const era = run.era === 'FUTURO' ? 'Neo-Aurora' : 'Aurora';
    return `Cap. ${run.capitulo} · ${era} · ◷ ${relogio(run.capitulo, run.camada)}`;
  }

  private voltarAoTitulo(): void {
    if (this.pausado) this.togglePause(); // solta física, relógio e tweens antes de sair
    returnToTitle(this);
  }

  /** Tremor de câmera respeitando a opção de acessibilidade. */
  private shake(ms: number, intensidade: number): void {
    if (save.data.opcoes.tremorTela) this.cameras.main.shake(ms, intensidade);
  }

  private flashHero(color: number, ms: number): void {
    if (save.data.opcoes.reduzirFlashes) return;
    this.hero.flash(color, ms);
  }

  private flashScreen(ms: number, red: number, green: number, blue: number): void {
    if (save.data.opcoes.reduzirFlashes) return;
    this.cameras.main.flash(ms, red, green, blue);
  }

  /** Zoom de efeito relativo ao zoom-base da tela (que muda com a resolução escolhida). */
  private tweenZoom(fator: number, ms: number): void {
    const cam = this.cameras.main;
    this.tweens.killTweensOf(this.zoomFx);
    this.tweens.add({
      targets: this.zoomFx,
      f: fator,
      duration: ms,
      ease: 'Quad.easeOut',
      onUpdate: () => cam.setZoom(baseZoom() * this.zoomFx.f),
      onComplete: () => cam.setZoom(baseZoom() * this.zoomFx.f),
    });
  }

  /** Fala/aviso no topo da sala. */
  private say(texto: string, cor: string = INK.giz): void {
    const t = chalkText(this, GAME_WIDTH / 2, 52, texto, { size: 8, color: cor, align: 'center', wrap: GAME_WIDTH - 60 }).setOrigin(0.5).setDepth(50);
    this.tweens.add({ targets: t, y: 44, alpha: 0, delay: 1400, duration: 600, onComplete: () => t.destroy() });
  }

  private resetLocalState(): void {
    this.zoomFx = { f: 1 };
    this.attackReadyAt = this.dashReadyAt = this.dashingUntil = this.invulUntil = this.avisoRecargaEm = 0;
    this.salaAtiva = this.salaComDano = this.pausado = this.emTransicao = this.saindo = this.virada = false;
    this.voltandoDoPresente = false;
    this.room = undefined;
    this.node = undefined;
    this.plan = undefined;
    this.boss = undefined;
    this.bossBar = undefined;
    this.moldura = undefined;
    this.tempMods = [];
    this.miraMouse = null;
    this.paradoDesde = this.encontroInicio = this.proximaRegenEspera = 0;
    this.idleEmitido = false;
    this.historico = [];
    this.onda = 0;
  }
}
