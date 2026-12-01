import { describe, expect, it } from 'vitest';
import {
  animKey,
  artScaleFor,
  availableActions,
  baseActionOrder,
  bossAnimPrefix,
  buildAnimTable,
  directionFromVector,
  enemyAnimPrefix,
  enemyArtId,
  groupFramesByName,
  groupFramesByTags,
  heroAnimPrefix,
  isLoopingAnimKey,
  resolveAnim,
} from '@/core/animations';

describe('animation keys', () => {
  it('builds prefixes and keys following aluno_<id>_<era>_<action>_<direction>', () => {
    expect(heroAnimPrefix('cida', 'PASSADO')).toBe('aluno_cida_passado');
    expect(enemyAnimPrefix('E01', 'FUTURO')).toBe('inimigo_e01_futuro');
    expect(animKey('aluno_cida_passado', 'walk', 'down')).toBe('aluno_cida_passado_walk_down');
    expect(animKey('aluno_cida_passado', 'death')).toBe('aluno_cida_passado_death');
  });

  it('points an enemy in another form to its own atlas', () => {
    expect(enemyAnimPrefix('EL2', 'PASSADO', 'fera')).toBe('inimigo_el2_passado_fera');
    expect(enemyAnimPrefix('EL2', 'PASSADO', undefined)).toBe('inimigo_el2_passado');
  });

  it('builds boss prefixes per phase following chefe_<id>_<phase>', () => {
    expect(bossAnimPrefix('B1', 0)).toBe('chefe_b1_f1');
    expect(bossAnimPrefix('B3', 3)).toBe('chefe_b3_f4');
  });

  it('loops base, held and boss state animations but not one-shot actions', () => {
    expect(isLoopingAnimKey('aluno_cida_passado_walk_side')).toBe(true);
    expect(isLoopingAnimKey('inimigo_e03_futuro_stunned')).toBe(true);
    expect(isLoopingAnimKey('aluno_kenji_futuro_skill_hold')).toBe(true);
    expect(isLoopingAnimKey('chefe_b1_f2_trono')).toBe(true);
    expect(isLoopingAnimKey('aluno_cida_passado_attack_side')).toBe(false);
    expect(isLoopingAnimKey('aluno_cida_passado_dash_down')).toBe(false);
    expect(isLoopingAnimKey('chefe_b1_f1_golpe')).toBe(false);
  });
});

describe('availableActions', () => {
  it('lists the actions of one prefix without directions', () => {
    const keys = [
      'aluno_kenji_passado_idle_down',
      'aluno_kenji_passado_idle_side',
      'aluno_kenji_passado_skill_hold',
      'aluno_kenji_passado_entry',
      'aluno_kenji_futuro_idle_down',
      'aluno_kenjiro_passado_idle_down',
    ];
    expect([...availableActions(keys, 'aluno_kenji_passado')].sort()).toEqual(['entry', 'idle', 'skill_hold']);
  });
});

describe('baseActionOrder', () => {
  it('prefers walk while moving and idle while standing', () => {
    const actions = new Set(['idle', 'walk', 'attack']);
    expect(baseActionOrder(actions, true)).toEqual(['walk', 'idle']);
    expect(baseActionOrder(actions, false)).toEqual(['idle', 'walk']);
  });

  it('falls back to another looping state when a boss phase has no idle', () => {
    expect(baseActionOrder(new Set(['trono', 'investida']), false)).toEqual(['trono']);
  });

  it('never uses stunned or skill_hold as the resting animation', () => {
    expect(baseActionOrder(new Set(['stunned', 'skill_hold', 'attack']), false)).toEqual([]);
  });

  it('keeps the fuse and spin holds out of the resting animation', () => {
    expect(baseActionOrder(new Set(['idle', 'fuse', 'spin']), false)).toEqual(['idle']);
  });

  it('loops the fuse and spin holds while they last', () => {
    expect(isLoopingAnimKey('inimigo_e06_passado_fuse_down')).toBe(true);
    expect(isLoopingAnimKey('inimigo_el1_futuro_spin_side')).toBe(true);
  });
});

describe('directionFromVector', () => {
  it('maps to three directions and marks left as a mirrored side', () => {
    expect(directionFromVector(1, 0)).toEqual({ direction: 'side', facingLeft: false });
    expect(directionFromVector(-1, 0.2)).toEqual({ direction: 'side', facingLeft: true });
    expect(directionFromVector(0, 1)).toEqual({ direction: 'down', facingLeft: false });
    expect(directionFromVector(0.3, -1)).toEqual({ direction: 'up', facingLeft: false });
    expect(directionFromVector(0, 0)).toEqual({ direction: 'down', facingLeft: false });
  });
});

describe('groupFramesByName', () => {
  it('groups by the _<n> suffix, sorts numerically and ignores the extension', () => {
    const table = groupFramesByName([
      'aluno_cida_passado_walk_down_10.png',
      'aluno_cida_passado_walk_down_2.png',
      'aluno_cida_passado_walk_down_0.png',
      'aluno_cida_passado_death_0',
      'no_number',
    ]);
    expect([...table.keys()].sort()).toEqual(['aluno_cida_passado_death', 'aluno_cida_passado_walk_down']);
    expect(table.get('aluno_cida_passado_walk_down')!.map((f) => f.frame)).toEqual([
      'aluno_cida_passado_walk_down_0.png',
      'aluno_cida_passado_walk_down_2.png',
      'aluno_cida_passado_walk_down_10.png',
    ]);
  });

  it('keeps the Aseprite frame duration when present', () => {
    const table = groupFramesByName(['a_idle_down_0', 'a_idle_down_1'], (f) => (f.endsWith('0') ? 150 : undefined));
    expect(table.get('a_idle_down')).toEqual([{ frame: 'a_idle_down_0', duration: 150 }, { frame: 'a_idle_down_1' }]);
  });
});

describe('groupFramesByTags', () => {
  const frames = ['cida 0.aseprite', 'cida 1.aseprite', 'cida 2.aseprite', 'cida 3.aseprite'];

  it('uses tag ranges and honours reverse and pingpong', () => {
    const table = groupFramesByTags(frames, [
      { name: 'Aluno_Cida_Passado_Idle_Down', from: 0, to: 1 },
      { name: 'aluno_cida_passado_attack_side', from: 1, to: 3, direction: 'reverse' },
      { name: 'aluno_cida_passado_walk_side', from: 0, to: 2, direction: 'pingpong' },
    ]);
    expect(table.get('aluno_cida_passado_idle_down')!.map((f) => f.frame)).toEqual(['cida 0.aseprite', 'cida 1.aseprite']);
    expect(table.get('aluno_cida_passado_attack_side')!.map((f) => f.frame)).toEqual(['cida 3.aseprite', 'cida 2.aseprite', 'cida 1.aseprite']);
    expect(table.get('aluno_cida_passado_walk_side')!.map((f) => f.frame)).toEqual([
      'cida 0.aseprite',
      'cida 1.aseprite',
      'cida 2.aseprite',
      'cida 1.aseprite',
    ]);
  });

  it('skips tags with out of range indices', () => {
    expect(groupFramesByTags(frames, [{ name: 'x', from: 2, to: 9 }]).size).toBe(0);
  });

  it('gives tags priority over frame names', () => {
    const table = buildAnimTable(['a_idle_down_0', 'a_idle_down_1'], [{ name: 'a_idle_down', from: 1, to: 1 }]);
    expect(table.get('a_idle_down')!.map((f) => f.frame)).toEqual(['a_idle_down_1']);
  });
});

describe('resolveAnim', () => {
  const prefix = 'aluno_cida_passado';
  const existing = (keys: string[]) => (key: string) => keys.includes(key);
  const threeDirections = [`${prefix}_walk_down`, `${prefix}_walk_up`, `${prefix}_walk_side`];

  it('picks the facing direction and mirrors only the side animation to the left', () => {
    expect(resolveAnim(existing(threeDirections), prefix, 'walk', 0, 1)).toEqual({ key: `${prefix}_walk_down`, flipX: false });
    expect(resolveAnim(existing(threeDirections), prefix, 'walk', 0, -1)).toEqual({ key: `${prefix}_walk_up`, flipX: false });
    expect(resolveAnim(existing(threeDirections), prefix, 'walk', 1, 0)).toEqual({ key: `${prefix}_walk_side`, flipX: false });
    expect(resolveAnim(existing(threeDirections), prefix, 'walk', -1, 0)).toEqual({ key: `${prefix}_walk_side`, flipX: true });
  });

  it('prefers dedicated left and right animations without mirroring', () => {
    const fourDirections = [...threeDirections, `${prefix}_walk_left`, `${prefix}_walk_right`];
    expect(resolveAnim(existing(fourDirections), prefix, 'walk', -1, 0)).toEqual({ key: `${prefix}_walk_left`, flipX: false });
    expect(resolveAnim(existing(fourDirections), prefix, 'walk', 1, 0)).toEqual({ key: `${prefix}_walk_right`, flipX: false });
  });

  it('mirrors the opposite side when only one of left or right exists', () => {
    expect(resolveAnim(existing([`${prefix}_walk_right`, `${prefix}_walk_down`]), prefix, 'walk', -1, 0)).toEqual({ key: `${prefix}_walk_right`, flipX: true });
    expect(resolveAnim(existing([`${prefix}_walk_left`]), prefix, 'walk', 1, 0)).toEqual({ key: `${prefix}_walk_left`, flipX: true });
  });

  it('falls back to the undirected animation and then to other directions', () => {
    expect(resolveAnim(existing([`${prefix}_skill`]), prefix, 'skill', 0, -1)).toEqual({ key: `${prefix}_skill`, flipX: false });
    expect(resolveAnim(existing([`${prefix}_skill`]), prefix, 'skill', -1, 0)).toEqual({ key: `${prefix}_skill`, flipX: true });
    expect(resolveAnim(existing([`${prefix}_walk_side`]), prefix, 'walk', 0, -1)).toEqual({ key: `${prefix}_walk_side`, flipX: false });
  });

  it('returns null when the action has no art so the placeholder stays', () => {
    expect(resolveAnim(existing([]), prefix, 'idle', 0, 1)).toBeNull();
  });
});

describe('artScaleFor', () => {
  it('shows double-density hero art at half size so it fills the same world box', () => {
    expect(artScaleFor(heroAnimPrefix('kenji', 'passado'))).toBe(0.5);
  });

  it('draws enemy and boss art at the same double density as the heroes', () => {
    expect(artScaleFor(enemyAnimPrefix('e01', 'passado'))).toBe(0.5);
    expect(artScaleFor(bossAnimPrefix('b1', 0))).toBe(0.5);
  });

  it('keeps effect art at scale 1', () => {
    expect(artScaleFor('fx03')).toBe(1);
  });
});

describe('enemyArtId', () => {
  it('uses the enemy id when no other art is named', () => {
    expect(enemyArtId({ id: 'E01' })).toBe('E01');
  });

  it('lets a boss summon wear the art of the enemy it copies', () => {
    expect(enemyAnimPrefix(enemyArtId({ id: 'BORRAO', artId: 'E02' }), 'FUTURO')).toBe('inimigo_e02_futuro');
  });
});
