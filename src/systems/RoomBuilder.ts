import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, type Era } from '@/config/constants';
import type { RoomTemplate } from '@/data/types';
import { depthForBaseY, shade } from '@/core/depthSort';
import { chalkText } from '@/ui/text';
import { ARENA_BACKGROUND, canPaintArena, paintArena, type PaintedArena } from '@/systems/ArenaPainter';

export const TILE = 16;
export const ROOM_COLS = 30;
export const ROOM_ROWS = 17;
const PORTA_LINHA = 8;
const LOW_OBSTACLE_DEPTH = -5;
const WALL_FACE_DEPTH = -9;
const TOP_FACE_LIGHT = 1.35;
const WALL_FACE_DARK = 0.6;
const LOW_EDGE_DARK = 0.55;
const LOW_EDGE_PX = 3;
const FLOOR_SHADOW_PX = 4;
const FLOOR_SHADOW_ALPHA = 0.35;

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

export function buildRoom(scene: Phaser.Scene, template: RoomTemplate, era: Era, actors: RoomActors): BuiltRoom {
  const objetos: Phaser.GameObjects.GameObject[] = [];
  const moldura = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0).setDepth(-11);
  const chao = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH - TILE * 2, ROOM_ROWS * TILE - TILE * 2, 0).setDepth(-10);
  objetos.push(moldura, chao);

  const baixos = scene.physics.add.staticGroup();
  const altos = scene.physics.add.staticGroup();
  const rects: { r: Phaser.GameObjects.Rectangle; relief: Phaser.GameObjects.Rectangle; tipo: 'baixo' | 'alto' }[] = [];
  for (const o of template.obstaculos) {
    const standing = o.tipo === 'alto';
    const depth = standing ? depthForBaseY((o.y + o.h) * TILE) : LOW_OBSTACLE_DEPTH;
    const r = scene.add.rectangle((o.x + o.w / 2) * TILE, (o.y + o.h / 2) * TILE, o.w * TILE, o.h * TILE, 0).setDepth(depth);
    const relief = standing
      ? scene.add.rectangle(o.x * TILE, o.y * TILE, o.w * TILE, Math.min(TILE, (o.h * TILE) / 2), 0).setOrigin(0).setDepth(depth)
      : scene.add.rectangle(o.x * TILE, (o.y + o.h) * TILE - LOW_EDGE_PX, o.w * TILE, LOW_EDGE_PX, 0).setOrigin(0).setDepth(depth);
    (standing ? altos : baixos).add(r);
    rects.push({ r, relief, tipo: o.tipo });
    objetos.push(r, relief);
  }
  const wallFace = scene.add.rectangle(TILE, 0, (ROOM_COLS - 2) * TILE, TILE, 0).setOrigin(0).setDepth(WALL_FACE_DEPTH);
  const floorShadow = scene.add
    .rectangle(TILE, TILE, (ROOM_COLS - 2) * TILE, FLOOR_SHADOW_PX, 0x000000, FLOOR_SHADOW_ALPHA)
    .setOrigin(0)
    .setDepth(WALL_FACE_DEPTH);
  objetos.push(wallFace, floorShadow);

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
  const arena: PaintedArena | null = canPaintArena(scene)
    ? paintArena(scene, { tile: TILE, cols: ROOM_COLS, rows: ROOM_ROWS, doorY: yPorta, obstacles: template.obstaculos })
    : null;
  const portaEntrada = scene.add.rectangle(TILE / 2, yPorta, TILE, TILE * 2, 0x000000).setDepth(-4);
  const portaSaida = scene.add.rectangle(GAME_WIDTH - TILE / 2, yPorta, TILE, TILE * 2, 0x000000).setDepth(-4);
  const seta = chalkText(scene, GAME_WIDTH - TILE * 2.2, yPorta, '►', { size: 12, color: '#f2c14e' })
    .setOrigin(0.5)
    .setDepth(20);
  scene.tweens.add({ targets: seta, x: '+=4', duration: 400, yoyo: true, repeat: -1 });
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
      arena?.setExitOpen(abertas);
      seta.setVisible(abertas);
    },
    paint(e) {
      const tiled = arena !== null && e === 'PASSADO';
      arena?.setVisible(tiled);
      chao.setVisible(!tiled);
      moldura.setVisible(!tiled);
      portaEntrada.setVisible(!tiled);
      portaSaida.setVisible(!tiled);
      wallFace.setVisible(!tiled);
      floorShadow.setVisible(!tiled);
      for (const { relief } of rects) relief.setVisible(!tiled);
      scene.cameras.main.setBackgroundColor(ARENA_BACKGROUND);
      if (tiled) {
        for (const { r } of rects) r.setFillStyle(0, 0).setStrokeStyle();
        return;
      }
      const p = PELE[e];
      chao.setFillStyle(p.chao);
      moldura.setFillStyle(p.parede);
      wallFace.setFillStyle(shade(p.parede, WALL_FACE_DARK));
      for (const { r, relief, tipo } of rects) {
        const color = tipo === 'alto' ? p.alto : p.baixo;
        r.setFillStyle(color).setStrokeStyle(1, 0x000000, 0.6);
        relief.setFillStyle(tipo === 'alto' ? shade(color, TOP_FACE_LIGHT) : shade(color, LOW_EDGE_DARK));
      }
    },
    destroy() {
      for (const c of colliders) c.destroy();
      baixos.destroy(true);
      altos.destroy(true);
      for (const o of objetos) o.destroy();
      arena?.destroy();
    },
  };
  room.paint(era);
  room.setPortas(false);
  return room;
}
