import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, type Era } from '@/config/constants';
import type { RoomTemplate } from '@/data/types';
import { chalkText } from '@/ui/text';
import { arenaMood } from '@/core/arenaMood';
import { textSalt } from '@/core/cellHash';
import { ARENA_THEMES, themeForEra, type ArenaTheme } from '@/core/arenaTheme';
import { depthForFeet } from '@/core/depthSort';
import { save } from '@/core/services';
import { canPaintArena, paintArena, type PaintedArena } from '@/systems/ArenaPainter';
import { BACK_WALL_RISE } from '@/core/arenaTiles';
import type { ArenaBox } from '@/core/hudLayout';

export const TILE = 16;
export const ROOM_COLS = 30;
export const ROOM_ROWS = 17;
export const ARENA_BOX: ArenaBox = { left: 0, top: -BACK_WALL_RISE * TILE, right: ROOM_COLS * TILE, bottom: ROOM_ROWS * TILE };
const PORTA_LINHA = 8;
const LOW_OBSTACLE_DEPTH = -5;

/** Paleta provisória por era (obstáculo baixo, alto, chão, parede, porta). */
const PELE: Record<Era, { baixo: number; alto: number; chao: number; parede: number }> = {
  PASSADO: { baixo: 0x8a6a3a, alto: 0x5a4a3a, chao: COLORS.passadoChao, parede: COLORS.passado },
  FUTURO: { baixo: 0x3a5a7a, alto: 0x7a2a6a, chao: COLORS.futuroChao, parede: COLORS.futuro },
};

export interface BuiltRoom {
  template: RoomTemplate;
  /** Posição de entrada do grupo (px). */
  entrada: Phaser.Math.Vector2;
  /** Pontos de spawn (px). */
  spawns: Phaser.Math.Vector2[];
  /** Zona da porta de saída; só "ativa" com as portas abertas. */
  saida: Phaser.GameObjects.Zone;
  portasAbertas: boolean;
  setPortas(abertas: boolean): void;
  paint(era: Era): void;
  destroy(): void;
}

export interface RoomActors {
  hero: Phaser.GameObjects.GameObject;
  enemies: Phaser.Physics.Arcade.Group;
  playerShots: Phaser.Physics.Arcade.Group;
  enemyShots: Phaser.Physics.Arcade.Group;
  /** Projétil do jogador bateu num obstáculo alto (frascos estouram aqui). */
  onPlayerShotBlocked: (p: Phaser.Physics.Arcade.Image) => void;
}

export function buildRoom(scene: Phaser.Scene, template: RoomTemplate, era: Era, actors: RoomActors, depth = 0): BuiltRoom {
  const objetos: Phaser.GameObjects.GameObject[] = [];
  const moldura = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0).setDepth(-11);
  const chao = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH - TILE * 2, ROOM_ROWS * TILE - TILE * 2, 0).setDepth(-10);
  objetos.push(moldura, chao);

  const baixos = scene.physics.add.staticGroup();
  const altos = scene.physics.add.staticGroup();
  const rects: { r: Phaser.GameObjects.Rectangle; tipo: 'baixo' | 'alto' }[] = [];
  for (const o of template.obstaculos) {
    const r = scene.add.rectangle((o.x + o.w / 2) * TILE, (o.y + o.h / 2) * TILE, o.w * TILE, o.h * TILE, 0).setDepth(o.tipo === 'alto' ? depthForFeet((o.y + o.h) * TILE) : LOW_OBSTACLE_DEPTH);
    (o.tipo === 'alto' ? altos : baixos).add(r);
    rects.push({ r, tipo: o.tipo });
    objetos.push(r);
  }

  const colliders = [
    scene.physics.add.collider(actors.hero, baixos),
    scene.physics.add.collider(actors.hero, altos),
    scene.physics.add.collider(actors.enemies, baixos),
    scene.physics.add.collider(actors.enemies, altos),
    // Obstáculo baixo não bloqueia projéteis; alto bloqueia (GDD 9.5).
    scene.physics.add.collider(actors.playerShots, altos, (p) => actors.onPlayerShotBlocked(p as Phaser.Physics.Arcade.Image)),
    scene.physics.add.collider(actors.enemyShots, altos, (p) => (p as Phaser.GameObjects.GameObject).destroy()),
  ];

  const yPorta = (PORTA_LINHA + 0.5) * TILE;
  const paintTheme = (theme: ArenaTheme): PaintedArena | null =>
    canPaintArena(scene, theme)
      ? paintArena(scene, {
          tile: TILE,
          cols: ROOM_COLS,
          rows: ROOM_ROWS,
          doorY: yPorta,
          obstacles: template.obstaculos,
          salt: textSalt(template.id),
          steadyLight: save.data.opcoes.reduzirFlashes,
          mood: arenaMood(depth),
          theme,
        })
      : null;
  const arenas = new Map<ArenaTheme, PaintedArena | null>();
  const paintedArenas = (): PaintedArena[] => [...arenas.values()].filter((a): a is PaintedArena => a !== null);
  const arenaFor = (theme: ArenaTheme, exitOpen: boolean): PaintedArena | null => {
    if (!arenas.has(theme)) {
      const painted = paintTheme(theme);
      painted?.setExitOpen(exitOpen);
      arenas.set(theme, painted);
    }
    return arenas.get(theme) ?? null;
  };
  const portaEntrada = scene.add.rectangle(TILE / 2, yPorta, TILE, TILE * 2, 0x000000).setDepth(-4);
  const portaSaida = scene.add.rectangle(GAME_WIDTH - TILE / 2, yPorta, TILE, TILE * 2, 0x000000).setDepth(-4);
  const seta = chalkText(scene, GAME_WIDTH - TILE * 2.2, yPorta, '►', { size: 12, color: '#f2c14e' })
    .setOrigin(0.5)
    .setDepth(20);
  const setaNudge = scene.tweens.add({ targets: seta, x: '+=4', duration: 400, yoyo: true, repeat: -1 });
  objetos.push(portaEntrada, portaSaida, seta);

  // A zona invade 1 tile do chão, porque o corpo do herói não sai dos limites do mundo.
  const saida = scene.add.zone(GAME_WIDTH - TILE * 1.5, yPorta, TILE, TILE * 2);
  scene.physics.add.existing(saida, true);
  objetos.push(saida);

  const room: BuiltRoom = {
    template,
    entrada: new Phaser.Math.Vector2(TILE * 2.5, yPorta),
    spawns: template.spawns.map(([x, y]) => new Phaser.Math.Vector2((x + 0.5) * TILE, (y + 0.5) * TILE)),
    saida,
    portasAbertas: false,
    setPortas(abertas) {
      room.portasAbertas = abertas;
      portaSaida.setFillStyle(abertas ? COLORS.dourado : 0x2a1a10);
      for (const a of paintedArenas()) a.setExitOpen(abertas);
      seta.setVisible(abertas);
    },
    paint(e) {
      const arena = arenaFor(themeForEra(e), room.portasAbertas);
      const tiled = arena !== null;
      for (const a of paintedArenas()) a.setVisible(a === arena);
      chao.setVisible(!tiled);
      moldura.setVisible(!tiled);
      portaEntrada.setVisible(!tiled);
      portaSaida.setVisible(!tiled);
      if (tiled) {
        scene.cameras.main.setBackgroundColor(ARENA_THEMES[themeForEra(e)].backdropColor);
        for (const { r } of rects) r.setFillStyle(0, 0).setStrokeStyle();
        return;
      }
      const p = PELE[e];
      chao.setFillStyle(p.chao);
      moldura.setFillStyle(p.parede);
      scene.cameras.main.setBackgroundColor(ARENA_THEMES.passado.backdropColor);
      for (const { r, tipo } of rects) r.setFillStyle(tipo === 'alto' ? p.alto : p.baixo).setStrokeStyle(1, 0x000000, 0.6);
    },
    destroy() {
      setaNudge.remove();
      for (const c of colliders) c.destroy();
      baixos.destroy(true);
      altos.destroy(true);
      for (const o of objetos) o.destroy();
      for (const a of paintedArenas()) a.destroy();
    },
  };
  room.paint(era);
  room.setPortas(false);
  return room;
}
