import { describe, expect, it } from 'vitest';
import { MusicRouter, type MusicState } from '@/core/musicRouter';
import { recordingBus } from './helpers';

function setup() {
  const { bus } = recordingBus();
  const changes: MusicState[] = [];
  const router = new MusicRouter(bus, (next) => changes.push(next));
  return { bus, changes, router };
}

describe('music router', () => {
  it('starts on the classroom arrangement in the title and the opening class', () => {
    const { bus, router } = setup();
    bus.emit('era:changed', { era: 'FUTURO' });
    expect(router.state).toEqual({ theme: 'presente', combat: false });
  });

  it('plays the calm era arrangement once the class returns to the story', () => {
    const { bus, router } = setup();
    bus.emit('era:changed', { era: 'FUTURO' });
    bus.emit('time:returnStart');
    expect(router.state).toEqual({ theme: 'futuro', combat: false });
  });

  it('adds the combat layer while the room has enemies and drops it when the room is clear', () => {
    const { bus, changes } = setup();
    bus.emit('time:returnStart');
    bus.emit('room:combatStart');
    bus.emit('room:cleared', { sala: 1, semDano: true });
    expect(changes.map((c) => c.combat)).toEqual([false, true, false]);
  });

  it('keeps fighting music during a boss until it is defeated', () => {
    const { bus, router } = setup();
    bus.emit('time:returnStart');
    bus.emit('room:combatStart');
    expect(router.state.combat).toBe(true);
    bus.emit('boss:defeated', { bossId: 'B1' });
    expect(router.state.combat).toBe(false);
  });

  it('goes calm in the classroom mid-fight and resumes the fight on the way back', () => {
    const { bus, router } = setup();
    bus.emit('time:returnStart');
    bus.emit('room:combatStart');
    bus.emit('time:freezeStart');
    expect(router.state).toEqual({ theme: 'presente', combat: false });
    bus.emit('time:returnStart');
    expect(router.state).toEqual({ theme: 'passado', combat: true });
  });

  it('follows an era flip in the middle of the story', () => {
    const { bus, router } = setup();
    bus.emit('time:returnStart');
    bus.emit('era:changed', { era: 'FUTURO' });
    expect(router.state.theme).toBe('futuro');
  });

  it('returns to the classroom arrangement and forgets the fight when the story scene closes', () => {
    const { bus, router } = setup();
    bus.emit('time:returnStart');
    bus.emit('room:combatStart');
    bus.emit('world:exit');
    bus.emit('time:returnStart');
    expect(router.state).toEqual({ theme: 'passado', combat: false });
  });

  it('marks the Left Shift exit so the music can wait for the classroom to appear', () => {
    const { bus } = recordingBus();
    const causes: string[] = [];
    new MusicRouter(bus, (_next, _previous, cause) => causes.push(cause));
    bus.emit('time:returnStart');
    bus.emit('time:freezeStart');
    bus.emit('time:returnStart');
    bus.emit('world:exit');
    expect(causes).toEqual(['immediate', 'shiftExit', 'immediate', 'immediate']);
  });

  it('stops listening after dispose', () => {
    const { bus, changes, router } = setup();
    router.dispose();
    bus.emit('time:returnStart');
    expect(changes).toEqual([]);
  });
});
