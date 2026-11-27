import { describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import { HitStop } from '@/systems/HitStop';

function fakeScene() {
  const state = { physicsPaused: false, world: {} as object | null };
  const scene = {
    time: { now: 1000, paused: false },
    physics: {
      get world() {
        return state.world;
      },
      pause: () => (state.physicsPaused = true),
      resume: () => {
        if (!state.world) throw new Error('physics already shut down');
        state.physicsPaused = false;
      },
    },
  };
  return { scene, state, hitStop: new HitStop(scene as unknown as Phaser.Scene) };
}

describe('HitStop', () => {
  it('freezes physics and the scene clock on a hit', () => {
    const { scene, state, hitStop } = fakeScene();
    hitStop.request(70);
    expect(state.physicsPaused).toBe(true);
    expect(scene.time.paused).toBe(true);
  });

  it('thaws physics and the clock on release', () => {
    const { scene, state, hitStop } = fakeScene();
    hitStop.request(70);
    hitStop.release();
    expect(state.physicsPaused).toBe(false);
    expect(scene.time.paused).toBe(false);
  });

  it('releases safely after the scene physics shut down', () => {
    const { scene, state, hitStop } = fakeScene();
    hitStop.request(70);
    state.world = null;
    expect(() => hitStop.release()).not.toThrow();
    expect(scene.time.paused).toBe(false);
  });
});
